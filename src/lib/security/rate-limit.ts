export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface Bucket {
  timestamps: number[];
}

const store = new Map<string, Bucket>();

/**
 * Sliding-window in-memory rate limiter for per-user / per-IP API throttling.
 * For multi-region high-scale deployments, back this interface with Upstash Redis.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = store.get(key) ?? { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => ts > windowStart);

  if (existing.timestamps.length >= limit) {
    const oldest = existing.timestamps[0] ?? now;
    store.set(key, existing);
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + windowMs,
    };
  }

  existing.timestamps.push(now);
  store.set(key, existing);

  // Prevent unbounded growth on long-lived Node processes
  if (store.size > 10_000) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] < windowStart) {
        store.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.timestamps.length),
    resetAt: now + windowMs,
  };
}
