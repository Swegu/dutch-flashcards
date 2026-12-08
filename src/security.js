// Live runtime configuration & optional production hardening middleware (zero external dependencies).
// Settings default to environment variables and can be overridden live from the Admin Panel (persisted in SQLite `meta`).

const db = require('./db');

const ADMIN_USERS = new Set(
  String(process.env.ADMIN_USERS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)
);

const RATE_LIMIT_WINDOW_MS = (+process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);

const getMeta = k => db.prepare('SELECT value FROM meta WHERE key=?').get(k)?.value;
const setMeta = (k, v) => db.prepare('INSERT INTO meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, String(v));

function readBool(metaKey, envVal, fallback) {
  const stored = getMeta(metaKey);
  if (stored === 'true' || stored === '1') return true;
  if (stored === 'false' || stored === '0') return false;
  if (envVal === 'true' || envVal === '1') return true;
  if (envVal === 'false' || envVal === '0') return false;
  return fallback;
}

function readStr(metaKey, envVal, fallback = '') {
  const stored = getMeta(metaKey);
  if (stored !== undefined && stored !== null) return stored;
  return envVal !== undefined ? String(envVal) : fallback;
}

function readNum(metaKey, envVal, fallback, min, max) {
  const stored = getMeta(metaKey);
  const raw = stored !== undefined ? Number(stored) : Number(envVal);
  if (Number.isFinite(raw) && raw > 0) return Math.max(min, Math.min(max, Math.round(raw)));
  return fallback;
}

function getConfig() {
  return {
    allowRegistration: readBool('cfg:allowRegistration', process.env.ALLOW_REGISTRATION, true),
    enableRbac: readBool('cfg:enableRbac', process.env.ENABLE_RBAC, false),
    enableHardening: readBool('cfg:enableHardening', process.env.ENABLE_HARDENING, false),
    enablePasswordReset: readBool('cfg:enablePasswordReset', process.env.ENABLE_PASSWORD_RESET, false),
    allowCustomWords: readBool('cfg:allowCustomWords', process.env.ALLOW_CUSTOM_WORDS, true),
    rateLimitMax: readNum('cfg:rateLimitMax', process.env.RATE_LIMIT_MAX, 25, 5, 500),
    oidcIssuer: readStr('cfg:oidcIssuer', process.env.OIDC_ISSUER, '').replace(/\/+$/, ''),
    oidcClientId: readStr('cfg:oidcClientId', process.env.OIDC_CLIENT_ID, ''),
    oidcClientSecret: readStr('cfg:oidcClientSecret', process.env.OIDC_CLIENT_SECRET, ''),
    oidcProviderName: readStr('cfg:oidcProviderName', process.env.OIDC_PROVIDER_NAME, 'SSO') || 'SSO',
    oidcRedirectUri: readStr('cfg:oidcRedirectUri', process.env.OIDC_REDIRECT_URI, ''),
    oidcScopes: readStr('cfg:oidcScopes', process.env.OIDC_SCOPES, 'openid profile email') || 'openid profile email',
    lexiconUrl: readStr('cfg:lexiconUrl', process.env.LEXICON_URL, ''),
    resetWebhookUrl: readStr('cfg:resetWebhookUrl', process.env.RESET_WEBHOOK_URL, ''),
  };
}

function getPublicConfig() {
  const c = getConfig();
  return {
    allowRegistration: c.allowRegistration,
    enableRbac: c.enableRbac,
    enableHardening: c.enableHardening,
    enablePasswordReset: c.enablePasswordReset,
    allowCustomWords: c.allowCustomWords,
    rateLimitMax: c.rateLimitMax,
    oidcIssuer: c.oidcIssuer,
    oidcClientId: c.oidcClientId,
    hasOidcSecret: Boolean(c.oidcClientSecret),
    oidcProviderName: c.oidcProviderName,
    oidcRedirectUri: c.oidcRedirectUri,
    oidcScopes: c.oidcScopes,
    lexiconUrl: c.lexiconUrl,
    resetWebhookUrl: c.resetWebhookUrl,
  };
}

function saveConfig(patch = {}) {
  const boolKeys = ['allowRegistration', 'enableRbac', 'enableHardening', 'enablePasswordReset', 'allowCustomWords'];
  const strKeys = ['oidcIssuer', 'oidcClientId', 'oidcProviderName', 'oidcRedirectUri', 'oidcScopes', 'lexiconUrl', 'resetWebhookUrl'];

  db.transaction(() => {
    for (const k of boolKeys) {
      if (typeof patch[k] === 'boolean') setMeta(`cfg:${k}`, patch[k] ? 'true' : 'false');
    }
    if (patch.rateLimitMax !== undefined) {
      const n = Math.max(5, Math.min(500, Math.round(Number(patch.rateLimitMax) || 25)));
      setMeta('cfg:rateLimitMax', String(n));
    }
    for (const k of strKeys) {
      if (typeof patch[k] === 'string') setMeta(`cfg:${k}`, patch[k].trim().slice(0, 500));
    }
    if (typeof patch.oidcClientSecret === 'string' && patch.oidcClientSecret.trim()) {
      setMeta('cfg:oidcClientSecret', patch.oidcClientSecret.trim().slice(0, 500));
    } else if (patch.clearOidcSecret === true) {
      setMeta('cfg:oidcClientSecret', '');
    }
  })();
  return getPublicConfig();
}

function securityHeaders(req, res, next) {
  if (!getConfig().enableHardening) return next();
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

function createRateLimiter({ windowMs = RATE_LIMIT_WINDOW_MS } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) {
      if (v.resetAt <= now) hits.delete(k);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const cfg = getConfig();
    if (!cfg.enableHardening) return next();
    const max = cfg.rateLimitMax;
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
    if (!getConfig().enableRbac) return next();
    const role = effectiveRole(req.user);
    if (!allowed.includes(role)) {
      return res.status(403).json({ error: `Requires role: ${allowed.join(' or ')}` });
    }
    next();
  };
}

function requireAdmin(req, res, next) {
  if (effectiveRole(req.user) !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  ADMIN_USERS,
  getConfig,
  getPublicConfig,
  saveConfig,
  securityHeaders,
  createRateLimiter,
  effectiveRole,
  requireRole,
  requireAdmin,
};
