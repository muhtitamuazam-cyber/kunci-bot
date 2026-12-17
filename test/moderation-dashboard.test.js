import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardModerationAuthorization, validateDashboardModerationBody } from '../src/moderation-dashboard.js';

const member = (id, position, permissions) => ({ id, permissions: { has: permission => permissions.includes(permission) }, roles: { highest: { comparePositionTo: other => position - other.position, position } } });
const setup = () => ({
  action: 'timeout',
  actor: member('staff', 10, ['ModerateMembers']),
  target: member('member', 2, []),
  guild: { ownerId: 'owner' },
  botMember: member('bot', 20, ['ModerateMembers']),
});

test('dashboard moderation requires staff and bot permission plus safe role hierarchy', () => {
  assert.deepEqual(dashboardModerationAuthorization(setup()), { ok: true });
  assert.equal(dashboardModerationAuthorization({ ...setup(), actor: member('staff', 10, []) }).reason, 'staff_permission_required');
  assert.equal(dashboardModerationAuthorization({ ...setup(), botMember: member('bot', 20, []) }).reason, 'bot_permission_required');
  assert.equal(dashboardModerationAuthorization({ ...setup(), target: member('member', 11, []) }).reason, 'staff_role_hierarchy');
  assert.equal(dashboardModerationAuthorization({ ...setup(), botMember: member('bot', 1, ['ModerateMembers']) }).reason, 'bot_role_hierarchy');
});

test('dashboard moderation protects self and guild owner even from guild owner actor', () => {
  const data = setup();
  data.actor = member('owner', 1, []);
  assert.equal(dashboardModerationAuthorization({ ...data, target: member('owner', 1, []) }).reason, 'self_action_forbidden');
  assert.equal(dashboardModerationAuthorization({ ...data, target: member('protected-owner', 1, []), guild: { ownerId: 'protected-owner' } }).reason, 'guild_owner_protected');
});

test('dashboard moderation body validation restricts action fields and timeout duration', () => {
  assert.deepEqual(validateDashboardModerationBody({ action: 'timeout', userId: '12345678901234567', reason: 'spam', minutes: 30 }), { ok: true, value: { action: 'timeout', userId: '12345678901234567', reason: 'spam', minutes: 30 } });
  assert.equal(validateDashboardModerationBody({ action: 'kick', userId: '12345678901234567', reason: 'spam', minutes: 30 }).ok, false);
  assert.equal(validateDashboardModerationBody({ action: 'ban', userId: '12345678901234567', reason: '  ' }).ok, false);
  assert.equal(validateDashboardModerationBody({ action: 'timeout', userId: '12345678901234567', reason: 'spam', minutes: 40_321 }).ok, false);
  assert.equal(validateDashboardModerationBody({ action: 'delete-guild', userId: '12345678901234567', reason: 'spam' }).ok, false);
});
