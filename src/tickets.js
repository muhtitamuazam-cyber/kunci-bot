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

export async function createTicketChannel({ createChannel, sendOpeningMessage, rollbackChannel, recordAudit, guildId, actorId, logError = () => {} }) {
  const channel = await createChannel();
  try {
    await sendOpeningMessage(channel);
  } catch (error) {
    let rolledBack = false;
    try { await rollbackChannel(channel); rolledBack = true; }
    catch (rollbackError) { logError('ticket_rollback_error', rollbackError); }
    try { recordAudit(guildId, 'ticket_create_failed', actorId, actorId, `channel:${channel.id}; rollback:${rolledBack}; code:${String(error?.code ?? 'unknown').slice(0, 40)}`); }
    catch (auditError) { logError('ticket_create_failure_audit_error', auditError); }
    return { ok: false, reason: 'opening_message_failed', channel, rolledBack };
  }

  let audited = true;
  try { recordAudit(guildId, 'ticket_create', actorId, actorId, channel.name); }
  catch (error) { audited = false; logError('ticket_create_audit_error', error); }
  return { ok: true, channel, audited };
}

export async function closeTicketChannel({ channel, deleteChannel, recordAudit, guildId, actorId, subjectId, logError = () => {} }) {
  try { await deleteChannel(channel); }
  catch (error) {
    try { recordAudit(guildId, 'ticket_close_failed', actorId, subjectId, `code:${String(error?.code ?? 'unknown').slice(0, 40)}`); }
    catch (auditError) { logError('ticket_close_failure_audit_error', auditError); }
    return { ok: false, reason: 'delete_failed' };
  }
  let audited = true;
  try { recordAudit(guildId, 'ticket_close', actorId, subjectId, channel.name); }
  catch (error) { audited = false; logError('ticket_close_audit_error', error); }
  return { ok: true, audited };
}
