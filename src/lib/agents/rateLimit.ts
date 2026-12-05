import { DEFAULT_RATE_LIMIT_PER_MIN } from "./constants";

const WINDOW_MS = 60_000;

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();
  private limit: number;

  constructor(limit = DEFAULT_RATE_LIMIT_PER_MIN) {
    this.limit = limit;
  }

  check(key: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const timestamps = (this.buckets.get(key) || []).filter((t) => now - t < WINDOW_MS);
    if (timestamps.length >= this.limit) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
      this.buckets.set(key, timestamps);
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    timestamps.push(now);
    this.buckets.set(key, timestamps);
    return { allowed: true, remaining: this.limit - timestamps.length, retryAfterSec: 0 };
  }
}

const envLimit = Number(process.env.RELAYMESH_RATE_LIMIT_PER_MIN || DEFAULT_RATE_LIMIT_PER_MIN);
export const orchestrateLimiter = new SlidingWindowRateLimiter(Number.isFinite(envLimit) && envLimit > 0 ? envLimit : DEFAULT_RATE_LIMIT_PER_MIN);
