export function roleAssignableByBot(guild, role) {
  const botMember = guild?.members?.me;
  return Boolean(
    guild && role && botMember && role.id !== guild.id && !role.managed &&
    botMember.permissions.has('ManageRoles') && role.position < botMember.roles.highest.position,
  );
}

export function channelWritableByBot(guild, channel) {
  const botMember = guild?.members?.me;
  return Boolean(
    guild && channel && botMember && channel.guildId === guild.id && channel.isTextBased() &&
    channel.permissionsFor(botMember)?.has(['ViewChannel', 'SendMessages']),
  );
}
