function isMissing(error, code) { return error?.code === code || error?.status === 404; }

export async function deliverGiveawayEnd(giveaway, { fetchChannel, fetchMessage, chooseWinner, prepareEnd, cancel, finish, logError = () => {} } = {}) {
  let channelError;
  let channel;
  try { channel = await fetchChannel(giveaway.channelId); }
  catch (error) { channelError = error; }
  if (!channel) {
    if (isMissing(channelError, 10003)) {
      try { cancel(giveaway.messageId, 'announcement_channel_deleted'); }
      catch (error) { logError('giveaway_cancel_error', error); }
      return { status: 'cancelled', retry: false };
    }
    return { status: 'retry', retry: true, giveaway };
  }
  if (!channel.isTextBased?.()) {
    try { cancel(giveaway.messageId, 'announcement_channel_unavailable'); }
    catch (error) { logError('giveaway_cancel_error', error); }
    return { status: 'cancelled', retry: false };
  }

  let row = giveaway;
  if (row.status !== 'ending') {
    let message;
    let messageError;
    try { message = await fetchMessage(channel, giveaway.messageId); }
    catch (error) { messageError = error; }
    if (!message) {
      if (isMissing(messageError, 10008)) {
        try { cancel(giveaway.messageId, 'giveaway_message_deleted'); }
        catch (error) { logError('giveaway_cancel_error', error); }
        return { status: 'cancelled', retry: false };
      }
      return { status: 'retry', retry: true, giveaway };
    }

    let users = [];
    const reactionUsers = message.reactions?.cache?.get('🎉')?.users;
    if (reactionUsers) {
      try { users = [...(await reactionUsers.fetch()).values()]; }
      catch { return { status: 'retry', retry: true, giveaway }; }
    }
    try { row = prepareEnd(giveaway.messageId, chooseWinner(users)?.id ?? null); }
    catch (error) { logError('giveaway_prepare_error', error); return { status: 'retry', retry: true, giveaway }; }
    if (!row) return { status: 'inactive', retry: false };
  }

  let announcementChannel;
  let announcementChannelError;
  try { announcementChannel = await fetchChannel(row.channelId); }
  catch (error) { announcementChannelError = error; }
  if (!announcementChannel) {
    if (isMissing(announcementChannelError, 10003)) {
      try { cancel(row.messageId, 'announcement_channel_deleted'); }
      catch (error) { logError('giveaway_cancel_error', error); }
      return { status: 'cancelled', retry: false };
    }
    return { status: 'retry', retry: true, giveaway: row };
  }
  if (!announcementChannel.isTextBased?.()) {
    try { cancel(row.messageId, 'announcement_channel_unavailable'); }
    catch (error) { logError('giveaway_cancel_error', error); }
    return { status: 'cancelled', retry: false };
  }

  const winner = row.winnerId;
  let announcement;
  try {
    announcement = await announcementChannel.send({
      content: winner ? `🏆 Selamat <@${winner}>! Kamu memenangkan **${row.prize}**.` : `Giveaway **${row.prize}** berakhir tanpa peserta.`,
      allowedMentions: winner ? { users: [winner] } : { parse: [] },
    });
  } catch (error) { logError('giveaway_announcement_error', error); }
  if (!announcement) return { status: 'retry', retry: true, giveaway: row };

  try {
    const completed = finish(row.messageId);
    return completed ? { status: 'completed', retry: false, giveaway: completed } : { status: 'sent_unrecorded', retry: false, giveaway: row };
  } catch (error) {
    logError('giveaway_completion_persist_error', error);
    return { status: 'sent_unrecorded', retry: false, giveaway: row };
  }
}
