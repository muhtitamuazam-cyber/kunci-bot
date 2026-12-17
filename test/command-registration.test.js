import test from 'node:test';
import assert from 'node:assert/strict';
import { Routes } from 'discord.js';
import { registerSlashCommands, shouldClearGuildCommands } from '../src/command-registration.js';
import { getCommandRegistrationState, setCommandRegistrationState } from '../src/command-registration-state.js';

test('hosted/default runtimes clear guild commands; explicitly marked development keeps them', () => {
  assert.equal(shouldClearGuildCommands(undefined), true);
  assert.equal(shouldClearGuildCommands('production'), true);
  assert.equal(shouldClearGuildCommands('development'), false);
});

test('command registration syncs global commands and refreshes the development guild', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); return args[1].body; } };
  const commands = [{ name: 'help' }];
  const result = await registerSlashCommands(rest, { clientId: '123', guildId: '456', commands });
  assert.deepEqual(result, { scopes: ['global', 'guild'], globalCount: 1, guildCount: 1 });
  assert.deepEqual(calls, [
    [Routes.applicationCommands('123'), { body: commands }],
    [Routes.applicationGuildCommands('123', '456'), { body: commands }],
  ]);
});

test('command registration uses global scope when no development guild is configured', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); return args[1].body; } };
  const commands = [{ name: 'help' }];
  const result = await registerSlashCommands(rest, { clientId: '123', commands });
  assert.deepEqual(result, { scopes: ['global'], globalCount: 1, guildCount: null });
  assert.deepEqual(calls, [[Routes.applicationCommands('123'), { body: commands }]]);
});

test('production command registration clears the stale guild scope after updating global commands', async () => {
  const calls = [];
  const rest = { put: async (...args) => { calls.push(args); return args[1].body; } };
  const commands = [{ name: 'ask', description: 'Current command' }];
  const result = await registerSlashCommands(rest, { clientId: '123', guildId: '456', commands, clearGuildCommands: true });
  assert.deepEqual(result, { scopes: ['global', 'guild-cleared'], globalCount: 1, guildCount: 0 });
  assert.deepEqual(calls, [
    [Routes.applicationCommands('123'), { body: commands }],
    [Routes.applicationGuildCommands('123', '456'), { body: [] }],
  ]);
});

test('command registration rejects an incomplete Discord response', async () => {
  const rest = { put: async () => [] };
  await assert.rejects(() => registerSlashCommands(rest, { clientId: '123', commands: [{ name: 'help' }] }), /global command sync count/);
});

test('runtime command registration status returns a defensive copy', () => {
  setCommandRegistrationState({ ok: true, globalCount: 65, guildCount: 0, scopes: ['global', 'guild-cleared'], syncedAt: '2026-12-17T00:00:00.000Z' });
  const state = getCommandRegistrationState();
  assert.equal(state.ok, true);
  assert.equal(state.globalCount, 65);
  assert.deepEqual(state.scopes, ['global', 'guild-cleared']);
  state.scopes.push('tampered');
  assert.deepEqual(getCommandRegistrationState().scopes, ['global', 'guild-cleared']);
});
