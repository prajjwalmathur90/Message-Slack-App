import { StatusCodes } from "http-status-codes";

/**
 * Lightweight fixed-window rate limiter (zero extra dependencies).
 * Keys by authenticated user ID when available, falling back to client IP.
 */
export function createRateLimiter({
  windowMs = 60 * 1000,
  maxRequests = 20,
  message = "Too many requests. Please try again later.",
} = {}) {
  const buckets = new Map();

  // Periodically prune expired buckets to avoid unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const key = req.user ? `user:${req.user}` : `ip:${req.ip || "unknown"}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(StatusCodes.TOO_MANY_REQUESTS).json({
        success: false,
        message,
        err: { retryAfterSeconds },
        data: {},
      });
    }

    existing.count += 1;
    return next();
  };
}
