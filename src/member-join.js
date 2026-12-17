function recordAuditSafely(recordAudit, guildId, type, actorId, subjectId, detail, logError) {
  try { recordAudit(guildId, type, actorId, subjectId, detail); }
  catch (error) { logError(`${type}_audit_error`, error); }
}

export async function processMemberJoin(member, {
  getInviteChanges,
  incrementInviteCount,
  getAutoRole,
  roleAssignableByBot,
  getWelcomeChannel,
  recordAudit,
  logError = () => {},
} = {}) {
  const { guild, id: memberId } = member;
  const guildId = guild.id;
  const botId = member.client.user.id;
  const result = { invitesTracked: 0, autoRole: 'not_configured', welcome: 'unavailable' };

  try {
    const changes = await getInviteChanges(guild);
    for (const { invite, uses } of changes) {
      if (!invite.inviter?.id) continue;
      try {
        incrementInviteCount(guildId, invite.inviter.id, uses);
        recordAuditSafely(recordAudit, guildId, 'invite_used', invite.inviter.id, memberId, `code:${invite.code};uses:${uses}`, logError);
        result.invitesTracked += uses;
      } catch (error) { logError('invite_tracking_error', error); }
    }
  } catch (error) { logError('invite_fetch_error', error); }

  try {
    const autoRoleId = getAutoRole(guildId);
    const autoRole = autoRoleId ? guild.roles.cache.get(autoRoleId) : null;
    if (!autoRole) result.autoRole = autoRoleId ? 'missing' : 'not_configured';
    else if (!roleAssignableByBot(guild, autoRole)) {
      result.autoRole = 'not_assignable';
      recordAuditSafely(recordAudit, guildId, 'autorole_failed', botId, memberId, `role:${autoRole.id}; bot permission or hierarchy invalid`, logError);
    } else {
      try {
        await member.roles.add(autoRole, 'Configured auto-role');
        result.autoRole = 'assigned';
        recordAuditSafely(recordAudit, guildId, 'autorole_assigned', botId, memberId, `role:${autoRole.id}`, logError);
      } catch (error) {
        result.autoRole = 'failed';
        recordAuditSafely(recordAudit, guildId, 'autorole_failed', botId, memberId, `role:${autoRole.id}; code:${String(error?.code ?? 'unknown').slice(0, 40)}`, logError);
        logError('autorole_error', error);
      }
    }
  } catch (error) { result.autoRole = 'failed'; logError('autorole_setup_error', error); }

  try {
    const configuredId = getWelcomeChannel(guildId);
    const configured = configuredId ? guild.channels.cache.get(configuredId) : null;
    const channel = configured?.isTextBased() ? configured : guild.systemChannel;
    if (channel?.isTextBased()) {
      await channel.send({
        content: `Selamat datang <@${memberId}> di **${guild.name}**! Gunakan /help untuk melihat fitur KUNCI BOT.`,
        allowedMentions: { users: [memberId] },
      });
      result.welcome = 'sent';
    }
  } catch (error) { result.welcome = 'failed'; logError('welcome_error', error); }

  return result;
}
