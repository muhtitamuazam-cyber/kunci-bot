import test from 'node:test';
import assert from 'node:assert/strict';
import { commands } from '../src/commands.js';
import { buildHelpMessage } from '../src/help.js';

test('help lists every registered slash command exactly once within Discord message limit', () => {
  const message = buildHelpMessage(commands);
  for (const { name } of commands) {
    const occurrences = message.split(`\`/${name}\``).length - 1;
    assert.equal(occurrences, 1, `/${name} should appear once in help`);
  }
  assert.ok(message.length <= 2000, `help is ${message.length} characters`);
});
