export function createWindowCounter({ windowMs = 10_000, maxKeys = 10_000 } = {}) {
  if (!Number.isFinite(windowMs) || windowMs < 1 || !Number.isInteger(maxKeys) || maxKeys < 1) throw new TypeError('Invalid moderation window options.');
  const windows = new Map();
  let lastPruneAt = 0;

  return {
    record(key, now = Date.now()) {
      const previous = windows.get(key) ?? [];
      const active = previous.filter(timestamp => now >= timestamp && now - timestamp < windowMs);
      active.push(now);
      windows.set(key, active);
      if (windows.size > maxKeys || windows.size === maxKeys && now - lastPruneAt >= windowMs) {
        for (const [entry, timestamps] of windows) {
          const fresh = timestamps.filter(timestamp => now >= timestamp && now - timestamp < windowMs);
          if (fresh.length) windows.set(entry, fresh);
          else windows.delete(entry);
        }
        lastPruneAt = now;
      }
      if (windows.size > maxKeys) windows.delete(windows.keys().next().value);
      return active.length;
    },
    get size() { return windows.size; },
  };
}

export function createCooldownGate({ cooldownMs = 60_000, maxKeys = 10_000 } = {}) {
  if (!Number.isFinite(cooldownMs) || cooldownMs < 1 || !Number.isInteger(maxKeys) || maxKeys < 1) throw new TypeError('Invalid moderation cooldown options.');
  const lastActionAt = new Map();
  let lastPruneAt = 0;

  return {
    consume(key, now = Date.now()) {
      const previous = lastActionAt.get(key);
      if (previous !== undefined && now >= previous && now - previous < cooldownMs) return false;
      if (!lastActionAt.has(key) && lastActionAt.size >= maxKeys) {
        for (const [entry, timestamp] of lastActionAt) if (now < timestamp || now - timestamp >= cooldownMs) lastActionAt.delete(entry);
        lastPruneAt = now;
        if (lastActionAt.size >= maxKeys) lastActionAt.delete(lastActionAt.keys().next().value);
      } else if (now - lastPruneAt >= cooldownMs) {
        for (const [entry, timestamp] of lastActionAt) if (now < timestamp || now - timestamp >= cooldownMs) lastActionAt.delete(entry);
        lastPruneAt = now;
      }
      lastActionAt.set(key, now);
      return true;
    },
    get size() { return lastActionAt.size; },
  };
}
