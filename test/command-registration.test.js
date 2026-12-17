import test from 'node:test';
import assert from 'node:assert/strict';
import { Routes } from 'discord.js';
import { registerSlashCommands, shouldClearGuildCommands } from '../src/command-registration.js';
import { getCommandRegistrationState, setCommandRegistrationState } from '../src/command-registration-state.js';
import { commands } from '../src/commands.js';
import { hasCommandPermission, requiredCommandPermission, requiredInteractionPermission } from '../src/command-permissions.js';

test('all registered slash command schemas fit Discord name, description, option and choice limits', () => {
  const names = new Set();
  const checkOptions = (commandName, options = []) => {
    assert.ok(options.length <= 25, `${commandName} has at most 25 options`);
    let optionalSeen = false;
    for (const option of options) {
      assert.ok(option.name.length >= 1 && option.name.length <= 32, `${commandName}.${option.name} name length`);
      assert.ok(option.description.length >= 1 && option.description.length <= 100, `${commandName}.${option.name} description length`);
      if (!option.required) optionalSeen = true;
      else assert.equal(optionalSeen, false, `${commandName}.${option.name} required options precede optional options`);
      assert.ok((option.choices?.length ?? 0) <= 25, `${commandName}.${option.name} choice count`);
      for (const choice of option.choices ?? []) {
        assert.ok(choice.name.length >= 1 && choice.name.length <= 100, `${commandName}.${option.name} choice name length`);
        if (typeof choice.value === 'string') assert.ok(choice.value.length >= 1 && choice.value.length <= 100, `${commandName}.${option.name} choice value length`);
      }
      checkOptions(`${commandName}.${option.name}`, option.options ?? []);
    }
  };

  for (const command of commands) {
    assert.ok(!names.has(command.name), `${command.name} is unique`);
    names.add(command.name);
    assert.ok(command.name.length >= 1 && command.name.length <= 32, `${command.name} name length`);
    assert.ok(command.description.length >= 1 && command.description.length <= 100, `${command.name} description length`);
    checkOptions(command.name, command.options ?? []);
  }
});

test('sensitive slash commands enforce their Discord permissions again in the runtime handler', () => {
  const cases = [
    ['addemoji', 'ManageGuildExpressions'], ['role', 'ManageRoles'], ['rolepanel', 'ManageRoles'],
    ['autorole', 'ManageRoles'], ['levelrole', 'ManageRoles'], ['verification', 'ManageRoles'],
    ['starboard', 'ManageChannels'], ['giveaway', 'ManageEvents'], ['timeout', 'ModerateMembers'],
    ['kick', 'KickMembers'], ['ban', 'BanMembers'], ['warn', 'ModerateMembers'],
    ['warnings', 'ModerateMembers'], ['reports', 'ModerateMembers'], ['auditlog', 'ViewAuditLog'],
  ];
  for (const [command, permission] of cases) {
    assert.equal(requiredCommandPermission(command), permission);
    assert.equal(hasCommandPermission({ memberPermissions: { has: value => value === 'Administrator' } }, command), true, `${command} permits administrators`);
    assert.equal(hasCommandPermission({ memberPermissions: { has: value => value === permission } }, command), true, `${command} permits its required role`);
    assert.equal(hasCommandPermission({ memberPermissions: { has: () => false } }, command), false, `${command} rejects members without its permission`);
  }
  for (const command of commands.filter(item => item.default_member_permissions != null)) {
    assert.ok(requiredCommandPermission(command.name), `${command.name} has a runtime permission check`);
  }
  assert.equal(hasCommandPermission({ user: { id: 'owner' }, guild: { ownerId: 'owner' }, memberPermissions: { has: () => false } }, 'ban'), true);
  assert.equal(hasCommandPermission({ memberPermissions: { has: () => false } }, 'help'), true);
});

test('event, tournament, and scrim creation require Manage Events while public read and registration remain open', () => {
  for (const command of ['event', 'tournament', 'scrim']) {
    assert.equal(requiredCommandPermission(command, 'create'), 'ManageEvents');
    assert.equal(hasCommandPermission({ options: { getSubcommand: () => 'create' }, memberPermissions: { has: value => value === 'ManageEvents' } }, command), true);
    assert.equal(hasCommandPermission({ options: { getSubcommand: () => 'create' }, memberPermissions: { has: () => false } }, command), false);
    assert.equal(hasCommandPermission({ options: { getSubcommand: () => 'list' }, memberPermissions: { has: () => false } }, command), true);
  }
  assert.equal(hasCommandPermission({ options: { getSubcommand: () => 'register' }, memberPermissions: { has: () => false } }, 'tournament'), true);
  assert.equal(hasCommandPermission({ options: { getSubcommand: () => 'register' }, memberPermissions: { has: () => false } }, 'scrim'), true);
  for (const command of ['event', 'tournament', 'scrim']) {
    assert.equal(requiredInteractionPermission({ commandName: command, options: { getSubcommand: () => 'create' } }), 'ManageEvents', `${command} denial must report the create permission`);
  }
});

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
