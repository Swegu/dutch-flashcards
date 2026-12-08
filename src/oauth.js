// Optional OpenID Connect (OAuth2 + PKCE) login handler (zero external dependencies).
// Activates ONLY when OIDC_ISSUER and OIDC_CLIENT_ID are configured.
const crypto = require('crypto');

const OIDC_ISSUER = (process.env.OIDC_ISSUER || '').replace(/\/+$/, '');
const OIDC_CLIENT_ID = process.env.OIDC_CLIENT_ID || '';
const OIDC_CLIENT_SECRET = process.env.OIDC_CLIENT_SECRET || '';
const OIDC_REDIRECT_URI = process.env.OIDC_REDIRECT_URI || '';
const OIDC_PROVIDER_NAME = process.env.OIDC_PROVIDER_NAME || 'SSO';
const OIDC_SCOPES = process.env.OIDC_SCOPES || 'openid profile email';

const isOidcEnabled = () => Boolean(OIDC_ISSUER && OIDC_CLIENT_ID);

let discoveryCache = null;
const pendingStates = new Map(); // state -> { verifier, expiresAt }

const b64url = buf => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function discover() {
  if (discoveryCache) return discoveryCache;
  const r = await fetch(`${OIDC_ISSUER}/.well-known/openid-configuration`);
  if (!r.ok) throw new Error(`OIDC discovery failed (HTTP ${r.status})`);
  discoveryCache = await r.json();
  return discoveryCache;
}

function redirectUriFor(req) {
  if (OIDC_REDIRECT_URI) return OIDC_REDIRECT_URI;
  const proto = req.secure ? 'https' : 'http';
  return `${proto}://${req.get('host')}/api/auth/oidc/callback`;
}

function registerOidcRoutes(app, db, loginFn) {
  if (!isOidcEnabled()) return;

  app.get('/api/auth/oidc/start', async (req, res) => {
    try {
      const cfg = await discover();
      const state = b64url(crypto.randomBytes(24));
      const verifier = b64url(crypto.randomBytes(32));
      const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
      const now = Date.now();
      for (const [k, v] of pendingStates) if (v.expiresAt <= now) pendingStates.delete(k);
      pendingStates.set(state, { verifier, expiresAt: now + 10 * 60 * 1000 });

      const authUrl = new URL(cfg.authorization_endpoint);
      authUrl.searchParams.set('client_id', OIDC_CLIENT_ID);
      authUrl.searchParams.set('redirect_uri', redirectUriFor(req));
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', OIDC_SCOPES);
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('code_challenge', challenge);
      authUrl.searchParams.set('code_challenge_method', 'S256');
      res.redirect(authUrl.toString());
    } catch (err) {
      console.error('OIDC start error:', err);
      res.status(502).send('SSO provider unavailable.');
    }
  });

  app.get('/api/auth/oidc/callback', async (req, res) => {
    try {
      const code = String(req.query.code || '');
      const state = String(req.query.state || '');
      const pending = pendingStates.get(state);
      pendingStates.delete(state);
      if (!code || !pending || pending.expiresAt <= Date.now()) {
        return res.status(400).send('Invalid or expired SSO state.');
      }

      const cfg = await discover();
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUriFor(req),
        client_id: OIDC_CLIENT_ID,
        code_verifier: pending.verifier,
      });
      if (OIDC_CLIENT_SECRET) body.set('client_secret', OIDC_CLIENT_SECRET);

      const tokRes = await fetch(cfg.token_endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: body.toString(),
      });
      if (!tokRes.ok) throw new Error(`OIDC token exchange failed (HTTP ${tokRes.status})`);
      const tokens = await tokRes.json();

      let profile = {};
      if (cfg.userinfo_endpoint && tokens.access_token) {
        const uiRes = await fetch(cfg.userinfo_endpoint, {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        if (uiRes.ok) profile = await uiRes.json();
      } else if (tokens.id_token) {
        const payloadPart = tokens.id_token.split('.')[1];
        if (payloadPart) profile = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
      }

      const sub = String(profile.sub || '').trim();
      if (!sub) return res.status(400).send('OIDC provider did not return a subject identifier.');
      const oidcKey = `${OIDC_ISSUER}|${sub}`;

      let user = db.prepare('SELECT * FROM users WHERE oidc_sub = ?').get(oidcKey);
      if (!user) {
        if (process.env.ALLOW_REGISTRATION === 'false') {
          return res.status(403).send('Registration is disabled on this instance.');
        }
        const rawName = String(profile.preferred_username || profile.nickname || profile.email?.split('@')[0] || 'learner')
          .replace(/[^\w.-]/g, '')
          .slice(0, 24) || 'learner';
        let candidate = rawName.length >= 3 ? rawName : `${rawName}_nl`;
        let suffix = 1;
        while (db.prepare('SELECT 1 FROM users WHERE username = ?').get(candidate)) {
          candidate = `${rawName.slice(0, 24)}_${++suffix}`;
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const dummyHash = crypto.randomBytes(64).toString('hex');
        const isFirstUser = !db.prepare('SELECT 1 FROM users LIMIT 1').get();
        const role = isFirstUser ? 'admin' : 'learner';
        const { lastInsertRowid } = db.prepare(
          'INSERT INTO users(username, salt, hash, role, oidc_sub) VALUES(?, ?, ?, ?, ?)'
        ).run(candidate, salt, dummyHash, role, oidcKey);
        user = { id: lastInsertRowid, username: candidate };
      }

      loginFn(req, res, user.id);
      res.redirect('/');
    } catch (err) {
      console.error('OIDC callback error:', err);
      res.status(502).send('SSO authentication failed.');
    }
  });
}

module.exports = {
  isOidcEnabled,
  OIDC_PROVIDER_NAME,
  registerOidcRoutes,
};
