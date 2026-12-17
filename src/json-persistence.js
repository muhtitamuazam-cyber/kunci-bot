import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { getDatabasePool, markDatabaseConnected } from './database.js';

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

function validSnapshotPayload(name, payload) {
  if (name === 'reminders.json') return Array.isArray(payload);
  return payload !== null && typeof payload === 'object' && !Array.isArray(payload);
}

function parseSnapshotPayload(name, value) {
  try {
    const payload = typeof value === 'string' ? JSON.parse(value) : value;
    return validSnapshotPayload(name, payload) ? { valid: true, payload } : { valid: false, payload: null };
  } catch { return { valid: false, payload: null }; }
}

function readLocalJson(target, name) {
  try { return parseSnapshotPayload(name, fs.readFileSync(target, 'utf8')); }
  catch { return { valid: false, payload: null }; }
}

function backupLocalFile(target, prefix, name) {
  const directory = path.join(path.dirname(target), 'backups');
  fs.mkdirSync(directory, { recursive: true });
  const base = `${prefix}-${Date.now()}-${name}`;
  let backup = path.join(directory, base);
  let suffix = 1;
  while (fs.existsSync(backup)) backup = path.join(directory, `${base}.${suffix++}`);
  fs.copyFileSync(target, backup);
  return backup;
}

function atomicWriteJson(target, payload) {
  const temporary = `${target}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify(payload, null, 2), { flag: 'wx' });
    fs.renameSync(temporary, target);
  } finally {
    if (fs.existsSync(temporary)) fs.rmSync(temporary, { force: true });
  }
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
      const local = localExists ? readLocalJson(target, name) : { valid: false, payload: null };
      if (localExists && local.valid && localTime > dbTime) {
        await persistSnapshot(name, local.payload);
      } else {
        const database = parseSnapshotPayload(name, row.payload);
        if (!database.valid) {
          if (localExists && local.valid) { await persistSnapshot(name, local.payload); continue; }
          if (localExists) backupLocalFile(target, 'corrupt-mysql-restore', name);
          throw new Error(`invalid_database_snapshot:${name}`);
        }
        if (localExists) backupLocalFile(target, local.valid ? 'pre-mysql-restore' : 'corrupt-mysql-restore', name);
        atomicWriteJson(target, database.payload);
      }
    }
    for (const name of localNames) {
      if (!snapshots.has(name)) {
        const target = path.join(directory, name);
        const local = readLocalJson(target, name);
        if (!local.valid) { backupLocalFile(target, 'corrupt-mysql-upload', name); throw new Error(`invalid_local_json:${name}`); }
        await persistSnapshot(name, local.payload);
      }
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
      const local = localExists ? readLocalJson(target, name) : { valid: false, payload: null };
      if (localExists && local.valid && localTime > databaseTime) {
        await persistPostgresSnapshot(name, local.payload);
        syncStats.uploaded += 1;
      } else {
        const database = parseSnapshotPayload(name, row.payload);
        if (!database.valid) {
          if (localExists && local.valid) {
            await persistPostgresSnapshot(name, local.payload);
            syncStats.uploaded += 1;
            continue;
          }
          if (localExists) {
            backupLocalFile(target, 'corrupt-postgres-restore', name);
            syncStats.backedUp += 1;
          }
          throw new Error(`invalid_database_snapshot:${name}`);
        }
        if (localExists) {
          backupLocalFile(target, local.valid ? 'pre-postgres-restore' : 'corrupt-postgres-restore', name);
          syncStats.backedUp += 1;
        }
        atomicWriteJson(target, database.payload);
        syncStats.restored += 1;
      }
    }
    for (const name of localNames) {
      if (!snapshots.has(name)) {
        const target = path.join(directory, name);
        const local = readLocalJson(target, name);
        if (!local.valid) { backupLocalFile(target, 'corrupt-postgres-upload', name); throw new Error(`invalid_local_json:${name}`); }
        await persistPostgresSnapshot(name, local.payload);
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
    markDatabaseConnected();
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
  markDatabaseConnected();
}

export function writeJsonFile(filePath, data, { directory = dataDir } = {}) {
  atomicWriteJson(filePath, data);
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
