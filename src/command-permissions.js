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

const subcommandPermissions = Object.freeze({
  'event:create': 'ManageEvents',
  'tournament:create': 'ManageEvents',
  'scrim:create': 'ManageEvents',
});

export function requiredCommandPermission(commandName, subcommand = null) {
  if (subcommand && subcommandPermissions[`${commandName}:${subcommand}`]) {
    return subcommandPermissions[`${commandName}:${subcommand}`];
  }
  return commandPermissions[commandName] ?? null;
}

export function hasCommandPermission(interaction, commandName) {
  const subcommand = interaction?.options?.getSubcommand?.(false) ?? null;
  const permission = requiredCommandPermission(commandName, subcommand);
  if (!permission) return true;
  if (interaction?.user?.id && interaction.user.id === interaction.guild?.ownerId) return true;
  const memberPermissions = interaction?.memberPermissions;
  return Boolean(memberPermissions?.has('Administrator') || memberPermissions?.has(permission));
}
