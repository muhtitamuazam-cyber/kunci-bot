import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fetchCurrentDashboardStaffMember, isDashboardStaffMember } from '../src/dashboard-auth.js';
import { dashboardConfigurationOptions } from '../src/discord-config-validation.js';
import { hasMessageContentIntent } from '../src/discord-intents.js';
import { GatewayIntentBits } from 'discord.js';

test('runtime intent status checks the resolved Discord client intent bitfield', () => {
  let requestedIntent;
  const client = { options: { intents: { has: intent => { requestedIntent = intent; return true; } } } };
  assert.equal(hasMessageContentIntent(client), true);
  assert.equal(requestedIntent, GatewayIntentBits.MessageContent);
  assert.equal(hasMessageContentIntent({ options: { intents: { has: () => false } } }), false);
  assert.equal(hasMessageContentIntent(null), false);
});

test('dashboard resource options expose only roles and channels the bot can safely use', () => {
  const guild = { id: 'guild', members: { me: { permissions: { has: permission => permission === 'ManageRoles' }, roles: { highest: { position: 10 } } } } };
  const roles = new Map([
    ['base', { id: 'guild', name: '@everyone', position: 0 }],
    ['low', { id: 'low', name: 'Member', position: 2 }],
    ['high', { id: 'high', name: 'Admin', position: 12 }],
    ['managed', { id: 'managed', name: 'Integration', position: 1, managed: true }],
  ]);
  const channels = new Map([
    ['ok', { id: 'ok', name: 'welcome', guildId: 'guild', isTextBased: () => true, permissionsFor: () => ({ has: permissions => Array.isArray(permissions) && permissions.includes('ViewChannel') && permissions.includes('SendMessages') }) }],
    ['read-only', { id: 'read-only', name: 'read-only', guildId: 'guild', isTextBased: () => true, permissionsFor: () => ({ has: () => false }) }],
    ['foreign', { id: 'foreign', name: 'foreign', guildId: 'other', isTextBased: () => true, permissionsFor: () => ({ has: () => true }) }],
    ['voice', { id: 'voice', name: 'voice', guildId: 'guild', isTextBased: () => false, permissionsFor: () => ({ has: () => true }) }],
  ]);
  assert.deepEqual(dashboardConfigurationOptions(guild, roles, channels), {
    roles: [{ id: 'low', name: 'Member' }],
    channels: [{ id: 'ok', name: 'welcome' }],
  });
});

test('dashboard staff access is refreshed from Discord and honors current permissions', async () => {
  const guild = { ownerId: 'owner' };
  let forceFetch;
  guild.members = { fetch: async options => {
    forceFetch = options.force;
    return { id: options.user, permissions: { has: permission => permission === 'ManageGuild' } };
  } };
  const staff = await fetchCurrentDashboardStaffMember(guild, 'staff');
  assert.equal(forceFetch, true, 'the helper must not trust a stale cached Discord member');
  assert.equal(staff.id, 'staff');
  assert.equal(isDashboardStaffMember({ id: 'former-staff', permissions: { has: () => false } }, guild), false);
  assert.equal(isDashboardStaffMember({ id: 'owner', permissions: { has: () => false } }, guild), true);

  guild.members.fetch = async () => ({ id: 'former-staff', permissions: { has: () => false } });
  assert.equal(await fetchCurrentDashboardStaffMember(guild, 'former-staff'), null, 'revoked staff permissions must end dashboard access');
  guild.members.fetch = async () => { throw new Error('Discord unavailable'); };
  assert.equal(await fetchCurrentDashboardStaffMember(guild, 'staff'), null, 'permission checks must fail closed if Discord cannot be queried');
});

test('dashboard analytics endpoints remain private when OAuth is unconfigured', async () => {
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    TEMP: process.env.TEMP,
    TMP: process.env.TMP,
    PORT: '0',
    DASHBOARD_HOST: '127.0.0.1',
    DASHBOARD_PORT: '0',
    DISCORD_OAUTH_CLIENT_ID: '',
    DISCORD_OAUTH_CLIENT_SECRET: '',
    DISCORD_OAUTH_REDIRECT_URI: 'https://dashboard.example.test/auth/discord/callback',
    DASHBOARD_SESSION_SECRET: '',
    DASHBOARD_GUILD_ID: '',
  };
  const projectRoot = process.cwd();
  const isolatedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kunci-dashboard-test-'));
  const child = spawn(process.execPath, [path.join(projectRoot, 'src/dashboard.js')], { cwd: isolatedDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk.toString(); });
  child.stderr.on('data', chunk => { output += chunk.toString(); });
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`dashboard did not start: ${output}`)), 8000);
      const check = () => {
        const match = output.match(/KUNCI dashboard: http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) { clearTimeout(timer); resolve(Number(match[1])); }
        else if (child.exitCode !== null) { clearTimeout(timer); reject(new Error(`dashboard exited early: ${output}`)); }
      };
      child.stdout.on('data', check); child.stderr.on('data', check); child.on('exit', check);
    });
    for (const endpoint of ['/api/metrics', '/api/dashboard', '/api/config', '/api/config/options', '/api/staff']) {
      const response = await fetch(`http://127.0.0.1:${port}${endpoint}`);
      assert.equal(response.status, 401, `${endpoint} must require authentication`);
      assert.deepEqual(await response.json(), { error: 'authentication_required' });
    }
    const configMutation = await fetch(`http://127.0.0.1:${port}/api/config`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: JSON.stringify({ autoRoleId: '12345678901234567' }) });
    assert.equal(configMutation.status, 401, 'configuration writes must require authentication');
    assert.deepEqual(await configMutation.json(), { error: 'authentication_required' });
    const proxyOriginMutation = await fetch(`http://127.0.0.1:${port}/api/config`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://dashboard.example.test' }, body: JSON.stringify({ autoRoleId: '12345678901234567' }) });
    assert.equal(proxyOriginMutation.status, 401, 'trusted public origin behind TLS proxy should pass origin validation and still require authentication');
    assert.deepEqual(await proxyOriginMutation.json(), { error: 'authentication_required' });
    const reportMutation = await fetch(`http://127.0.0.1:${port}/api/staff/reports/resolve`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: JSON.stringify({ reportId: '123', resolution: 'reviewed' }) });
    assert.equal(reportMutation.status, 401, 'report resolution must require an authenticated staff session');
    assert.deepEqual(await reportMutation.json(), { error: 'authentication_required' });
    const moderationMutation = await fetch(`http://127.0.0.1:${port}/api/staff/moderation`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: JSON.stringify({ action: 'kick', userId: '12345678901234567', reason: 'test' }) });
    assert.equal(moderationMutation.status, 401, 'moderation actions must require an authenticated staff session');
    assert.deepEqual(await moderationMutation.json(), { error: 'authentication_required' });
    const roleMutation = await fetch(`http://127.0.0.1:${port}/api/staff/roles`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: JSON.stringify({ action: 'add', userId: '12345678901234567', roleId: '98765432109876543' }) });
    assert.equal(roleMutation.status, 401, 'role management must require an authenticated staff session');
    assert.deepEqual(await roleMutation.json(), { error: 'authentication_required' });
    const aiProviderTest = await fetch(`http://127.0.0.1:${port}/api/ai/test`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: '{}' });
    assert.equal(aiProviderTest.status, 401, 'provider test must require an authenticated staff session');
    assert.deepEqual(await aiProviderTest.json(), { error: 'authentication_required' });
    const status = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.equal(status.status, 200);
    const statusBody = await status.json();
    assert.equal(statusBody.model, 'openrouter/free', 'default model must use the free OpenRouter router');
    assert.equal(statusBody.botReady, false, 'status must report the Discord gateway readiness');
    for (const [route, heading] of [['/terms-of-service', 'Terms of Service'], ['/privacy-policy', 'Privacy Policy']]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`);
      assert.equal(response.status, 200, `${route} must be publicly reachable for the Discord listing`);
      assert.match(response.headers.get('content-type'), /text\/html/);
      assert.match(await response.text(), new RegExp(`KUNCI BOT — ${heading}`));
    }
    const notReadyHealth = await fetch(`http://127.0.0.1:${port}/healthz`);
    assert.equal(notReadyHealth.status, 503, 'health check must fail until the Discord bot is ready');
    assert.deepEqual(await notReadyHealth.json(), { ok: false, service: 'kunci-bot', botReady: false });
    assert.equal(fs.existsSync(path.join(isolatedDir, 'data')), false, 'dashboard must not initialize or migrate bot persistence');
  } finally {
    child.kill();
    if (child.exitCode === null) await new Promise(resolve => child.once('exit', resolve));
    fs.rmSync(isolatedDir, { recursive: true, force: true });
  }
});
