import test from 'node:test';
import assert from 'node:assert/strict';
import { Routes } from 'discord.js';
import { registerSlashCommands, shouldClearGuildCommands } from '../src/command-registration.js';

test('hosted/default runtimes clear guild commands; explicitly marked development keeps them', () => {
  assert.equal(shouldClearGuildCommands(undefined), true);
  assert.equal(shouldClearGuildCommands('production'), true);
  assert.equal(shouldClearGuildCommands('development'), false);
});

test('command registration syncs global commands and refreshes the development guild', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); } };
  const commands = [{ name: 'help' }];
  const scopes = await registerSlashCommands(rest, { clientId: '123', guildId: '456', commands });
  assert.deepEqual(scopes, ['global', 'guild']);
  assert.deepEqual(calls, [
    [Routes.applicationCommands('123'), { body: commands }],
    [Routes.applicationGuildCommands('123', '456'), { body: commands }],
  ]);
});

test('command registration uses global scope when no development guild is configured', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); } };
  const commands = [{ name: 'help' }];
  const scopes = await registerSlashCommands(rest, { clientId: '123', commands });
  assert.deepEqual(scopes, ['global']);
  assert.deepEqual(calls, [[Routes.applicationCommands('123'), { body: commands }]]);
});

test('production command registration clears the stale guild scope after updating global commands', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); } };
  const commands = [{ name: 'ask', description: 'Current command' }];
  const scopes = await registerSlashCommands(rest, { clientId: '123', guildId: '456', commands, clearGuildCommands: true });
  assert.deepEqual(scopes, ['global', 'guild-cleared']);
  assert.deepEqual(calls, [
    [Routes.applicationCommands('123'), { body: commands }],
    [Routes.applicationGuildCommands('123', '456'), { body: [] }],
  ]);
});
