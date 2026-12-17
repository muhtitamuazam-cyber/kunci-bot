export async function deliverEventReminder(event, { fetchChannel, markSent, now = Date.now, logError = () => {} } = {}) {
  let channel;
  try { channel = await fetchChannel(event.channelId); }
  catch (error) {
    logError('event_reminder_channel_error', error);
    return { status: 'retry', retry: event.eventAt > now() };
  }
  if (!channel?.isTextBased?.()) return { status: 'channel_unavailable', retry: event.eventAt > now() };

  let message;
  try {
    message = await channel.send({
      content: `⏰ Pengingat: event **${event.name}** dimulai <t:${Math.floor(event.eventAt / 1000)}:R> (<t:${Math.floor(event.eventAt / 1000)}:f>).`,
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    logError('event_reminder_send_error', error);
    return { status: 'send_failed', retry: event.eventAt > now() };
  }
  if (!message) return { status: 'send_failed', retry: event.eventAt > now() };

  try {
    const persisted = markSent(event.guildId, event.id);
    if (!persisted) {
      logError('event_reminder_persist_skipped', new Error('Reminder was sent but no pending event record was updated.'));
      return { status: 'sent_unrecorded', retry: false };
    }
    return { status: 'sent', retry: false };
  } catch (error) {
    logError('event_reminder_persist_error', error);
    return { status: 'sent_unrecorded', retry: false };
  }
}
