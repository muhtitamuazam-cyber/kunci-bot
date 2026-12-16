import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { getDatabasePool } from './database.js';

const dataDir = path.resolve('data');
const persistedFiles = new Set(['economy.json', 'moderation.json', 'gaming.json', 'social.json', 'server-config.json', 'reminders.json', 'ai-memory.json', 'member-stats.json']);
let pool;
let postgresPool;
let snapshotWriter;
export function mysqlConnectionOptions(env = process.env) {
  if (!env.MYSQL_HOST || !env.MYSQL_USER || !env.MYSQL_DATABASE || !env.MYSQL_PASSWORD) return null;
  const port = Number(env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host: env.MYSQL_HOST, port, user: env.MYSQL_USER, password: env.MYSQL_PASSWORD, database: env.MYSQL_DATABASE };
}
const emptySyncStats = () => ({ snapshots: 0, restored: 0, uploaded: 0, backedUp: 0, unrecognized: 0 });
let state = { configured: Boolean(process.env.DATABASE_URL || process.env.MYSQL_DATABASE_URL || mysqlConnectionOptions()), connected: false, lastError: null, backend: null, ...emptySyncStats() };
const writes = new Map();
let postgresRetryTimer;

function safeError(error) {
  return String(error?.code || error?.message || 'database_error')
    .replace(/mysql(?:2)?:\/\/[^\s]+/gi, 'mysql://[redacted]')
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, 'postgresql://[redacted]');
}

export function getJsonPersistenceStatus() { return { ...state }; }

function schedulePostgresRetry() {
  if (!process.env.DATABASE_URL || postgresRetryTimer) return;
  postgresRetryTimer = setTimeout(async () => {
    postgresRetryTimer = null;
    const result = await initPostgresJsonPersistence().catch(error => {
      state = { ...state, configured: true, connected: false, lastError: safeError(error), backend: 'postgresql' };
      return state;
    });
    if (!result.connected) schedulePostgresRetry();
  }, 60_000);
  postgresRetryTimer.unref();
}

export async function initJsonPersistence({ directory = dataDir, connectionString = process.env.MYSQL_DATABASE_URL, connectionOptions = mysqlConnectionOptions(), pool: injectedPool } = {}) {
  if (!connectionString && !connectionOptions) {
    state = { configured: Boolean(process.env.DATABASE_URL), connected: false, lastError: null, backend: null, ...emptySyncStats() };
    return getJsonPersistenceStatus();
  }
  state = { configured: true, connected: false, lastError: null, backend: 'mysql', ...emptySyncStats() };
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
    for (const name of persistedFiles) {
      const row = snapshots.get(name);
      if (!row) continue;
      const target = path.join(directory, name);
      const localExists = localNames.has(name) && fs.existsSync(target);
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
    snapshotWriter = (name, data) => persistSnapshot(name, data);
    state = { ...state, configured: true, connected: true, lastError: null, backend: 'mysql' };
  } catch (error) {
    state = { configured: true, connected: false, lastError: safeError(error), backend: 'mysql', ...emptySyncStats() };
    if (connectionString && !injectedPool) { await pool.end().catch(() => {}); pool = null; }
  }
  return getJsonPersistenceStatus();
}

export async function initPostgresJsonPersistence({ directory = dataDir, pool: injectedPool = getDatabasePool() } = {}) {
  if (!injectedPool) return getJsonPersistenceStatus();
  postgresPool = injectedPool;
  state = { configured: true, connected: false, lastError: null, backend: 'postgresql', ...emptySyncStats() };
  try {
    await postgresPool.query(`CREATE TABLE IF NOT EXISTS kunci_json_snapshots (
      file_name text PRIMARY KEY,
      payload jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    fs.mkdirSync(directory, { recursive: true });
    const result = await postgresPool.query('SELECT file_name, payload, updated_at FROM kunci_json_snapshots');
    const snapshots = new Map(result.rows.map(row => [row.file_name, row]));
    const syncStats = { snapshots: snapshots.size, restored: 0, uploaded: 0, backedUp: 0, unrecognized: 0 };
    const localNames = new Set(fs.readdirSync(directory, { withFileTypes: true }).filter(entry => entry.isFile() && persistedFiles.has(entry.name)).map(entry => entry.name));
    for (const name of persistedFiles) {
      const row = snapshots.get(name);
      if (!row) continue;
      const target = path.join(directory, name);
      const localExists = localNames.has(name) && fs.existsSync(target);
      const databaseTime = new Date(row.updated_at).getTime();
      const localTime = localExists ? fs.statSync(target).mtimeMs : -1;
      if (localExists && localTime > databaseTime) {
        await persistPostgresSnapshot(name, JSON.parse(fs.readFileSync(target, 'utf8')));
        syncStats.uploaded += 1;
      } else {
        if (localExists) {
          const backup = path.join(directory, 'backups', `pre-postgres-restore-${Date.now()}-${name}`);
          fs.mkdirSync(path.dirname(backup), { recursive: true });
          fs.copyFileSync(target, backup);
          syncStats.backedUp += 1;
        }
        const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
        fs.writeFileSync(target, JSON.stringify(payload, null, 2));
        syncStats.restored += 1;
      }
    }
    for (const name of localNames) {
      if (!snapshots.has(name)) {
        await persistPostgresSnapshot(name, JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')));
        syncStats.uploaded += 1;
      }
    }
    for (const [name, row] of snapshots) {
      if (persistedFiles.has(name)) continue;
      const target = path.join(directory, 'backups', `unrecognized-postgres-${Date.now()}-${path.basename(name)}`);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, JSON.stringify({ fileName: name, payload: row.payload, updatedAt: row.updated_at }, null, 2));
      syncStats.unrecognized += 1;
    }
    snapshotWriter = (name, data) => persistPostgresSnapshot(name, data);
    state = { configured: true, connected: true, lastError: null, backend: 'postgresql', ...syncStats };
    if (postgresRetryTimer) clearTimeout(postgresRetryTimer);
    postgresRetryTimer = null;
  } catch (error) {
    state = { configured: true, connected: false, lastError: safeError(error), backend: 'postgresql' };
    schedulePostgresRetry();
  }
  return getJsonPersistenceStatus();
}

async function persistSnapshot(name, data) {
  if (!pool) return;
  await pool.execute(`INSERT INTO kunci_json_snapshots(file_name, payload) VALUES (?, ?)
    ON DUPLICATE KEY UPDATE payload=VALUES(payload), updated_at=CURRENT_TIMESTAMP(3)`, [name, JSON.stringify(data)]);
  state = { ...state, configured: true, connected: true, lastError: null, backend: 'mysql' };
}

async function persistPostgresSnapshot(name, data) {
  if (!postgresPool) return;
  await postgresPool.query(`INSERT INTO kunci_json_snapshots(file_name, payload) VALUES ($1, $2::jsonb)
    ON CONFLICT (file_name) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now()`, [name, JSON.stringify(data)]);
  state = { ...state, configured: true, connected: true, lastError: null, backend: 'postgresql' };
}

export function writeJsonFile(filePath, data, { directory = dataDir } = {}) {
  const serialized = JSON.stringify(data, null, 2);
  fs.writeFileSync(filePath, serialized);
  if (!snapshotWriter || path.dirname(path.resolve(filePath)) !== path.resolve(directory) || !persistedFiles.has(path.basename(filePath))) return;
  const name = path.basename(filePath);
  const previous = writes.get(name) ?? Promise.resolve();
  const writer = snapshotWriter;
  const next = previous.then(() => writer(name, data)).catch(error => {
    state = { ...state, configured: true, connected: false, lastError: safeError(error) };
    console.error('json_snapshot_persist_error', state.lastError);
    if (state.backend === 'postgresql') schedulePostgresRetry();
  });
  writes.set(name, next);
}

export async function flushJsonPersistence() { await Promise.all(writes.values()); }
export async function closeJsonPersistence() {
  await flushJsonPersistence();
  if (postgresRetryTimer) clearTimeout(postgresRetryTimer);
  postgresRetryTimer = null;
  if (pool) await pool.end();
  // PostgreSQL's pool is owned by database.js and is closed there.
  pool = null; postgresPool = null; snapshotWriter = null; writes.clear();
  state = { configured: Boolean(process.env.DATABASE_URL), connected: false, lastError: null, backend: null, ...emptySyncStats() };
}
