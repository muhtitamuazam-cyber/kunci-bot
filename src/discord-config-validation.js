export function roleAssignableByBot(guild, role) {
  const botMember = guild?.members?.me;
  return Boolean(
    guild && role && botMember && role.id !== guild.id && !role.managed && !role.permissions?.has('Administrator') &&
    botMember.permissions.has('ManageRoles') && role.position < botMember.roles.highest.position,
  );
}

export function hasEffectiveVerificationRole(autoRoleId, verificationRoleId) {
  return Boolean(verificationRoleId && verificationRoleId !== autoRoleId);
}

export function channelWritableByBot(guild, channel) {
  const botMember = guild?.members?.me;
  return Boolean(
    guild && channel && botMember && channel.guildId === guild.id && channel.isTextBased() &&
    channel.permissionsFor(botMember)?.has(['ViewChannel', 'SendMessages']),
  );
}

export function dashboardConfigurationOptions(guild, roles, channels) {
  return {
    roles: [...roles.values()].filter(role => roleAssignableByBot(guild, role)).map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    channels: [...channels.values()].filter(channel => channelWritableByBot(guild, channel)).map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
