const supportedActions = new Set(['add', 'remove']);

export function validateDashboardRoleBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false };
  if (Object.keys(body).some(key => !['action', 'userId', 'roleId'].includes(key))) return { ok: false };
  if (!supportedActions.has(body.action) || typeof body.userId !== 'string' || !/^\d{17,20}$/.test(body.userId) || typeof body.roleId !== 'string' || !/^\d{17,20}$/.test(body.roleId)) return { ok: false };
  return { ok: true, value: { action: body.action, userId: body.userId, roleId: body.roleId } };
}

export function dashboardRoleChangeAuthorization({ action, actor, target, role, guild, botMember }) {
  if (!supportedActions.has(action)) return { ok: false, reason: 'invalid_action' };
  if (!actor || !target || !role || !guild || !botMember) return { ok: false, reason: 'member_or_role_unavailable' };
  if (actor.id === target.id) return { ok: false, reason: 'self_role_change_forbidden' };
  if (target.id === guild.ownerId) return { ok: false, reason: 'guild_owner_protected' };
  if (role.id === guild.id || role.managed) return { ok: false, reason: 'role_not_assignable' };
  if (actor.id !== guild.ownerId && !actor.permissions?.has('ManageRoles')) return { ok: false, reason: 'staff_permission_required' };
  if (role.permissions?.has('Administrator') && actor.id !== guild.ownerId && !actor.permissions?.has('Administrator')) return { ok: false, reason: 'administrator_role_protected' };
  if (actor.id !== guild.ownerId && role.position >= actor.roles.highest.position) return { ok: false, reason: 'staff_role_hierarchy' };
  if (actor.id !== guild.ownerId && target.roles.highest.comparePositionTo(actor.roles.highest) >= 0) return { ok: false, reason: 'target_role_hierarchy' };
  if (!botMember.permissions?.has('ManageRoles')) return { ok: false, reason: 'bot_permission_required' };
  if (role.position >= botMember.roles.highest.position) return { ok: false, reason: 'bot_role_hierarchy' };
  return { ok: true };
}
