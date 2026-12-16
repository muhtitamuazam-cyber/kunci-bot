import test from 'node:test';
import assert from 'node:assert/strict';
import { commands } from '../src/commands.js';
import { shop, transfer, account, gainXp, leaderboard } from '../src/economy.js';
import { addWarning, getWarnings } from '../src/moderation.js';
import { createTournament, listTournaments, randomTeams, registerTournament } from '../src/gaming.js';
import { createReport, reports, setBirthday } from '../src/social.js';
import { addReminder, pendingReminders, removeReminder } from '../src/reminders.js';
import { clearStarboardChannel, clearVerificationRole, getStarboardChannel, getVerificationRole, setStarboardChannel, setVerificationRole } from '../src/config.js';
import { createBackupSnapshot, runMigrations } from '../src/migrations.js';
import { askOpenRouter, retrieveKnowledge } from '../src/ai.js';
import { findCommonsGif } from '../src/media.js';
import fs from 'node:fs';

test('all slash command names are unique and valid', () => {
  const names = commands.map(command => command.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.includes('ask'));
  assert.ok(names.includes('auditlog'));
});

test('shop exposes virtual items only', () => {
  const items = shop();
  assert.ok(items.length > 0);
  assert.ok(items.every(item => item.price > 0 && typeof item.id === 'string'));
});

test('coin transfer rejects self-transfer and insufficient balance', () => {
  const id = `test-${Date.now()}`;
  account(id);
  assert.equal(transfer(id, id, 1).ok, false);
  assert.equal(transfer(id, `other-${Date.now()}`, 1).ok, false);
});

test('leveling records are isolated per guild', () => {
  const user = `xp-user-${Date.now()}`;
  const guildA = `guild-a-${Date.now()}`;
  const guildB = `guild-b-${Date.now()}`;
  gainXp(user, 100, guildA);
  assert.equal(account(user, guildA).level, 2);
  assert.equal(account(user, guildB).xp, 0);
  assert.equal(leaderboard(guildA).length, 1);
  assert.equal(leaderboard(guildB).length, 1);
  assert.equal(leaderboard(guildB)[0][1].xp, 0);
});

test('warnings persist by guild and member', () => {
  const guild = `test-guild-${Date.now()}`; const member = `test-member-${Date.now()}`;
  addWarning(guild, member, 'moderator', 'test reason');
  assert.equal(getWarnings(guild, member).length, 1);
  assert.equal(getWarnings(guild, member)[0].reason, 'test reason');
});

test('random teams preserve every unique member', () => {
  const teams = randomTeams(['a', 'b', 'c', 'd', 'a'], 2).flat();
  assert.deepEqual(new Set(teams), new Set(['a', 'b', 'c', 'd']));
});

test('tournament creation and registration persist', () => {
  const guild = `tournament-guild-${Date.now()}`;
  const row = createTournament(guild, 'staff', 'KUNCI Cup', 'MGL', '2026-12-31');
  assert.equal(listTournaments(guild)[0].id, row.id);
  assert.equal(registerTournament(guild, row.id, 'player').ok, true);
  assert.deepEqual(listTournaments(guild)[0].participants, ['player']);
});

test('birthday and reports persist', () => {
  const guild = `social-guild-${Date.now()}`;
  assert.equal(setBirthday(guild, 'member', '12-31'), '12-31');
  const row = createReport(guild, 'reporter', 'member', 'spam');
  assert.equal(reports(guild)[0].id, row.id);
  assert.equal(reports(guild)[0].status, 'open');
});

test('reminders persist and can be removed', () => {
  const row = addReminder(`reminder-user-${Date.now()}`, 'test reminder', Date.now() + 60_000);
  assert.ok(pendingReminders().some(item => item.id === row.id));
  removeReminder(row.id);
  assert.equal(pendingReminders().some(item => item.id === row.id), false);
});

test('verification role configuration persists', () => {
  const guild = `verification-guild-${Date.now()}`;
  setVerificationRole(guild, 'role-123');
  assert.equal(getVerificationRole(guild), 'role-123');
  clearVerificationRole(guild);
  assert.equal(getVerificationRole(guild), null);
});

test('command set includes verification and tournament workflows', () => {
  const names = commands.map(command => command.name);
  assert.ok(names.includes('verify'));
  assert.ok(names.includes('verification'));
  assert.ok(names.includes('tournament'));
});

test('starboard channel configuration persists', () => {
  const guild = `starboard-guild-${Date.now()}`;
  setStarboardChannel(guild, 'channel-123');
  assert.equal(getStarboardChannel(guild), 'channel-123');
  clearStarboardChannel(guild);
  assert.equal(getStarboardChannel(guild), null);
});

test('schema migration is idempotent and versioned', () => {
  const first = runMigrations();
  const second = runMigrations();
  assert.equal(first.version, 1);
  assert.equal(second.version, 1);
});

test('backup snapshot captures persisted JSON data', () => {
  const files = createBackupSnapshot();
  assert.ok(files.length > 0);
  assert.ok(files.every(file => fs.existsSync(file)));
});

test('moderation and configuration commands declare permissions', () => {
  const protectedNames = new Set(['warn', 'timeout', 'kick', 'ban', 'auditlog', 'reports', 'role', 'autorole', 'verification', 'starboard']);
  for (const command of commands.filter(item => protectedNames.has(item.name))) assert.ok(command.default_member_permissions, `${command.name} must declare default permissions`);
});

test('AI knowledge retrieval returns only relevant community context', () => {
  const result = JSON.parse(retrieveKnowledge('aturan spam komunitas'));
  assert.ok(Array.isArray(result.rules));
  assert.equal(result.topics, undefined);
});

test('AI rejects invalid input before provider configuration lookup', async () => {
  await assert.rejects(() => askOpenRouter(''), /question is required/);
  await assert.rejects(() => askOpenRouter('x'.repeat(2_001)), /too long/);
});

test('AI grounds explicit community identity answers in the knowledge base', async () => {
  const previous = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-key';
  try {
    const result = await askOpenRouter('Apa nama komunitas?');
    assert.equal(result.grounded, true);
    assert.match(result.text, /\+KUNCI\+ OFFICIAL/);
  } finally {
    if (previous === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previous;
  }
});

test('keyless GIF fallback returns only validated GIF media URLs', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ query: { pages: { 1: { imageinfo: [{ mime: 'image/gif', thumburl: 'https://upload.wikimedia.org/test.gif' }] } } } }) });
  assert.equal(await findCommonsGif('funny', fetchImpl), 'https://upload.wikimedia.org/test.gif');
  const errorFetch = async () => ({ ok: true, json: async () => ({ error: { code: 'temporary' } }) });
  assert.equal(await findCommonsGif('funny', errorFetch), null);
});

test('every registered slash command has an interaction handler reference', () => {
  const source = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  for (const command of commands) assert.match(source, new RegExp(`['"]${command.name}['"]`), `${command.name} has no handler reference`);
});
