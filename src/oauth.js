// Optional OpenID Connect (OAuth2 + PKCE) login handler (zero external dependencies).
// Reads live settings from getConfig() so OIDC can be enabled/updated directly from the Admin Panel.
const crypto = require('crypto');
const { getConfig } = require('./security');

const isOidcEnabled = () => {
  const c = getConfig();
  return Boolean(c.oidcIssuer && c.oidcClientId);
};

let discoveryCache = { issuer: '', doc: null };
const pendingStates = new Map(); // state -> { verifier, expiresAt }

const b64url = buf => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function discover(issuer) {
  if (discoveryCache.issuer === issuer && discoveryCache.doc) return discoveryCache.doc;
  const r = await fetch(`${issuer}/.well-known/openid-configuration`);
  if (!r.ok) throw new Error(`OIDC discovery failed (HTTP ${r.status})`);
  const doc = await r.json();
  discoveryCache = { issuer, doc };
  return doc;
}

function redirectUriFor(req, cfg) {
  if (cfg.oidcRedirectUri) return cfg.oidcRedirectUri;
  const proto = req.secure ? 'https' : 'http';
  return `${proto}://${req.get('host')}/api/auth/oidc/callback`;
}

function registerOidcRoutes(app, db, loginFn) {
  app.get('/api/auth/oidc/start', async (req, res) => {
    const c = getConfig();
    if (!c.oidcIssuer || !c.oidcClientId) return res.status(404).send('SSO is not configured.');
    try {
      const doc = await discover(c.oidcIssuer);
      const state = b64url(crypto.randomBytes(24));
      const verifier = b64url(crypto.randomBytes(32));
      const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
      const now = Date.now();
      for (const [k, v] of pendingStates) if (v.expiresAt <= now) pendingStates.delete(k);
      pendingStates.set(state, { verifier, expiresAt: now + 10 * 60 * 1000 });

      const authUrl = new URL(doc.authorization_endpoint);
      authUrl.searchParams.set('client_id', c.oidcClientId);
      authUrl.searchParams.set('redirect_uri', redirectUriFor(req, c));
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', c.oidcScopes || 'openid profile email');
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
    const c = getConfig();
    if (!c.oidcIssuer || !c.oidcClientId) return res.status(404).send('SSO is not configured.');
    try {
      const code = String(req.query.code || '');
      const state = String(req.query.state || '');
      const pending = pendingStates.get(state);
      pendingStates.delete(state);
      if (!code || !pending || pending.expiresAt <= Date.now()) {
        return res.status(400).send('Invalid or expired SSO state.');
      }

      const doc = await discover(c.oidcIssuer);
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUriFor(req, c),
        client_id: c.oidcClientId,
        code_verifier: pending.verifier,
      });
      if (c.oidcClientSecret) body.set('client_secret', c.oidcClientSecret);

      const tokRes = await fetch(doc.token_endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: body.toString(),
      });
      if (!tokRes.ok) throw new Error(`OIDC token exchange failed (HTTP ${tokRes.status})`);
      const tokens = await tokRes.json();

      let profile = {};
      if (doc.userinfo_endpoint && tokens.access_token) {
        const uiRes = await fetch(doc.userinfo_endpoint, {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        if (uiRes.ok) profile = await uiRes.json();
      } else if (tokens.id_token) {
        const payloadPart = tokens.id_token.split('.')[1];
        if (payloadPart) profile = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
      }

      const sub = String(profile.sub || '').trim();
      if (!sub) return res.status(400).send('OIDC provider did not return a subject identifier.');
      const oidcKey = `${c.oidcIssuer}|${sub}`;

      let user = db.prepare('SELECT * FROM users WHERE oidc_sub = ?').get(oidcKey);
      if (!user) {
        if (!c.allowRegistration) {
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
  registerOidcRoutes,
};
