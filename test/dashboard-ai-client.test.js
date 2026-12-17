import test from 'node:test';
import assert from 'node:assert/strict';
import { runAiProviderTest } from '../src/dashboard-ai-client.js';

function createUi() {
  const button = { disabled: false };
  const result = { textContent: '' };
  const form = { querySelector: selector => selector === 'button[type="submit"]' ? button : null };
  const event = { prevented: false, preventDefault() { this.prevented = true; } };
  return { button, result, form, event };
}

test('AI provider success remains visible when dashboard refresh fails', async () => {
  const ui = createUi();
  await runAiProviderTest(ui.event, {
    ...ui,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, latencyMs: 850 }) }),
    refresh: async () => { throw new Error('refresh_failed'); },
  });
  assert.equal(ui.event.prevented, true);
  assert.match(ui.result.textContent, /Provider merespons · 850 ms/);
  assert.match(ui.result.textContent, /ringkasan dashboard gagal diperbarui/);
  assert.equal(ui.button.disabled, false);
});

test('AI provider HTTP errors display the API error without refreshing dashboard', async () => {
  const ui = createUi();
  let refreshed = false;
  await runAiProviderTest(ui.event, {
    ...ui,
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: 'authentication_required' }) }),
    refresh: async () => { refreshed = true; },
  });
  assert.equal(ui.result.textContent, 'authentication_required');
  assert.equal(refreshed, false);
  assert.equal(ui.button.disabled, false);
});

test('AI provider HTML responses produce a concise invalid-response error', async () => {
  const ui = createUi();
  await runAiProviderTest(ui.event, {
    ...ui,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } }),
    refresh: async () => assert.fail('dashboard must not refresh after an invalid provider response'),
  });
  assert.equal(ui.result.textContent, 'Respons uji provider tidak valid (HTTP 200).');
  assert.equal(ui.button.disabled, false);
});
