// Optional production hardening middleware (zero external dependencies).
// All features are opt-in via environment variables so personal/fan-made installs stay frictionless.

const ENABLE_HARDENING = process.env.ENABLE_HARDENING === 'true';
const ENABLE_RBAC = process.env.ENABLE_RBAC === 'true';
const ENABLE_PASSWORD_RESET = process.env.ENABLE_PASSWORD_RESET === 'true';
const RATE_LIMIT_WINDOW_MS = (+process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
const RATE_LIMIT_MAX = (+process.env.RATE_LIMIT_MAX || 25);
const ADMIN_USERS = new Set(
  String(process.env.ADMIN_USERS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)
);

function securityHeaders(req, res, next) {
  if (!ENABLE_HARDENING) return next();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'"
  );
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function createRateLimiter({ windowMs = RATE_LIMIT_WINDOW_MS, max = RATE_LIMIT_MAX } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) {
      if (v.resetAt <= now) hits.delete(k);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    if (!ENABLE_HARDENING) return next();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let rec = hits.get(ip);
    if (!rec || rec.resetAt <= now) {
      rec = { count: 0, resetAt: now + windowMs };
      hits.set(ip, rec);
    }
    rec.count++;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - rec.count)));
    if (rec.count > max) {
      const retrySec = Math.max(1, Math.ceil((rec.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({ error: `Too many attempts. Try again in ${retrySec}s.` });
    }
    next();
  };
}

function effectiveRole(user) {
  if (!user) return 'learner';
  if (ADMIN_USERS.has(String(user.username || '').toLowerCase())) return 'admin';
  return user.role || 'learner';
}

function requireRole(...allowed) {
  return (req, res, next) => {
    if (!ENABLE_RBAC) return next();
    const role = effectiveRole(req.user);
    if (!allowed.includes(role)) {
      return res.status(403).json({ error: `Requires role: ${allowed.join(' or ')}` });
    }
    next();
  };
}

module.exports = {
  ENABLE_HARDENING,
  ENABLE_RBAC,
  ENABLE_PASSWORD_RESET,
  ADMIN_USERS,
  securityHeaders,
  createRateLimiter,
  effectiveRole,
  requireRole,
};
