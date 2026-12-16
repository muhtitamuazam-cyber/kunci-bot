import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeJsonPersistence, initJsonPersistence, initPostgresJsonPersistence, mysqlConnectionOptions } from '../src/json-persistence.js';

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

test('PostgreSQL snapshot startup restores newer DB data and uploads local-only data', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-json-postgres-'));
  const localFile = path.join(directory, 'economy.json');
  fs.writeFileSync(localFile, JSON.stringify({ source: 'local' }));
  const old = new Date('2020-01-01T00:00:00Z');
  fs.utimesSync(localFile, old, old);
  fs.writeFileSync(path.join(directory, 'social.json'), JSON.stringify({ source: 'local-only' }));
  const saved = [];
  const fakePool = {
    async query(sql, values = []) {
      if (sql.startsWith('SELECT')) return { rows: [{ file_name: 'economy.json', payload: { source: 'postgres-newer' }, updated_at: '2099-01-01T00:00:00Z' }] };
      if (sql.startsWith('INSERT')) saved.push({ sql, name: values[0], payload: JSON.parse(values[1]) });
      return { rows: [] };
    },
    async end() {},
  };

  try {
    const status = await initPostgresJsonPersistence({ directory, pool: fakePool });
    assert.equal(status.connected, true);
    assert.equal(status.backend, 'postgresql');
    assert.deepEqual(JSON.parse(fs.readFileSync(localFile, 'utf8')), { source: 'postgres-newer' });
    assert.equal(fs.readdirSync(path.join(directory, 'backups')).filter(name => name.endsWith('economy.json')).length, 1);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].name, 'social.json');
    assert.deepEqual(saved[0].payload, { source: 'local-only' });
    assert.match(saved[0].sql, /ON CONFLICT \(file_name\) DO UPDATE/);
  } finally {
    await closeJsonPersistence();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
