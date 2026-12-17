import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeJsonPersistence, flushJsonPersistence, initJsonPersistence, initPostgresJsonPersistence, mysqlConnectionOptions, writeJsonFile } from '../src/json-persistence.js';

test('HOKAS MySQL environment config validates host, port and required credentials', () => {
  assert.deepEqual(mysqlConnectionOptions({ MYSQL_HOST: '127.0.0.1', MYSQL_PORT: '3306', MYSQL_USER: 'bot_user', MYSQL_PASSWORD: 'test-only-secret', MYSQL_DATABASE: 'bot_data' }), {
    host: '127.0.0.1', port: 3306, user: 'bot_user', password: 'test-only-secret', database: 'bot_data',
  });
  assert.equal(mysqlConnectionOptions({ MYSQL_HOST: '127.0.0.1', MYSQL_PORT: 'not-a-port', MYSQL_USER: 'bot', MYSQL_PASSWORD: 'test-only-secret', MYSQL_DATABASE: 'bot_data' }), null);
  assert.equal(mysqlConnectionOptions({ MYSQL_HOST: '127.0.0.1', MYSQL_USER: 'bot', MYSQL_DATABASE: 'bot_data' }), null);
});

test('MySQL snapshot startup restores newer DB data and uploads local-only data', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-json-mysql-'));
  const localFile = path.join(directory, 'economy.json');
  fs.writeFileSync(localFile, JSON.stringify({ source: 'local' }));
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(localFile, old, old);
  fs.writeFileSync(path.join(directory, 'social.json'), JSON.stringify({ source: 'local-only' }));
  const saved = [];
  const fakePool = {
    async query(sql) {
      if (sql.startsWith('SELECT')) return [[{ file_name: 'economy.json', payload: { source: 'mysql-newer' }, updated_at: '2099-01-01T00:00:00Z' }]];
      return [[], []];
    },
    async execute(sql, values) { saved.push({ sql, name: values[0], payload: JSON.parse(values[1]) }); return [[], []]; },
    async end() {},
  };

  try {
    const status = await initJsonPersistence({ directory, connectionString: 'mysql://test.invalid/db', pool: fakePool });
    assert.equal(status.connected, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'mysql-newer' });
    assert.equal(fs.readdirSync(path.join(directory, 'backups')).filter(name => name.endsWith('economy.json')).length, 1);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].name, 'social.json');
    assert.deepEqual(saved[0].payload, { source: 'local-only' });
    assert.match(saved[0].sql, /ON DUPLICATE KEY UPDATE/);
  } finally {
    await closeJsonPersistence();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('PostgreSQL snapshots restore, upload writes, and recover values after simulated restart', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-json-postgres-'));
  const localFile = path.join(directory, 'economy.json');
  fs.writeFileSync(localFile, JSON.stringify({ source: 'local' }));
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(localFile, old, old);
  fs.writeFileSync(path.join(directory, 'social.json'), JSON.stringify({ source: 'local-only' }));
  const saved = new Map([['economy.json', { file_name: 'economy.json', payload: { source: 'postgres-newer' }, updated_at: '2099-01-01T00:00:00Z' }]]);
  const fakePool = {
    async query(sql, values = []) {
      if (sql.startsWith('SELECT')) return { rows: [...saved.values()] };
      if (sql.startsWith('INSERT')) saved.set(values[0], { file_name: values[0], payload: JSON.parse(values[1]), updated_at: new Date().toISOString() });
      return { rows: [] };
    },
  };

  try {
    const status = await initPostgresJsonPersistence({ directory, pool: fakePool });
    assert.equal(status.connected, true);
    assert.equal(status.backend, 'postgresql');
    assert.equal(status.snapshots, 1);
    assert.equal(status.restored, 1);
    assert.equal(status.uploaded, 1);
    assert.equal(status.backedUp, 1);
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'postgres-newer' });
    assert.equal(fs.readdirSync(path.join(directory, 'backups')).filter(name => name.endsWith('economy.json')).length, 1);
    assert.deepEqual(saved.get('social.json').payload, { source: 'local-only' });
    writeJsonFile(path.join(directory, 'gaming.json'), { source: 'live-write' }, { directory });
    await flushJsonPersistence();
    assert.deepEqual(saved.get('gaming.json').payload, { source: 'live-write' });

    await closeJsonPersistence();
    for (const name of ['economy.json', 'social.json', 'gaming.json']) fs.rmSync(path.join(directory, name));
    const restarted = await initPostgresJsonPersistence({ directory, pool: fakePool });
    assert.equal(restarted.connected, true);
    assert.equal(restarted.snapshots, 3);
    assert.equal(restarted.restored, 3);
    assert.equal(restarted.uploaded, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, 'economy.json'), 'utf8')), { source: 'postgres-newer' });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, 'social.json'), 'utf8')), { source: 'local-only' });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, 'gaming.json'), 'utf8')), { source: 'live-write' });

    await closeJsonPersistence();
    saved.set('economy.json', { file_name: 'economy.json', payload: { source: 'recovered-corrupt-local' }, updated_at: '2099-01-01T00:00:00Z' });
    fs.writeFileSync(localFile, '{truncated local data');
    const future = new Date('2100-01-01T00:00:00Z'); fs.utimesSync(localFile, future, future);
    const recovered = await initPostgresJsonPersistence({ directory, pool: fakePool });
    assert.equal(recovered.connected, true);
    assert.ok(recovered.restored >= 1, 'invalid local JSON must not outrank a valid database snapshot even with a newer mtime');
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'recovered-corrupt-local' });
    const corruptBackup = fs.readdirSync(path.join(directory, 'backups')).find(name => name.startsWith('corrupt-postgres-restore-') && name.endsWith('economy.json'));
    assert.ok(corruptBackup, 'the invalid local file must be preserved before restoring the database snapshot');
    assert.equal(fs.readFileSync(path.join(directory, 'backups', corruptBackup), 'utf8'), '{truncated local data');
  } finally {
    await closeJsonPersistence();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('invalid database snapshot shape cannot overwrite a valid local feature file', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-json-invalid-snapshot-'));
  const localFile = path.join(directory, 'economy.json');
  fs.writeFileSync(localFile, JSON.stringify({ source: 'valid-local' }));
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(localFile, old, old);
  const saved = new Map([['economy.json', { file_name: 'economy.json', payload: ['wrong-top-level-type'], updated_at: '2099-01-01T00:00:00Z' }]]);
  const fakePool = {
    async query(sql, values = []) {
      if (sql.startsWith('SELECT')) return { rows: [...saved.values()] };
      if (sql.startsWith('INSERT')) saved.set(values[0], { file_name: values[0], payload: JSON.parse(values[1]), updated_at: new Date().toISOString() });
      return { rows: [] };
    },
  };
  try {
    const status = await initPostgresJsonPersistence({ directory, pool: fakePool });
    assert.equal(status.connected, true);
    assert.equal(status.uploaded, 1);
    assert.equal(status.restored, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'valid-local' });
    assert.deepEqual(saved.get('economy.json').payload, { source: 'valid-local' }, 'valid local state heals the malformed database snapshot');
    assert.equal(fs.existsSync(path.join(directory, 'backups')), false, 'no local file was overwritten or backed up');
  } finally {
    await closeJsonPersistence();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('MySQL snapshot with the wrong top-level type is healed from a valid local file', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-json-invalid-mysql-'));
  const localFile = path.join(directory, 'economy.json');
  fs.writeFileSync(localFile, JSON.stringify({ source: 'valid-local' }));
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(localFile, old, old);
  let stored;
  const fakePool = {
    async query(sql) {
      if (sql.startsWith('SELECT')) return [[{ file_name: 'economy.json', payload: ['wrong-type'], updated_at: '2099-01-01T00:00:00Z' }]];
      return [[], []];
    },
    async execute(_sql, values) { stored = { name: values[0], payload: JSON.parse(values[1]) }; return [[], []]; },
    async end() {},
  };
  try {
    const status = await initJsonPersistence({ directory, connectionString: 'mysql://test.invalid/db', pool: fakePool });
    assert.equal(status.connected, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'valid-local' });
    assert.deepEqual(stored, { name: 'economy.json', payload: { source: 'valid-local' } });
  } finally {
    await closeJsonPersistence();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
