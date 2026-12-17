import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { attachPoolErrorHandler, getDatabaseStatus, markDatabaseConnected } from '../src/database.js';

test('PostgreSQL pool errors are handled without crashing the process', () => {
  const pool = new EventEmitter();
  const logs = [];
  attachPoolErrorHandler(pool, (...args) => logs.push(args));
  markDatabaseConnected();
  assert.equal(getDatabaseStatus().connected, true);

  assert.doesNotThrow(() => pool.emit('error', new Error('Connection terminated due to connection timeout')));

  assert.deepEqual(getDatabaseStatus(), {
    configured: true,
    connected: false,
    lastError: 'Connection terminated due to connection timeout',
  });
  assert.equal(logs.length, 1);
  assert.equal(logs[0][0], 'postgres_pool_error');

  markDatabaseConnected();
  assert.deepEqual(getDatabaseStatus(), { configured: true, connected: true, lastError: null });
});

test('PostgreSQL pool error messages redact connection URLs', () => {
  const pool = new EventEmitter();
  const logs = [];
  attachPoolErrorHandler(pool, (...args) => logs.push(args));
  pool.emit('error', new Error('failed postgresql://user:secret@db.example.test:5432/app'));
  assert.equal(getDatabaseStatus().lastError, 'failed postgresql://[redacted]');
  assert.equal(logs.length, 1);
});
