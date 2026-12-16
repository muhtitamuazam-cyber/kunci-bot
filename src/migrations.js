import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('data');
const metaFile = path.join(dataDir, '.schema.json');
const backupDir = path.join(dataDir, 'backups');
const currentVersion = 1;
const maxSnapshots = 10;
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } }
export function createBackupSnapshot() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const copied = [];
  for (const entry of fs.readdirSync(dataDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.json') && entry.name !== '.schema.json') {
      const target = path.join(backupDir, `${stamp}-${entry.name}`);
      fs.copyFileSync(path.join(dataDir, entry.name), target);
      copied.push(target);
    }
  }
  const snapshots = fs.readdirSync(backupDir).filter(name => name.endsWith('.json')).sort().reverse();
  for (const stale of snapshots.slice(maxSnapshots * Math.max(copied.length, 1))) fs.rmSync(path.join(backupDir, stale));
  return copied;
}
export function runMigrations() {
  fs.mkdirSync(dataDir, { recursive: true });
  const meta = readJson(metaFile, { version: 0 });
  if (meta.version < currentVersion) {
    createBackupSnapshot();
    fs.writeFileSync(metaFile, JSON.stringify({ version: currentVersion, migratedAt: new Date().toISOString() }, null, 2));
  }
  createBackupSnapshot();
  return readJson(metaFile, { version: currentVersion });
}
