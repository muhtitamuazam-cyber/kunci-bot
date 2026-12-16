import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const dataDir = path.resolve('data');
const persistedFiles = new Set(['economy.json', 'moderation.json', 'gaming.json', 'social.json', 'server-config.json', 'reminders.json', 'ai-memory.json', 'member-stats.json']);
let pool;
export function mysqlConnectionOptions(env = process.env) {
  if (!env.MYSQL_HOST || !env.MYSQL_USER || !env.MYSQL_DATABASE || !env.MYSQL_PASSWORD) return null;
  const port = Number(env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host: env.MYSQL_HOST, port, user: env.MYSQL_USER, password: env.MYSQL_PASSWORD, database: env.MYSQL_DATABASE };
}
let state = { configured: Boolean(process.env.MYSQL_DATABASE_URL || mysqlConnectionOptions()), connected: false, lastError: null };
const writes = new Map();

function safeError(error) {
  return String(error?.code || error?.message || 'database_error').replace(/mysql(?:2)?:\/\/[^\s]+/gi, 'mysql://[redacted]');
}

export function getJsonPersistenceStatus() { return { ...state }; }

export async function initJsonPersistence({ directory = dataDir, connectionString = process.env.MYSQL_DATABASE_URL, connectionOptions = mysqlConnectionOptions(), pool: injectedPool } = {}) {
  if (!connectionString && !connectionOptions) return getJsonPersistenceStatus();
  state = { configured: true, connected: false, lastError: null };
  const poolOptions = { waitForConnections: true, connectionLimit: 2, connectTimeout: 5000, queueLimit: 100 };
  pool ??= injectedPool ?? (connectionString ? mysql.createPool(connectionString, poolOptions) : mysql.createPool({ ...connectionOptions, ...poolOptions }));
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS kunci_json_snapshots (
      file_name varchar(128) NOT NULL PRIMARY KEY,
      payload json NOT NULL,
      updated_at timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB`);
    fs.mkdirSync(directory, { recursive: true });
    const [rows] = await pool.query('SELECT file_name, payload, updated_at FROM kunci_json_snapshots');
    const snapshots = new Map(rows.map(row => [row.file_name, row]));
    const localNames = new Set(fs.readdirSync(directory, { withFileTypes: true }).filter(entry => entry.isFile() && persistedFiles.has(entry.name)).map(entry => entry.name));
    for (const [name, row] of snapshots) {
      if (!persistedFiles.has(name)) continue;
      const target = path.join(directory, name);
      const localExists = localNames.has(name);
      const dbTime = new Date(row.updated_at).getTime();
      const localTime = localExists ? fs.statSync(target).mtimeMs : -1;
      if (localExists && localTime > dbTime) {
        await persistSnapshot(name, JSON.parse(fs.readFileSync(target, 'utf8')));
      } else {
        if (localExists) {
          const backup = path.join(directory, 'backups', `pre-mysql-restore-${Date.now()}-${name}`);
          fs.mkdirSync(path.dirname(backup), { recursive: true });
          fs.copyFileSync(target, backup);
        }
        const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
        fs.writeFileSync(target, JSON.stringify(payload, null, 2));
      }
    }
    for (const name of localNames) {
      if (!snapshots.has(name)) await persistSnapshot(name, JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')));
    }
    state = { configured: true, connected: true, lastError: null };
  } catch (error) {
    state = { configured: true, connected: false, lastError: safeError(error) };
  }
  return getJsonPersistenceStatus();
}

async function persistSnapshot(name, data) {
  if (!pool) return;
  await pool.execute(`INSERT INTO kunci_json_snapshots(file_name, payload) VALUES (?, ?)
    ON DUPLICATE KEY UPDATE payload=VALUES(payload), updated_at=CURRENT_TIMESTAMP(3)`, [name, JSON.stringify(data)]);
  state = { configured: true, connected: true, lastError: null };
}

export function writeJsonFile(filePath, data) {
  const serialized = JSON.stringify(data, null, 2);
  fs.writeFileSync(filePath, serialized);
  if (!pool || path.dirname(path.resolve(filePath)) !== dataDir || !persistedFiles.has(path.basename(filePath))) return;
  const name = path.basename(filePath);
  const previous = writes.get(name) ?? Promise.resolve();
  const next = previous.then(() => persistSnapshot(name, data)).catch(error => {
    state = { configured: true, connected: false, lastError: safeError(error) };
    console.error('mysql_json_persist_error', state.lastError);
  });
  writes.set(name, next);
}

export async function flushJsonPersistence() { await Promise.all(writes.values()); }
export async function closeJsonPersistence() { await flushJsonPersistence(); if (pool) await pool.end(); pool = null; }
