import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('data');
const metaFile = path.join(dataDir, '.schema.json');
const backupDir = path.join(dataDir, 'backups');
const currentVersion = 1;
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } }
export function runMigrations() {
  fs.mkdirSync(dataDir, { recursive: true });
  const meta = readJson(metaFile, { version: 0 });
  if (meta.version >= currentVersion) return meta;
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  for (const entry of fs.readdirSync(dataDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.json') && entry.name !== '.schema.json') fs.copyFileSync(path.join(dataDir, entry.name), path.join(backupDir, `${stamp}-${entry.name}`));
  }
  fs.writeFileSync(metaFile, JSON.stringify({ version: currentVersion, migratedAt: new Date().toISOString() }, null, 2));
  return readJson(metaFile, { version: currentVersion });
}
