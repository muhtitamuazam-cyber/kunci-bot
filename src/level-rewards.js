export async function applyLevelReward(member, level, {
  getLevelRewards,
  roleAssignableByBot,
  recordAudit,
  logError = () => {},
} = {}) {
  if (!member?.guild || !Number.isInteger(level)) return null;
  const configured = getLevelRewards(member.guild.id);
  const eligible = configured.filter(row => row.level <= level);
  const targetRow = eligible.at(-1);
  if (!targetRow) return null;
  const botMember = member.guild.members.me;
  const target = member.guild.roles.cache.get(targetRow.roleId);
  if (!roleAssignableByBot(member.guild, target)) return null;
  const previousRewardIds = new Set(eligible.filter(row => row.roleId !== target.id).map(row => row.roleId));
  const previousRoles = member.roles.cache.filter(role => previousRewardIds.has(role.id) && role.position < botMember.roles.highest.position);
  try {
    if (previousRoles.size) await member.roles.remove(previousRoles, 'Replacing lower level reward role');
    if (!member.roles.cache.has(target.id)) await member.roles.add(target, `Reached level ${level}`);
    if (!member.roles.cache.has(target.id)) return null;
    const actorId = member.client?.user?.id ?? botMember?.id ?? null;
    recordAudit(member.guild.id, 'level_reward', actorId, member.id, `level:${targetRow.level} role:${target.id}`);
    return target;
  } catch (error) {
    logError('level_reward_error', error);
    return null;
  }
}
