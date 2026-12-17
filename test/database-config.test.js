import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSafePostgresConnectionString } from '../src/database-config.js';

test('PostgreSQL connection strings reject literal and encoded NUL bytes', () => {
  const valid = 'postgresql://bot:secret@db.example.test:5432/kunci?sslmode=require';
  assert.equal(assertSafePostgresConnectionString(valid), valid);
  assert.throws(() => assertSafePostgresConnectionString('postgresql://db.example.test/a\0b'), { message: 'database_connection_string_contains_nul' });
  assert.throws(() => assertSafePostgresConnectionString('postgresql://db.example.test/a%00b'), { message: 'database_connection_string_contains_nul' });
  assert.throws(() => assertSafePostgresConnectionString('postgresql://db.example.test/a%00b?x=%2500'), { message: 'database_connection_string_contains_nul' });
});
