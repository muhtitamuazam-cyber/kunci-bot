export function ticketPermissionOverwrites(guildId, ownerId, botId, roles = []) {
  const overwrites = [
    { id: guildId, deny: ['ViewChannel'] },
    { id: ownerId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] },
  ];
  for (const role of roles) {
    if (role.id === guildId || !role.permissions?.has('ManageChannels')) continue;
    overwrites.push({ id: role.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] });
  }
  overwrites.push({ id: botId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageChannels'] });
  return overwrites;
}
