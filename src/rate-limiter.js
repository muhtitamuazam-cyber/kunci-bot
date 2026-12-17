export function createSlidingWindowRateLimiter({ limit, windowMs, maxKeys = 10_000, now = Date.now } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1 || !Number.isInteger(maxKeys) || maxKeys < 1 || typeof now !== 'function') {
    throw new TypeError('Invalid sliding-window rate limiter options.');
  }
  const buckets = new Map();

  function prune(currentTime) {
    for (const [key, timestamps] of buckets) {
      const active = timestamps.filter(timestamp => currentTime - timestamp < windowMs);
      if (active.length) buckets.set(key, active);
      else buckets.delete(key);
    }
  }

  return {
    consume(key) {
      if (typeof key !== 'string' || !key) throw new TypeError('Rate-limit key is required.');
      const currentTime = now();
      const active = (buckets.get(key) ?? []).filter(timestamp => currentTime - timestamp < windowMs);
      if (active.length >= limit) {
        buckets.set(key, active);
        throw new Error('AI rate limit');
      }
      if (!buckets.has(key) && buckets.size >= maxKeys) {
        prune(currentTime);
        if (buckets.size >= maxKeys) throw new Error('AI rate limit');
      }
      active.push(currentTime);
      buckets.set(key, active);
      return active.length;
    },
    get size() { return buckets.size; },
  };
}
