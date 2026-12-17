export function createActivityXpGate({ cooldownMs = 60_000 } = {}) {
  const rewardedAt = new Map();
  let lastPruneAt = 0;
  return (key, now = Date.now()) => {
    const previous = rewardedAt.get(key);
    if (previous !== undefined && now - previous < cooldownMs) return false;
    rewardedAt.set(key, now);
    if (rewardedAt.size > 5_000 && now - lastPruneAt >= cooldownMs) {
      for (const [entry, timestamp] of rewardedAt) if (now - timestamp >= cooldownMs * 4) rewardedAt.delete(entry);
      lastPruneAt = now;
    }
    return true;
  };
}
