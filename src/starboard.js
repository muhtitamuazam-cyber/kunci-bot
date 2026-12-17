export function createStarboardReactionHandler({
  getChannelId,
  resolveChannel,
  hasPosted,
  markPosted,
  threshold = 5,
  onPersistenceError = () => {},
}) {
  if (![getChannelId, resolveChannel, hasPosted, markPosted].every(value => typeof value === 'function')) {
    throw new TypeError('Starboard handler requires channel and persistence functions.');
  }
  const inFlight = new Set();

  return async reaction => {
    if (reaction?.partial) {
      reaction = await reaction.fetch?.().catch(() => null);
      if (!reaction) return false;
    }
    const message = reaction?.message;
    const guild = message?.guild;
    if (!guild || reaction.emoji?.name !== '⭐' || (reaction.count ?? 0) < threshold) return false;

    const channelId = getChannelId(guild.id);
    const target = channelId ? resolveChannel(guild, channelId) : null;
    if (!target?.isTextBased?.()) return false;

    const key = `${guild.id}:${message.id}`;
    if (inFlight.has(key) || hasPosted(guild.id, message.id)) return false;
    inFlight.add(key);
    try {
      const authorId = message.author?.id;
      await target.send({
        content: `⭐ **${reaction.count}** — ${authorId ? `<@${authorId}>` : 'member'}\n${message.url}\n> ${(message.content || '[lampiran]').slice(0, 800)}`,
        allowedMentions: { parse: [], users: authorId ? [authorId] : [] },
      });
      try { markPosted(guild.id, message.id); }
      catch (error) { onPersistenceError(error); }
      return true;
    } catch {
      return false;
    } finally {
      inFlight.delete(key);
    }
  };
}
