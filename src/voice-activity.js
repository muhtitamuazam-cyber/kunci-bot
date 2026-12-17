function isEligible(state) {
  return Boolean(
    state?.channelId &&
    state.channelId !== state.guild?.afkChannelId &&
    state.member?.user &&
    state.member.user.bot !== true &&
    !state.selfMute &&
    !state.serverMute &&
    !state.selfDeaf &&
    !state.serverDeaf
  );
}

export function createVoiceActivityTracker({ minimumSessionMs = 10 * 60_000, rewardCooldownMs = 60 * 60_000 } = {}) {
  const sessions = new Map();
  const rewardedAt = new Map();

  return (oldState, newState, now = Date.now()) => {
    const guildId = newState?.guild?.id ?? oldState?.guild?.id;
    const userId = newState?.id ?? oldState?.id;
    if (!guildId || !userId) return false;

    const key = `${guildId}:${userId}`;
    const wasEligible = isEligible(oldState);
    const eligible = isEligible(newState);
    const startedAt = sessions.get(key);

    if (wasEligible && !eligible) {
      sessions.delete(key);
      if (startedAt === undefined || now - startedAt < minimumSessionMs) return false;
      const lastReward = rewardedAt.get(key);
      if (lastReward !== undefined && now - lastReward < rewardCooldownMs) return false;
      rewardedAt.set(key, now);
      return true;
    }

    if (eligible && startedAt === undefined) sessions.set(key, now);
    return false;
  };
}
