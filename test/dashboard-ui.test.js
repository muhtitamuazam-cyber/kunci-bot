import test from 'node:test';
import assert from 'node:assert/strict';
import { renderDashboardPage } from '../src/dashboard-ui.js';

const base = {
  applicationId: '1545636382318272552',
  commandCount: 68,
  model: 'openrouter/free',
  hasKnowledge: true,
  oauthConfigured: true,
};

test('public dashboard landing page exposes Discord login without staff-only controls', () => {
  const html = renderDashboardPage(base);
  assert.match(html, /<title>KUNCI BOT Dashboard<\/title>/);
  assert.match(html, /Login dengan Discord/);
  assert.match(html, /\/auth\/discord/);
  assert.match(html, /1545636382318272552/);
  assert.match(html, /68/);
  assert.match(html, /openrouter\/free/);
  assert.doesNotMatch(html, /id="server-config"/);
  assert.doesNotMatch(html, /id="module-list"/);
  assert.doesNotMatch(html, /id="dashboard-role-action"/);
});

test('public dashboard landing page hides Discord login when OAuth is unconfigured', () => {
  const html = renderDashboardPage({ ...base, oauthConfigured: false });
  assert.doesNotMatch(html, /href="\/auth\/discord"/);
  assert.match(html, /OAuth2 belum dikonfigurasi/);
});

test('authenticated dashboard renders all interactive staff controls and escapes identity data', () => {
  const runAiProviderTest = async () => {};
  const html = renderDashboardPage({
    ...base,
    authenticated: true,
    username: '<img src=x onerror=alert(1)>',
    runAiProviderTest,
  });
  for (const id of [
    'runtime-status',
    'module-list',
    'ai-provider-test',
    'ai-provider-result',
    'staff-quick',
    'report-list',
    'moderation-action',
    'moderation-result',
    'dashboard-role-action',
    'dashboard-role-result',
    'server-config',
    'config-result',
    'refresh-dashboard',
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `authenticated dashboard must include #${id}`);
  }
  assert.match(html, /href="#modules"/);
  assert.match(html, /href="\/auth\/logout"/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  assert.ok(html.includes(runAiProviderTest.toString()), 'provider test helper must be embedded for the AI button');
  assert.match(html, /id="hero-bot-status"/);
  assert.match(html, /id="stat-members"/);
});
