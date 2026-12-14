/**
 * In-Memory Sliding Window Rate Limiter
 * Provides rate limiting protection for sensitive endpoints (checkout, email dispatch, bookings).
 */

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

export interface RateLimitOptions {
  limit?: number;        // Maximum requests allowed in the window (default: 10)
  windowMs?: number;     // Window size in milliseconds (default: 60,000ms = 1 minute)
}

export function checkRateLimit(identifier: string, options: RateLimitOptions = {}) {
  const limit = options.limit || 10;
  const windowMs = options.windowMs || 60 * 1000;
  const now = Date.now();

  const record = store[identifier];

  // Clean up or initialize
  if (!record || now > record.resetTime) {
    store[identifier] = {
      count: 1,
      resetTime: now + windowMs,
    };
    return {
      allowed: true,
      remaining: limit - 1,
      resetTime: now + windowMs,
    };
  }

  // Increment
  record.count += 1;

  if (record.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
    };
  }

  return {
    allowed: true,
    remaining: limit - record.count,
    resetTime: record.resetTime,
  };
}
