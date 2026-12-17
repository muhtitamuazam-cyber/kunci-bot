import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardRoleChangeAuthorization, validateDashboardRoleBody } from '../src/dashboard-role-management.js';

const member = (id, position, permissions = []) => ({ id, permissions: { has: permission => permissions.includes(permission) }, roles: { highest: { position, comparePositionTo: other => position - other.position } } });
const setup = () => ({
  action: 'add',
  actor: member('staff', 15, ['ManageRoles']),
  target: member('member', 4),
  role: { id: 'role', position: 8, managed: false },
  guild: { id: 'guild', ownerId: 'owner' },
  botMember: member('bot', 20, ['ManageRoles']),
});

test('dashboard role management requires staff and bot permission plus safe hierarchy', () => {
  assert.deepEqual(dashboardRoleChangeAuthorization(setup()), { ok: true });
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), actor: member('staff', 15) }).reason, 'staff_permission_required');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), actor: member('staff', 7, ['ManageRoles']) }).reason, 'staff_role_hierarchy');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), target: member('member', 16) }).reason, 'target_role_hierarchy');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), botMember: member('bot', 7, ['ManageRoles']) }).reason, 'bot_role_hierarchy');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), botMember: member('bot', 20) }).reason, 'bot_permission_required');
});

test('dashboard role management protects self, owner, managed and everyone roles', () => {
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), target: member('staff', 4) }).reason, 'self_role_change_forbidden');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), target: member('owner', 4) }).reason, 'guild_owner_protected');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), role: { id: 'managed', position: 8, managed: true } }).reason, 'role_not_assignable');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), role: { id: 'guild', position: 0, managed: false } }).reason, 'role_not_assignable');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), role: { id: 'admin', position: 8, managed: false, permissions: { has: permission => permission === 'Administrator' } } }).reason, 'administrator_role_protected');
  assert.equal(dashboardRoleChangeAuthorization({ ...setup(), actor: member('admin-staff', 15, ['ManageRoles', 'Administrator']), role: { id: 'admin', position: 8, managed: false, permissions: { has: permission => permission === 'Administrator' } } }).reason, 'administrator_role_protected');
});

test('dashboard role action body accepts only add/remove and Discord snowflakes', () => {
  assert.deepEqual(validateDashboardRoleBody({ action: 'remove', userId: '12345678901234567', roleId: '98765432109876543' }), { ok: true, value: { action: 'remove', userId: '12345678901234567', roleId: '98765432109876543' } });
  assert.equal(validateDashboardRoleBody({ action: 'promote', userId: '12345678901234567', roleId: '98765432109876543' }).ok, false);
  assert.equal(validateDashboardRoleBody({ action: 'add', userId: '123', roleId: '98765432109876543' }).ok, false);
  assert.equal(validateDashboardRoleBody({ action: 'remove', userId: '12345678901234567', roleId: '98765432109876543', guildId: 'other' }).ok, false);
});
