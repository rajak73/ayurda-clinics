// Minimal in-memory, fixed-window rate limiter (no extra dependency).
// Good enough for a single Render instance; if the backend is ever scaled to
// several instances, move this to a shared store (e.g. Redis).

const createRateLimiter = ({ windowMs, max, message, keyGenerator } = {}) => {
  const hits = new Map();
  const windowLength = windowMs || 15 * 60 * 1000;
  const limit = max || 10;
  const getKey = keyGenerator || ((req) => req.ip || (req.socket && req.socket.remoteAddress) || "unknown");

  const limiter = (req, res, next) => {
    const now = Date.now();
    const key = getKey(req);
    let entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowLength };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > limit) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        success: false,
        message: message || "Too many attempts. Please try again later.",
      });
    }

    // Drop expired entries now and then so the map cannot grow forever.
    if (hits.size > 10000) {
      for (const [k, v] of hits) {
        if (now >= v.resetAt) hits.delete(k);
      }
    }

    return next();
  };

  limiter.reset = () => hits.clear();
  return limiter;
};

// 10 attempts per IP per 15 minutes on login/register endpoints.
const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || "10", 10),
  message: "Too many login attempts. Please try again in a few minutes.",
});

// Separate bucket for sign-ups so failed logins don't block registration.
const registerRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: parseInt(process.env.REGISTER_RATE_LIMIT_MAX || "20", 10),
  message: "Too many sign-up attempts. Please try again later.",
});

// Public call-back form: a few requests per IP per hour is plenty for a real patient.
const callbackRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: parseInt(process.env.CALLBACK_RATE_LIMIT_MAX || "5", 10),
  message: "Too many requests. Please call or WhatsApp the clinic instead.",
});

module.exports = { createRateLimiter, loginRateLimiter, registerRateLimiter, callbackRateLimiter };
