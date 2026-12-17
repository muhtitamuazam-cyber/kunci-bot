const commandPermissions = Object.freeze({
  addemoji: 'ManageGuildExpressions',
  role: 'ManageRoles',
  rolepanel: 'ManageRoles',
  autorole: 'ManageRoles',
  levelrole: 'ManageRoles',
  verification: 'ManageRoles',
  starboard: 'ManageChannels',
  giveaway: 'ManageEvents',
  timeout: 'ModerateMembers',
  kick: 'KickMembers',
  ban: 'BanMembers',
  warn: 'ModerateMembers',
  warnings: 'ModerateMembers',
  reports: 'ModerateMembers',
  auditlog: 'ViewAuditLog',
});

export function requiredCommandPermission(commandName) {
  return commandPermissions[commandName] ?? null;
}

export function hasCommandPermission(interaction, commandName) {
  const permission = requiredCommandPermission(commandName);
  if (!permission) return true;
  if (interaction?.user?.id && interaction.user.id === interaction.guild?.ownerId) return true;
  const memberPermissions = interaction?.memberPermissions;
  return Boolean(memberPermissions?.has('Administrator') || memberPermissions?.has(permission));
}
