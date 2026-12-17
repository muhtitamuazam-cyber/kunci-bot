const actionPermissions = {
  timeout: 'ModerateMembers',
  kick: 'KickMembers',
  ban: 'BanMembers',
};

export function dashboardModerationAuthorization({ action, actor, target, guild, botMember }) {
  const permission = actionPermissions[action];
  if (!permission) return { ok: false, reason: 'invalid_action' };
  if (!actor || !target || !guild || !botMember) return { ok: false, reason: 'member_unavailable' };
  if (target.id === actor.id) return { ok: false, reason: 'self_action_forbidden' };
  if (target.id === guild.ownerId) return { ok: false, reason: 'guild_owner_protected' };

  const actorIsOwner = actor.id === guild.ownerId;
  if (!actorIsOwner && !actor.permissions.has(permission)) return { ok: false, reason: 'staff_permission_required' };
  if (!actorIsOwner && target.roles.highest.comparePositionTo(actor.roles.highest) >= 0) return { ok: false, reason: 'staff_role_hierarchy' };
  if (!botMember.permissions.has(permission)) return { ok: false, reason: 'bot_permission_required' };
  if (target.roles.highest.comparePositionTo(botMember.roles.highest) >= 0) return { ok: false, reason: 'bot_role_hierarchy' };
  return { ok: true };
}

export function validateDashboardModerationBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false };
  const allowed = body.action === 'timeout' ? ['action', 'userId', 'reason', 'minutes'] : ['action', 'userId', 'reason'];
  if (Object.keys(body).some(key => !allowed.includes(key))) return { ok: false };
  if (!actionPermissions[body.action] || typeof body.userId !== 'string' || !/^\d{17,20}$/.test(body.userId)) return { ok: false };
  if (typeof body.reason !== 'string' || !body.reason.trim() || body.reason.length > 500) return { ok: false };
  if (body.action === 'timeout' && (!Number.isInteger(body.minutes) || body.minutes < 1 || body.minutes > 40_320)) return { ok: false };
  return { ok: true, value: { action: body.action, userId: body.userId, reason: body.reason.trim(), ...(body.action === 'timeout' ? { minutes: body.minutes } : {}) } };
}
