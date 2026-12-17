export function ticketChannelName(username, subject) {
  const normalize = (value, fallback, maxLength) => String(value ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
    .slice(0, maxLength).replace(/-$/g, '') || fallback;
  const user = normalize(username, 'member', 24);
  const topic = normalize(subject, 'support', 30);
  return `ticket-${user}-${topic}`.slice(0, 95).replace(/-$/g, '') || 'ticket-support';
}

export function findOpenTicket(guild, ownerId) {
  const topic = `owner:${ownerId}`;
  return [...guild.channels.cache.values()].find(channel => channel.topic === topic && channel.name?.startsWith('ticket-')) ?? null;
}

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
