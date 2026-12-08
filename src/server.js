const express = require('express');
const crypto = require('crypto');
const path = require('path');
const db = require('./db');
const fsrs = require('./fsrs');
const { getDeHetRuleHint, VERBS, SENTENCES, CONFUSABLES } = require('./dutch');
const { startImport, importStatus } = require('./import');
const {
  getConfig,
  getPublicConfig,
  saveConfig,
  securityHeaders,
  createRateLimiter,
  effectiveRole,
  requireRole,
  requireAdmin,
} = require('./security');
const { isOidcEnabled, registerOidcRoutes } = require('./oauth');

const BOX_DAYS = [0, 1, 3, 7, 14, 30, 60];
const MASTERED_BOX = 5;
const DAY = 86400000;
const SESSION_MS = 30 * DAY;
const DAILY_GOAL_BONUS = 50;
const ALLOWED_TOPICS = new Set(['all', 'food', 'travel', 'home', 'work', 'health']);
const ALLOWED_TRACKS = new Set(['book', 'levels', 'mix', 'random']);
const ALLOWED_BANDS = new Set(['all', 'A1-A2', 'B1-B2', 'C1-C2']);
const ALLOWED_LEVEL_ORDERS = new Set(['rank', 'shuffle', 'random']);
const CEFR_LEVELS = db.CEFR_LEVELS || ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const ALLOWED_LEVELS = new Set(['auto', 'all', ...CEFR_LEVELS]);
const BOOKS = db.BOOKS || [];
const THEMA_LIST = db.THEMA_LIST || [];
const ALLOWED_THEMAS = new Set(['auto', 'all', ...THEMA_LIST.map(t => t.slug)]);

const app = express();
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// ---------- auth ----------
const authLimiter = createRateLimiter();
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const sidOf = req => /(?:^|;\s*)sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];

function login(req, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(token, userId, Date.now() + SESSION_MS);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: SESSION_MS });
}

function auth(req, res, next) {
  const sid = sidOf(req);
  const user = sid && db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(sid, Date.now());
  if (!user) return res.status(401).json({ error: 'Not logged in' });
  req.user = user;
  next();
}

app.get('/api/auth/config', (req, res) => {
  const cfg = getConfig();
  res.json({
    allowRegistration: cfg.allowRegistration,
    oidcEnabled: isOidcEnabled(),
    oidcProviderName: cfg.oidcProviderName,
    passwordResetEnabled: cfg.enablePasswordReset,
    rbacEnabled: cfg.enableRbac,
    allowCustomWords: cfg.allowCustomWords,
  });
});

registerOidcRoutes(app, db, login);

app.post('/api/register', authLimiter, (req, res) => {
  if (!getConfig().allowRegistration) return res.status(403).json({ error: 'Registration is disabled' });
  const { username, password } = req.body || {};
  if (!/^[\w.-]{3,32}$/.test(username || '')) return res.status(400).json({ error: 'Username: 3-32 letters, digits, . _ -' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  const salt = crypto.randomBytes(16).toString('hex');
  const isFirstUser = !db.prepare('SELECT 1 FROM users LIMIT 1').get();
  const role = isFirstUser ? 'admin' : 'learner';
  try {
    const { lastInsertRowid } = db.prepare('INSERT INTO users(username,salt,hash,role) VALUES(?,?,?,?)')
      .run(username, salt, hashPw(password, salt), role);
    login(req, res, lastInsertRowid);
    res.json({ username, role });
  } catch {
    res.status(409).json({ error: 'Username already taken' });
  }
});

app.post('/api/login', authLimiter, (req, res) => {
  const { username, password } = req.body || {};
  const u = typeof username === 'string' && typeof password === 'string' && db.prepare('SELECT * FROM users WHERE username=?').get(username);
  const ok = u && crypto.timingSafeEqual(Buffer.from(hashPw(password, u.salt), 'hex'), Buffer.from(u.hash, 'hex'));
  if (!ok) return res.status(401).json({ error: 'Wrong username or password' });
  login(req, res, u.id);
  res.json({ username: u.username, role: effectiveRole(u) });
});

app.post('/api/logout', (req, res) => {
  const sid = sidOf(req);
  if (sid) db.prepare('DELETE FROM sessions WHERE token=?').run(sid);
  res.clearCookie('sid').json({});
});

app.get('/api/me', auth, (req, res) => {
  const cfg = getConfig();
  const role = effectiveRole(req.user);
  res.json({
    username: req.user.username,
    role,
    canModerate: !cfg.enableRbac || ['admin', 'moderator'].includes(role),
    allowCustomWords: cfg.allowCustomWords || ['admin', 'moderator'].includes(role),
  });
});

// Optional password reset flow (enabled when enablePasswordReset is true)
app.post('/api/auth/reset-request', authLimiter, async (req, res) => {
  const cfg = getConfig();
  if (!cfg.enablePasswordReset) return res.status(404).json({ error: 'Password reset is not enabled' });
  const username = String(req.body?.username || '').trim();
  const u = username && db.prepare('SELECT id, username FROM users WHERE username=?').get(username);
  if (u) {
    const token = crypto.randomBytes(24).toString('hex');
    const expires = Date.now() + 30 * 60 * 1000;
    db.prepare('DELETE FROM reset_tokens WHERE user_id=? OR expires<=?').run(u.id, Date.now());
    db.prepare('INSERT INTO reset_tokens(token, user_id, expires) VALUES(?,?,?)').run(token, u.id, expires);
    console.log(`[password-reset] User "${u.username}" reset token (valid 30m): ${token}`);
    if (cfg.resetWebhookUrl) {
      fetch(cfg.resetWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u.username, token, expiresAt: new Date(expires).toISOString() }),
      }).catch(() => {});
    }
  }
  res.json({ ok: true, message: 'If that account exists, a reset token has been issued.' });
});

app.post('/api/auth/reset-confirm', authLimiter, (req, res) => {
  if (!getConfig().enablePasswordReset) return res.status(404).json({ error: 'Password reset is not enabled' });
  const token = String(req.body?.token || '').trim();
  const password = req.body?.password;
  if (!token || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Valid token and password (min 8 chars) required' });
  }
  const row = db.prepare('SELECT user_id FROM reset_tokens WHERE token=? AND expires>?').get(token, Date.now());
  if (!row) return res.status(400).json({ error: 'Invalid or expired reset token' });
  const salt = crypto.randomBytes(16).toString('hex');
  db.transaction(() => {
    db.prepare('UPDATE users SET salt=?, hash=? WHERE id=?').run(salt, hashPw(password, salt), row.user_id);
    db.prepare('DELETE FROM reset_tokens WHERE token=?').run(token);
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.user_id);
  })();
  res.json({ ok: true });
});

// ---------- admin panel APIs (always require admin role) ----------
function getAdminOverview() {
  const users = db.prepare(`
    SELECT u.id, u.username, u.role, u.score, u.day_streak AS dayStreak, u.last_study_day AS lastStudyDay,
           (SELECT COUNT(*) FROM progress p WHERE p.user_id = u.id) AS learned
    FROM users u
    ORDER BY u.id ASC
  `).all().map(u => ({
    ...u,
    effectiveRole: effectiveRole(u),
  }));
  return {
    config: getPublicConfig(),
    users,
    importStatus: importStatus(),
    totalWords: db.prepare('SELECT COUNT(*) n FROM words WHERE globally_skipped = 0').get().n,
  };
}

app.get('/api/admin/overview', auth, requireAdmin, (req, res) => {
  res.json(getAdminOverview());
});

app.post('/api/admin/config', auth, requireAdmin, (req, res) => {
  saveConfig(req.body || {});
  res.json(getAdminOverview());
});

app.post('/api/admin/role', auth, requireAdmin, (req, res) => {
  const username = String(req.body?.username || '').trim();
  const role = String(req.body?.role || '').trim();
  if (!username || !['admin', 'moderator', 'learner'].includes(role)) {
    return res.status(400).json({ error: 'Invalid username or role (admin|moderator|learner)' });
  }
  const target = db.prepare('SELECT id, username, role FROM users WHERE username=?').get(username);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (effectiveRole(target) === 'admin' && role !== 'admin') {
    const allUsers = db.prepare('SELECT username, role FROM users').all();
    const adminCount = allUsers.filter(u => effectiveRole(u) === 'admin').length;
    if (adminCount <= 1) return res.status(400).json({ error: 'Cannot demote the last remaining admin' });
  }
  db.prepare('UPDATE users SET role=? WHERE id=?').run(role, target.id);
  res.json({ ok: true, overview: getAdminOverview() });
});

app.post('/api/admin/user-reset', auth, requireAdmin, (req, res) => {
  const userId = Number(req.body?.userId);
  const newPassword = req.body?.newPassword;
  if (!Number.isInteger(userId)) return res.status(400).json({ error: 'Invalid user ID' });
  const target = db.prepare('SELECT id, username FROM users WHERE id=?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (typeof newPassword === 'string' && newPassword.length >= 8) {
    const salt = crypto.randomBytes(16).toString('hex');
    db.transaction(() => {
      db.prepare('UPDATE users SET salt=?, hash=? WHERE id=?').run(salt, hashPw(newPassword, salt), target.id);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(target.id);
    })();
    return res.json({ ok: true, username: target.username, mode: 'direct' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  const expires = Date.now() + 30 * 60 * 1000;
  db.prepare('DELETE FROM reset_tokens WHERE user_id=? OR expires<=?').run(target.id, Date.now());
  db.prepare('INSERT INTO reset_tokens(token, user_id, expires) VALUES(?,?,?)').run(token, target.id, expires);
  res.json({ ok: true, username: target.username, mode: 'token', token });
});

app.delete('/api/admin/users/:id', auth, requireAdmin, (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId)) return res.status(400).json({ error: 'Invalid user ID' });
  if (userId === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
  const info = db.prepare('DELETE FROM users WHERE id=?').run(userId);
  if (!info.changes) return res.status(404).json({ error: 'User not found' });
  res.json({ ok: true, overview: getAdminOverview() });
});

app.post('/api/admin/import', auth, requireAdmin, (req, res) => {
  startImport(true);
  res.json({ ok: true, overview: getAdminOverview() });
});

app.post('/api/admin/transfer-progress', auth, requireAdmin, (req, res) => {
  const fromId = Number(req.body?.fromUserId);
  const toId = Number(req.body?.toUserId);
  const mode = req.body?.mode === 'merge' ? 'merge' : 'replace';
  const clearSource = Boolean(req.body?.clearSource);

  if (!Number.isInteger(fromId) || !Number.isInteger(toId) || fromId === toId) {
    return res.status(400).json({ error: 'Select two different users.' });
  }
  const src = db.prepare('SELECT * FROM users WHERE id=?').get(fromId);
  const dst = db.prepare('SELECT * FROM users WHERE id=?').get(toId);
  if (!src || !dst) return res.status(404).json({ error: 'User not found.' });

  db.transaction(() => {
    if (mode === 'replace') {
      db.prepare('DELETE FROM progress WHERE user_id=?').run(dst.id);
      db.prepare('DELETE FROM daily WHERE user_id=?').run(dst.id);
      db.prepare('DELETE FROM daily_words WHERE user_id=?').run(dst.id);
      db.prepare('DELETE FROM user_skips WHERE user_id=?').run(dst.id);
      db.prepare('DELETE FROM undo_tokens WHERE user_id=?').run(dst.id);

      db.prepare(`
        INSERT INTO progress(user_id, word_id, box, due, correct, wrong, priority, last_rating, stability, difficulty, reps, lapses, last_review)
        SELECT ?, word_id, box, due, correct, wrong, priority, last_rating, stability, difficulty, reps, lapses, last_review
        FROM progress WHERE user_id=?
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT INTO daily(user_id, day, reviews, correct, new_words, goal_met)
        SELECT ?, day, reviews, correct, new_words, goal_met
        FROM daily WHERE user_id=?
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT INTO daily_words(user_id, day, word_id, is_new, last_rating, reviews, updated_at)
        SELECT ?, day, word_id, is_new, last_rating, reviews, updated_at
        FROM daily_words WHERE user_id=?
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT OR IGNORE INTO user_skips(user_id, word_id)
        SELECT ?, word_id FROM user_skips WHERE user_id=?
      `).run(dst.id, src.id);

      db.prepare(`
        UPDATE users SET
          score=?, streak=?, best_streak=?, day_streak=?, best_day_streak=?, last_study_day=?,
          dehet_correct=?, dehet_wrong=?, daily_new_goal=?, daily_review_goal=?, target_level=?,
          study_track=?, active_thema=?, mix_book_pct=?, random_band=?, level_order=?
        WHERE id=?
      `).run(
        src.score, src.streak, src.best_streak, src.day_streak, src.best_day_streak, src.last_study_day,
        src.dehet_correct, src.dehet_wrong, src.daily_new_goal, src.daily_review_goal, src.target_level,
        src.study_track, src.active_thema, src.mix_book_pct, src.random_band, src.level_order,
        dst.id
      );
    } else {
      // Merge mode: combine learned words, daily stats, skips, and keep best scores/streaks
      db.prepare(`
        INSERT INTO progress(user_id, word_id, box, due, correct, wrong, priority, last_rating, stability, difficulty, reps, lapses, last_review)
        SELECT ?, word_id, box, due, correct, wrong, priority, last_rating, stability, difficulty, reps, lapses, last_review
        FROM progress WHERE user_id=?
        ON CONFLICT(user_id, word_id) DO UPDATE SET
          box = MAX(progress.box, excluded.box),
          due = MAX(progress.due, excluded.due),
          correct = progress.correct + excluded.correct,
          wrong = progress.wrong + excluded.wrong,
          stability = MAX(progress.stability, excluded.stability),
          difficulty = (progress.difficulty + excluded.difficulty) / 2.0,
          reps = progress.reps + excluded.reps,
          lapses = progress.lapses + excluded.lapses,
          last_review = MAX(COALESCE(progress.last_review, 0), COALESCE(excluded.last_review, 0))
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT INTO daily(user_id, day, reviews, correct, new_words, goal_met)
        SELECT ?, day, reviews, correct, new_words, goal_met
        FROM daily WHERE user_id=?
        ON CONFLICT(user_id, day) DO UPDATE SET
          reviews = daily.reviews + excluded.reviews,
          correct = daily.correct + excluded.correct,
          new_words = daily.new_words + excluded.new_words,
          goal_met = MAX(daily.goal_met, excluded.goal_met)
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT INTO daily_words(user_id, day, word_id, is_new, last_rating, reviews, updated_at)
        SELECT ?, day, word_id, is_new, last_rating, reviews, updated_at
        FROM daily_words WHERE user_id=?
        ON CONFLICT(user_id, day, word_id) DO UPDATE SET
          is_new = MAX(daily_words.is_new, excluded.is_new),
          reviews = daily_words.reviews + excluded.reviews,
          updated_at = MAX(daily_words.updated_at, excluded.updated_at)
      `).run(dst.id, src.id);

      db.prepare(`
        INSERT OR IGNORE INTO user_skips(user_id, word_id)
        SELECT ?, word_id FROM user_skips WHERE user_id=?
      `).run(dst.id, src.id);

      const latestDay = [dst.last_study_day, src.last_study_day].filter(Boolean).sort().pop() || null;
      db.prepare(`
        UPDATE users SET
          score = score + ?,
          streak = MAX(streak, ?),
          best_streak = MAX(best_streak, ?),
          day_streak = MAX(day_streak, ?),
          best_day_streak = MAX(best_day_streak, ?),
          last_study_day = ?,
          dehet_correct = dehet_correct + ?,
          dehet_wrong = dehet_wrong + ?
        WHERE id=?
      `).run(
        src.score, src.streak, src.best_streak, src.day_streak, src.best_day_streak, latestDay,
        src.dehet_correct, src.dehet_wrong, dst.id
      );
    }

    if (clearSource) {
      db.prepare('DELETE FROM progress WHERE user_id=?').run(src.id);
      db.prepare('DELETE FROM daily WHERE user_id=?').run(src.id);
      db.prepare('DELETE FROM daily_words WHERE user_id=?').run(src.id);
      db.prepare('DELETE FROM user_skips WHERE user_id=?').run(src.id);
      db.prepare('DELETE FROM undo_tokens WHERE user_id=?').run(src.id);
      db.prepare(`
        UPDATE users SET score=0, streak=0, best_streak=0, day_streak=0, best_day_streak=0,
                         last_study_day=NULL, dehet_correct=0, dehet_wrong=0
        WHERE id=?
      `).run(src.id);
    }
  })();

  res.json({
    ok: true,
    overview: getAdminOverview(),
    stats: getStats(req.user.id),
  });
});

// ---------- import status ----------
app.get('/api/status', (req, res) => res.json(importStatus()));
app.post('/api/import/retry', (req, res, next) => {
  if (importStatus().ready) return auth(req, res, next);
  next();
}, (req, res) => { startImport(); res.json({}); });

// ---------- helpers ----------
const todayIso = () => new Date().toISOString().slice(0, 10);
const prevDayIso = dayStr => new Date(new Date(dayStr + 'T00:00:00Z').getTime() - DAY).toISOString().slice(0, 10);

function formatCard(w) {
  const isNew = !!w.isNew;
  const isNoun = !w.pos || w.pos === 'noun';
  const article = (isNoun && w.article) ? w.article : null;
  const prevFsrs = isNew ? null : {
    stability: w.stability ?? 0,
    difficulty: w.difficulty ?? 5.0,
    reps: w.reps ?? 0,
    lapses: w.lapses ?? 0,
    last_review: w.last_review ?? null,
  };
  return {
    id: w.id,
    word: w.word,
    pos: w.pos,
    article,
    dehetRule: article ? getDeHetRuleHint(w.word, article) : null,
    ipa: w.ipa,
    glosses: JSON.parse(w.glosses || '[]'),
    altGlosses: w.alt_glosses ? JSON.parse(w.alt_glosses) : [],
    meaningConflict: !!w.meaning_conflict,
    exampleNl: w.example_nl,
    exampleEn: w.example_en,
    box: w.box ?? 0,
    priority: w.priority ?? 1,
    lastRating: w.last_rating ?? null,
    lapses: w.lapses ?? 0,
    isLeech: (w.lapses ?? 0) >= 4,
    nextIntervals: fsrs.previewIntervals(prevFsrs),
    isNew,
    stage: w.stage || (isNew ? 'new' : 'due'),
    trackSource: w.trackSource || null,
    level: w.level || 'C2',
    rank: w.rank ?? null,
    freq: w.freq ?? null,
    forms: w.forms ? JSON.parse(w.forms) : [],
    lemma: w.lemma || null,
    topics: w.topics ? JSON.parse(w.topics) : [],
    themas: w.themas ? JSON.parse(w.themas) : [],
    sourceUrl: `https://en.wiktionary.org/wiki/${encodeURIComponent(w.word)}#Dutch`,
  };
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function bandToLevels(band) {
  if (band === 'A1-A2') return ['A1', 'A2'];
  if (band === 'B1-B2') return ['B1', 'B2'];
  if (band === 'C1-C2') return ['C1', 'C2'];
  return null;
}

function buildWordFilters({ topic = 'all', thema = 'all', bookOnly = false, excludeBook = false, levels = null, dehet = false } = {}) {
  const clauses = [];
  const params = [];
  if (topic && topic !== 'all') {
    clauses.push('AND w.topics LIKE ?');
    params.push(`%"${topic}"%`);
  }
  if (thema && thema !== 'all' && thema !== 'auto') {
    clauses.push('AND w.themas LIKE ?');
    params.push(`%"${thema}"%`);
  } else if (bookOnly) {
    clauses.push("AND w.themas IS NOT NULL AND w.themas != '[]'");
  }
  if (excludeBook) {
    clauses.push("(w.themas IS NULL OR w.themas = '[]')".replace(/^/, 'AND '));
  }
  if (Array.isArray(levels) && levels.length) {
    clauses.push(`AND w.level IN (${levels.map(() => '?').join(',')})`);
    params.push(...levels);
  }
  if (dehet) {
    clauses.push("AND (w.pos IS NULL OR w.pos = 'noun') AND w.article IS NOT NULL AND w.article != ''");
  }
  return { filterSql: clauses.join(' '), filterParams: params };
}

function shuffleWithinPriority(arr) {
  const high = arr.filter(c => (c.priority ?? 1) === 2);
  const norm = arr.filter(c => (c.priority ?? 1) === 1);
  const low = arr.filter(c => (c.priority ?? 1) === 0);
  shuffleInPlace(high);
  shuffleInPlace(norm);
  shuffleInPlace(low);
  arr.splice(0, arr.length, ...high, ...norm, ...low);
  return arr;
}

function getLevelsBreakdown(uid, topic = 'all', thema = 'all', dehet = false) {
  const { filterSql, filterParams } = buildWordFilters({ topic, thema, dehet });
  const rows = db.prepare(`
    SELECT w.level,
           COUNT(*) AS total,
           COALESCE(SUM(p.word_id IS NOT NULL), 0) AS learned,
           COALESCE(SUM(p.box >= ?), 0) AS mastered,
           COALESCE(SUM(CASE WHEN p.due <= ? THEN 1 ELSE 0 END), 0) AS due
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.globally_skipped = 0
      AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
      ${filterSql}
    GROUP BY w.level
  `).all(MASTERED_BOX, Date.now(), uid, uid, ...filterParams);

  const byLevel = new Map(rows.map(r => [r.level, r]));
  return CEFR_LEVELS.map(lvl => {
    const r = byLevel.get(lvl) || { total: 0, learned: 0, mastered: 0, due: 0 };
    return {
      level: lvl,
      total: r.total,
      learned: r.learned,
      mastered: r.mastered,
      due: r.due,
    };
  });
}

function getThemasBreakdown(uid) {
  const map = new Map(THEMA_LIST.map(t => [t.slug, {
    ...t,
    total: 0,
    nouns: 0,
    learned: 0,
    mastered: 0,
    due: 0,
  }]));

  const now = Date.now();
  const rows = db.prepare(`
    SELECT w.themas, w.pos, w.article, p.word_id AS has_prog, p.box, p.due
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.themas IS NOT NULL
      AND w.globally_skipped = 0
      AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
  `).all(uid, uid);

  for (const r of rows) {
    let slugs;
    try { slugs = JSON.parse(r.themas); } catch { continue; }
    if (!Array.isArray(slugs)) continue;
    const isNounWithArt = r.article && (!r.pos || r.pos === 'noun');
    for (const s of slugs) {
      const t = map.get(s);
      if (!t) continue;
      t.total++;
      if (isNounWithArt) t.nouns++;
      if (r.has_prog !== null) {
        t.learned++;
        if ((r.box || 0) >= MASTERED_BOX) t.mastered++;
        if ((r.due || 0) <= now) t.due++;
      }
    }
  }

  return [...map.values()];
}

function resolveActiveLevel(levelsBreakdown) {
  for (const l of levelsBreakdown) {
    if (l.total > 0 && l.learned / l.total < 0.8) return l.level;
  }
  for (const l of levelsBreakdown) {
    if (l.total > l.learned) return l.level;
  }
  return 'C2';
}

function resolveAutoThema(themasBreakdown) {
  for (const t of themasBreakdown) {
    if (t.total > 0 && t.learned / t.total < 0.8) return t.slug;
  }
  for (const t of themasBreakdown) {
    if (t.total > t.learned) return t.slug;
  }
  return THEMA_LIST[THEMA_LIST.length - 1]?.slug || 'thema1';
}

function interleaveTwo(primary, secondary) {
  const out = [];
  const total = primary.length + secondary.length;
  let pi = 0, si = 0;
  for (let i = 0; i < total; i++) {
    const wantPrimary = pi < primary.length && (
      si >= secondary.length ||
      (pi + 1) / (primary.length + 1) <= (si + 1) / (secondary.length + 1)
    );
    out.push(wantPrimary ? primary[pi++] : secondary[si++]);
  }
  return out;
}

function interleavePattern(dueCards, newCards, consolidateCards) {
  const result = [];
  let di = 0, ni = 0;
  while (di < dueCards.length || ni < newCards.length) {
    if (di < dueCards.length) result.push(dueCards[di++]);
    if (di < dueCards.length) result.push(dueCards[di++]);
    if (ni < newCards.length) result.push(newCards[ni++]);
  }
  for (const c of consolidateCards) result.push(c);
  return result;
}

// ---------- cards & search ----------
app.get('/api/cards', auth, (req, res) => {
  const limit = Math.min(+req.query.limit || 10, 30);
  const exclude = String(req.query.exclude || '').split(',').map(Number).filter(Number.isInteger);
  const track = ALLOWED_TRACKS.has(req.query.track) ? req.query.track : (req.user.study_track || 'mix');
  const topic = ALLOWED_TOPICS.has(req.query.topic) ? req.query.topic : 'all';
  const requestedThema = ALLOWED_THEMAS.has(req.query.thema) ? req.query.thema : (req.user.active_thema || 'auto');
  const dehet = req.query.dehet === '1';
  const requestedLevel = ALLOWED_LEVELS.has(req.query.level) ? req.query.level : (req.user.target_level || 'auto');
  const randomBand = ALLOWED_BANDS.has(req.query.randomBand) ? req.query.randomBand : (req.user.random_band || 'all');
  const rawMixPct = Number(req.query.mixBookPct);
  const mixBookPct = Number.isFinite(rawMixPct)
    ? Math.max(10, Math.min(90, Math.round(rawMixPct)))
    : (req.user.mix_book_pct ?? 70);
  const order = ['random', 'alpha', 'rank', 'shuffle'].includes(req.query.order)
    ? req.query.order
    : (req.user.level_order || 'shuffle');
  const mode = req.query.mode === 'free' ? 'free' : 'daily';
  const extra = req.query.extra === '1';

  const uid = req.user.id;
  const now = Date.now();
  const day = todayIso();

  // Compute daily quota if in daily mode
  let batchLimit = limit;
  let maxNewInBatch = limit;
  let maxConsolidateInBatch = limit;

  if (mode === 'daily' && !extra) {
    const todayRow = db.prepare('SELECT reviews, correct, new_words, goal_met FROM daily WHERE user_id=? AND day=?').get(uid, day)
      || { reviews: 0, correct: 0, new_words: 0, goal_met: 0 };

    const inQueueTotal = exclude.length;
    const inQueueLearned = exclude.length
      ? db.prepare(`SELECT COUNT(*) n FROM progress WHERE user_id=? AND word_id IN (${exclude.map(() => '?').join()})`).get(uid, ...exclude).n
      : 0;
    const inQueueNew = inQueueTotal - inQueueLearned;

    const remNew = Math.max(0, req.user.daily_new_goal - todayRow.new_words - inQueueNew);
    const remReviews = Math.max(0, req.user.daily_review_goal - todayRow.reviews - inQueueTotal);
    const totalNeededToday = Math.max(remNew, remReviews);

    if (totalNeededToday <= 0) return res.json([]);
    batchLimit = Math.min(limit, totalNeededToday);
    maxNewInBatch = Math.min(remNew, batchLimit);
    maxConsolidateInBatch = Math.min(remReviews, batchLimit);
  } else {
    maxNewInBatch = batchLimit;
    maxConsolidateInBatch = batchLimit;
  }

  // Track-specific due/consolidate scope (no conflicting cross-filters!)
  let dueScopeOpts = { dehet };
  if (track === 'book') {
    dueScopeOpts = requestedThema !== 'all' && requestedThema !== 'auto'
      ? { thema: requestedThema, dehet }
      : { bookOnly: true, dehet };
  } else if (track === 'levels') {
    dueScopeOpts = {
      topic,
      levels: CEFR_LEVELS.includes(requestedLevel) ? [requestedLevel] : null,
      dehet,
    };
  } else if (track === 'random') {
    dueScopeOpts = {
      topic,
      levels: bandToLevels(randomBand),
      dehet,
    };
  } else {
    // 'mix': reviews cover both book and general learned words
    dueScopeOpts = { dehet };
  }

  const { filterSql: dueFilterSql, filterParams: dueFilterParams } = buildWordFilters(dueScopeOpts);
  const exSql = exclude.length ? `AND w.id NOT IN (${exclude.map(() => '?').join()})` : '';
  const randomizeDue = order === 'random' || order === 'shuffle' || track === 'random';

  // Step 1: Fetch due cards (strictly ordered High -> Normal -> Low priority)
  const duePoolLimit = randomizeDue ? Math.max(batchLimit * 3, 25) : batchLimit;
  const due = db.prepare(`
    SELECT w.*, p.box, p.priority, p.last_rating, p.stability, p.difficulty, p.reps, p.lapses, p.last_review, 0 AS isNew, 'due' AS stage
    FROM progress p
    JOIN words w ON w.id = p.word_id
    WHERE p.user_id = ?
      AND p.due <= ?
      AND w.globally_skipped = 0
      AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
      ${dueFilterSql}
      ${exSql}
    ORDER BY p.priority DESC, (p.wrong > p.correct) DESC, p.box ASC, p.due ASC
    LIMIT ?
  `).all(uid, now, uid, ...dueFilterParams, ...exclude, duePoolLimit);

  if (randomizeDue && due.length > 1) shuffleWithinPriority(due);
  for (const c of due) {
    c.trackSource = (c.themas && c.themas !== '[]') ? 'book' : (track === 'random' ? 'random' : 'level');
  }

  // Reserve slots for new words (Random free-practice prioritizes fresh discovery)
  const newReserveRatio = (track === 'random' && (mode === 'free' || extra)) ? 0.75 : 0.4;
  const reservedNewSlots = maxNewInBatch > 0
    ? Math.min(maxNewInBatch, due.length > 0 ? Math.max(1, Math.ceil(batchLimit * newReserveRatio)) : batchLimit)
    : 0;
  let pickedDue = due.slice(0, batchLimit - reservedNewSlots);

  // Helpers to fetch fresh words cleanly per source
  const fetchFresh = ({ scopeOpts, neededCount, extraExcludeIds = [], freshOrder = 'shuffle', sourceTag = null }) => {
    if (neededCount <= 0) return [];
    const allEx = [...exclude, ...extraExcludeIds];
    const exClause = allEx.length ? `AND w.id NOT IN (${allEx.map(() => '?').join()})` : '';
    const { filterSql, filterParams } = buildWordFilters(scopeOpts);
    const isTrueRandom = freshOrder === 'random';
    const isWindowShuffle = freshOrder === 'shuffle';
    const poolSize = isWindowShuffle ? Math.max(neededCount * 4, 45) : neededCount;
    const orderSql = freshOrder === 'alpha'
      ? 'ORDER BY w.word ASC, w.id ASC'
      : (isTrueRandom
        ? 'ORDER BY RANDOM()'
        : 'ORDER BY (w.rank IS NULL) ASC, w.rank ASC, w.word ASC, w.id ASC');

    const rows = db.prepare(`
      SELECT w.*, 0 AS box, 1 AS priority, NULL AS last_rating, 1 AS isNew, 'new' AS stage
      FROM words w
      WHERE w.globally_skipped = 0
        AND NOT EXISTS(SELECT 1 FROM progress p WHERE p.user_id = ? AND p.word_id = w.id)
        AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
        ${filterSql}
        ${exClause}
      ${orderSql}
      LIMIT ?
    `).all(uid, uid, ...filterParams, ...allEx, poolSize);

    if (isWindowShuffle && rows.length > 1) shuffleInPlace(rows);
    const sliced = rows.slice(0, neededCount);
    for (const c of sliced) c.trackSource = sourceTag;
    return sliced;
  };

  const fetchBookFresh = (neededCount, extraExcludeIds = []) => {
    if (neededCount <= 0) return [];
    const bookOrder = order === 'alpha' ? 'alpha' : 'random';
    if (requestedThema === 'auto') {
      const themasBreakdown = getThemasBreakdown(uid);
      const autoSlug = resolveAutoThema(themasBreakdown);
      const startIdx = Math.max(0, THEMA_LIST.findIndex(t => t.slug === autoSlug));
      const collected = [];
      for (let i = startIdx; i < THEMA_LIST.length && collected.length < neededCount; i++) {
        const more = fetchFresh({
          scopeOpts: { thema: THEMA_LIST[i].slug, dehet },
          neededCount: neededCount - collected.length,
          extraExcludeIds: [...extraExcludeIds, ...collected.map(c => c.id)],
          freshOrder: bookOrder,
          sourceTag: 'book',
        });
        collected.push(...more);
      }
      return collected;
    }
    return fetchFresh({
      scopeOpts: requestedThema === 'all' ? { bookOnly: true, dehet } : { thema: requestedThema, dehet },
      neededCount,
      extraExcludeIds,
      freshOrder: bookOrder,
      sourceTag: 'book',
    });
  };

  const fetchLevelFresh = (neededCount, extraExcludeIds = [], preferNonBook = false) => {
    if (neededCount <= 0) return [];
    const lvlOrder = ALLOWED_LEVEL_ORDERS.has(order) ? order : 'shuffle';
    const levelsBreakdown = getLevelsBreakdown(uid, topic, 'all', dehet);
    const activeLevel = requestedLevel === 'auto'
      ? resolveActiveLevel(levelsBreakdown)
      : (CEFR_LEVELS.includes(requestedLevel) ? requestedLevel : null);

    const runLevelQuery = (excludeBookFlag, want, curEx) => {
      if (want <= 0) return [];
      if (requestedLevel === 'auto' && activeLevel) {
        const startIdx = Math.max(0, CEFR_LEVELS.indexOf(activeLevel));
        const collected = [];
        for (let i = startIdx; i < CEFR_LEVELS.length && collected.length < want; i++) {
          const more = fetchFresh({
            scopeOpts: { topic, levels: [CEFR_LEVELS[i]], excludeBook: excludeBookFlag, dehet },
            neededCount: want - collected.length,
            extraExcludeIds: [...curEx, ...collected.map(c => c.id)],
            freshOrder: lvlOrder,
            sourceTag: 'level',
          });
          collected.push(...more);
        }
        return collected;
      }
      return fetchFresh({
        scopeOpts: {
          topic,
          levels: CEFR_LEVELS.includes(requestedLevel) ? [requestedLevel] : null,
          excludeBook: excludeBookFlag,
          dehet,
        },
        neededCount: want,
        extraExcludeIds: curEx,
        freshOrder: lvlOrder,
        sourceTag: 'level',
      });
    };

    const first = runLevelQuery(preferNonBook, neededCount, extraExcludeIds);
    if (preferNonBook && first.length < neededCount) {
      const fallback = runLevelQuery(false, neededCount - first.length, [...extraExcludeIds, ...first.map(c => c.id)]);
      first.push(...fallback);
    }
    return first;
  };

  // Step 2: Fetch new words according to the active Study Track
  let pickedFresh = [];
  const desiredNew = Math.min(maxNewInBatch, batchLimit - pickedDue.length);
  if (desiredNew > 0) {
    if (track === 'book') {
      pickedFresh = fetchBookFresh(desiredNew);
    } else if (track === 'levels') {
      pickedFresh = fetchLevelFresh(desiredNew);
    } else if (track === 'random') {
      pickedFresh = fetchFresh({
        scopeOpts: { topic, levels: bandToLevels(randomBand), dehet },
        neededCount: desiredNew,
        freshOrder: 'random',
        sourceTag: 'random',
      });
    } else {
      // 'mix': Smart Mix (Book + Level/Random)
      const bookTarget = desiredNew === 1
        ? (crypto.randomInt(100) < mixBookPct ? 1 : 0)
        : Math.max(1, Math.min(desiredNew - 1, Math.round(desiredNew * (mixBookPct / 100))));
      const levelTarget = desiredNew - bookTarget;

      const bookFresh = fetchBookFresh(bookTarget);
      const levelFresh = fetchLevelFresh(levelTarget, bookFresh.map(c => c.id), true);

      // Top up if either side ran short
      const usedIds = [...bookFresh.map(c => c.id), ...levelFresh.map(c => c.id)];
      if (bookFresh.length + levelFresh.length < desiredNew) {
        const deficit = desiredNew - (bookFresh.length + levelFresh.length);
        if (bookFresh.length < bookTarget) {
          levelFresh.push(...fetchLevelFresh(deficit, usedIds, false));
        } else {
          bookFresh.push(...fetchBookFresh(deficit, usedIds));
        }
      }
      pickedFresh = interleaveTwo(bookFresh, levelFresh);
    }
  }

  // If fewer fresh cards were found than reserved, top up with any remaining due cards
  if (pickedDue.length + pickedFresh.length < batchLimit && due.length > pickedDue.length) {
    const extraDueNeeded = batchLimit - (pickedDue.length + pickedFresh.length);
    pickedDue.push(...due.slice(pickedDue.length, pickedDue.length + extraDueNeeded));
  }

  // Step 3: Consolidation stage
  let pickedConsolidate = [];
  const neededConsolidate = Math.min(maxConsolidateInBatch, batchLimit - (pickedDue.length + pickedFresh.length));
  if (neededConsolidate > 0) {
    const allUsedIds = [...exclude, ...pickedDue.map(c => c.id), ...pickedFresh.map(c => c.id)];
    const usedClause = allUsedIds.length ? `AND w.id NOT IN (${allUsedIds.map(() => '?').join()})` : '';
    const consPoolLimit = randomizeDue ? Math.max(neededConsolidate * 3, 25) : neededConsolidate;

    const cons = db.prepare(`
      SELECT w.*, p.box, p.priority, p.last_rating, p.stability, p.difficulty, p.reps, p.lapses, p.last_review, 0 AS isNew, 'consolidate' AS stage
      FROM progress p
      JOIN words w ON w.id = p.word_id
      WHERE p.user_id = ?
        AND w.globally_skipped = 0
        AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
        ${dueFilterSql}
        ${usedClause}
      ORDER BY p.priority DESC, p.box ASC, (p.wrong > p.correct) DESC, p.due ASC
      LIMIT ?
    `).all(uid, uid, ...dueFilterParams, ...allUsedIds, consPoolLimit);

    if (randomizeDue && cons.length > 1) shuffleWithinPriority(cons);
    pickedConsolidate = cons.slice(0, neededConsolidate);
    for (const c of pickedConsolidate) {
      c.trackSource = (c.themas && c.themas !== '[]') ? 'book' : (track === 'random' ? 'random' : 'level');
    }
  }

  const ordered = interleavePattern(pickedDue, pickedFresh, pickedConsolidate);
  res.json(ordered.map(formatCard));
});

app.get('/api/themas', auth, (req, res) => {
  res.json(getThemasBreakdown(req.user.id));
});

app.get('/api/thema/:slug/words', auth, (req, res) => {
  const slug = String(req.params.slug || '').trim();
  const themaMeta = THEMA_LIST.find(t => t.slug === slug);
  if (!themaMeta) return res.status(404).json({ error: 'Unknown thema' });
  const uid = req.user.id;
  const rows = db.prepare(`
    SELECT w.*, COALESCE(p.box, 0) AS box, COALESCE(p.priority, 1) AS priority, p.last_rating, (p.word_id IS NULL) AS isNew
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.globally_skipped = 0
      AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
      AND w.themas LIKE ?
    ORDER BY w.word ASC
  `).all(uid, uid, `%"${slug}"%`);
  res.json({ thema: themaMeta, words: rows.map(formatCard) });
});

app.get('/api/word/:term', auth, (req, res) => {
  const term = String(req.params.term || '').trim().toLowerCase();
  if (!term) return res.status(400).json({ error: 'Empty query' });
  const uid = req.user.id;
  const row = db.prepare(`
    SELECT w.*, COALESCE(p.box, 0) AS box, COALESCE(p.priority, 1) AS priority, p.last_rating,
           p.stability, p.difficulty, p.reps, p.lapses, p.last_review, (p.word_id IS NULL) AS isNew
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.word = ?
  `).get(uid, term);
  if (!row) return res.status(404).json({ error: 'Word not found' });
  res.json(formatCard(row));
});

app.get('/api/lab', auth, (req, res) => {
  res.json({
    verbs: VERBS,
    sentences: SENTENCES,
    confusables: CONFUSABLES,
  });
});

app.post('/api/lab/score', auth, (req, res) => {
  const pts = Math.max(0, Math.min(50, Math.round(Number(req.body?.points) || 0)));
  if (pts > 0) {
    db.prepare('UPDATE users SET score = score + ? WHERE id = ?').run(pts, req.user.id);
  }
  res.json({ ok: true, stats: getStats(req.user.id) });
});

app.post('/api/words/custom', auth, (req, res) => {
  const cfg = getConfig();
  if (!cfg.allowCustomWords && !['admin', 'moderator'].includes(effectiveRole(req.user))) {
    return res.status(403).json({ error: 'Adding custom words is disabled by the admin.' });
  }
  const rawWord = String(req.body?.word || '').trim().toLowerCase();
  const rawGloss = String(req.body?.gloss || '').trim();
  const rawArt = String(req.body?.article || '').trim().toLowerCase();
  const rawPos = String(req.body?.pos || '').trim().toLowerCase() || (rawArt ? 'noun' : null);
  const rawLvl = CEFR_LEVELS.includes(req.body?.level) ? req.body.level : 'A2';
  const exNl = String(req.body?.exampleNl || '').trim() || null;
  const exEn = String(req.body?.exampleEn || '').trim() || null;

  if (!rawWord || rawWord.length > 60 || !rawGloss || rawGloss.length > 180) {
    return res.status(400).json({ error: 'Please provide both a Dutch word and an English meaning.' });
  }
  const article = (!rawPos || rawPos === 'noun') && ['de', 'het', 'het, de'].includes(rawArt) ? rawArt : null;

  const existing = db.prepare('SELECT id, glosses, article, pos, example_nl, example_en FROM words WHERE word = ?').get(rawWord);
  if (existing) {
    let glosses = [];
    try { glosses = JSON.parse(existing.glosses || '[]'); } catch { glosses = []; }
    if (!glosses.includes(rawGloss)) glosses.unshift(rawGloss);
    db.prepare(`
      UPDATE words
      SET glosses = ?, article = COALESCE(?, article), pos = COALESCE(?, pos),
          example_nl = COALESCE(?, example_nl), example_en = COALESCE(?, example_en),
          globally_skipped = 0
      WHERE id = ?
    `).run(JSON.stringify(glosses), article, rawPos, exNl, exEn, existing.id);
  } else {
    db.prepare(`
      INSERT INTO words(word, pos, article, glosses, level, example_nl, example_en)
      VALUES(?, ?, ?, ?, ?, ?, ?)
    `).run(rawWord, rawPos, article, JSON.stringify([rawGloss]), rawLvl, exNl, exEn);
  }

  const row = db.prepare(`
    SELECT w.*, COALESCE(p.box, 0) AS box, COALESCE(p.priority, 1) AS priority, p.last_rating,
           p.stability, p.difficulty, p.reps, p.lapses, p.last_review, (p.word_id IS NULL) AS isNew
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.word = ?
  `).get(req.user.id, rawWord);
  res.json({ card: formatCard(row), stats: getStats(req.user.id) });
});

app.get('/api/search', auth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json([]);
  const uid = req.user.id;
  const like = `%${q}%`;
  const rows = db.prepare(`
    SELECT w.*, COALESCE(p.box, 0) AS box, COALESCE(p.priority, 1) AS priority, p.last_rating, (p.word_id IS NULL) AS isNew
    FROM words w
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = ?
    WHERE w.globally_skipped = 0
      AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id = ? AND us.word_id = w.id)
      AND (w.word LIKE ? OR w.glosses LIKE ? OR w.forms LIKE ?)
    ORDER BY (w.word = ?) DESC, (w.word LIKE ?) DESC, (w.rank IS NULL) ASC, w.rank ASC
    LIMIT 12
  `).all(uid, uid, like, like, like, q, `${q}%`);
  res.json(rows.map(formatCard));
});

// ---------- daily plan & track settings ----------
app.post('/api/settings', auth, (req, res) => {
  const uid = req.user.id;
  const rawNew = Number(req.body?.dailyNewGoal);
  const rawRev = Number(req.body?.dailyReviewGoal);
  const rawLvl = String(req.body?.targetLevel || '');
  const rawTrack = String(req.body?.studyTrack || '');
  const rawThema = String(req.body?.activeThema || '');
  const rawMixPct = Number(req.body?.mixBookPct);
  const rawBand = String(req.body?.randomBand || '');
  const rawOrder = String(req.body?.levelOrder || '');

  const dailyNewGoal = Number.isFinite(rawNew) ? Math.max(1, Math.min(100, Math.round(rawNew))) : req.user.daily_new_goal;
  const dailyReviewGoal = Number.isFinite(rawRev) ? Math.max(dailyNewGoal, Math.min(500, Math.round(rawRev))) : req.user.daily_review_goal;
  const targetLevel = ALLOWED_LEVELS.has(rawLvl) ? rawLvl : req.user.target_level;
  const studyTrack = ALLOWED_TRACKS.has(rawTrack) ? rawTrack : (req.user.study_track || 'mix');
  const activeThema = ALLOWED_THEMAS.has(rawThema) ? rawThema : (req.user.active_thema || 'auto');
  const mixBookPct = Number.isFinite(rawMixPct) ? Math.max(10, Math.min(90, Math.round(rawMixPct))) : (req.user.mix_book_pct ?? 70);
  const randomBand = ALLOWED_BANDS.has(rawBand) ? rawBand : (req.user.random_band || 'all');
  const levelOrder = ALLOWED_LEVEL_ORDERS.has(rawOrder) ? rawOrder : (req.user.level_order || 'shuffle');

  const day = todayIso();
  db.transaction(() => {
    db.prepare(`
      UPDATE users
      SET daily_new_goal=?, daily_review_goal=?, target_level=?,
          study_track=?, active_thema=?, mix_book_pct=?, random_band=?, level_order=?
      WHERE id=?
    `).run(dailyNewGoal, dailyReviewGoal, targetLevel, studyTrack, activeThema, mixBookPct, randomBand, levelOrder, uid);
    const todayRow = db.prepare('SELECT reviews, new_words FROM daily WHERE user_id=? AND day=?').get(uid, day);
    if (todayRow) {
      const met = (todayRow.new_words >= dailyNewGoal && todayRow.reviews >= dailyReviewGoal) ? 1 : 0;
      db.prepare('UPDATE daily SET goal_met = ? WHERE user_id=? AND day=?').run(met, uid, day);
    }
  })();

  res.json({ stats: getStats(uid) });
});

// ---------- reporting & global skip review ----------
app.post('/api/report', auth, (req, res) => {
  const { wordId, reason } = req.body || {};
  if (!Number.isInteger(wordId)) return res.status(400).json({ error: 'Bad request' });
  if (!db.prepare('SELECT 1 FROM words WHERE id=?').get(wordId)) return res.status(404).json({ error: 'Unknown word' });
  const cleanReason = String(reason || '').trim().slice(0, 200);
  const uid = req.user.id;
  db.transaction(() => {
    db.prepare('INSERT INTO reports(word_id, user_id, reason, created_at, status) VALUES(?,?,?,?,?)')
      .run(wordId, uid, cleanReason, Date.now(), 'open');
    db.prepare('INSERT OR IGNORE INTO user_skips(user_id, word_id) VALUES(?,?)').run(uid, wordId);
  })();
  res.json({ ok: true, stats: getStats(uid) });
});

app.get('/api/reports', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT w.*, COUNT(r.id) AS report_count,
           GROUP_CONCAT(DISTINCT NULLIF(r.reason, '')) AS reasons,
           MAX(r.created_at) AS last_reported
    FROM reports r
    JOIN words w ON w.id = r.word_id
    WHERE r.status = 'open'
    GROUP BY w.id
    ORDER BY report_count DESC, last_reported DESC
    LIMIT 100
  `).all();
  res.json(rows.map(r => ({
    ...formatCard(r),
    reportCount: r.report_count,
    reasons: r.reasons ? r.reasons.split(',') : [],
    globallySkipped: !!r.globally_skipped,
  })));
});

app.post('/api/reports/:wordId/resolve', auth, requireRole('admin', 'moderator'), (req, res) => {
  const wordId = +req.params.wordId;
  const action = req.body?.action; // 'skip_all' | 'dismiss'
  if (!Number.isInteger(wordId) || !['skip_all', 'dismiss'].includes(action)) {
    return res.status(400).json({ error: 'Bad request' });
  }
  db.transaction(() => {
    if (action === 'skip_all') {
      db.prepare('UPDATE words SET globally_skipped = 1 WHERE id = ?').run(wordId);
      db.prepare("UPDATE reports SET status = 'skipped' WHERE word_id = ? AND status = 'open'").run(wordId);
    } else {
      db.prepare('UPDATE words SET globally_skipped = 0 WHERE id = ?').run(wordId);
      db.prepare("UPDATE reports SET status = 'dismissed' WHERE word_id = ? AND status = 'open'").run(wordId);
      db.prepare('DELETE FROM user_skips WHERE user_id = ? AND word_id = ?').run(req.user.id, wordId);
    }
  })();
  res.json({ ok: true, stats: getStats(req.user.id) });
});

// ---------- reviews, undo & stats ----------
function getStats(uid) {
  const u = db.prepare(`
    SELECT score, streak, best_streak, daily_new_goal, daily_review_goal, target_level,
           day_streak, best_day_streak, last_study_day, dehet_correct, dehet_wrong,
           study_track, active_thema, mix_book_pct, random_band, level_order
    FROM users WHERE id=?
  `).get(uid);

  const agg = db.prepare(`
    SELECT COUNT(*) learned, COALESCE(SUM(box>=?),0) mastered, COALESCE(SUM(correct),0) c, COALESCE(SUM(wrong),0) w
    FROM progress p
    JOIN words w ON w.id = p.word_id
    WHERE p.user_id=? AND w.globally_skipped = 0
  `).get(MASTERED_BOX, uid);

  const day = todayIso();
  const yesterday = prevDayIso(day);
  const activeDayStreak = (u.last_study_day === day || u.last_study_day === yesterday) ? u.day_streak : 0;

  const openReports = db.prepare("SELECT COUNT(DISTINCT word_id) n FROM reports WHERE status='open'").get().n;
  const todayRow = db.prepare('SELECT reviews, correct, new_words, goal_met FROM daily WHERE user_id=? AND day=?').get(uid, day)
    || { reviews: 0, correct: 0, new_words: 0, goal_met: 0 };
  const completedWordsToday = db.prepare('SELECT COUNT(*) n FROM daily_words WHERE user_id=? AND day=?').get(uid, day).n;

  const levels = getLevelsBreakdown(uid);
  const themas = getThemasBreakdown(uid);
  const autoLevel = resolveActiveLevel(levels);
  const activeLevel = u.target_level === 'auto' ? autoLevel : u.target_level;
  const autoThema = resolveAutoThema(themas);

  const dehetTotal = (u.dehet_correct || 0) + (u.dehet_wrong || 0);
  const dehetAccuracy = dehetTotal ? Math.round((u.dehet_correct / dehetTotal) * 100) : 0;

  const goalMet = Boolean(
    todayRow.goal_met ||
    (todayRow.new_words >= u.daily_new_goal && todayRow.reviews >= u.daily_review_goal)
  );

  return {
    score: u.score,
    streak: u.streak,
    bestStreak: u.best_streak,
    dayStreak: activeDayStreak,
    bestDayStreak: u.best_day_streak || 0,
    totalWords: db.prepare('SELECT COUNT(*) n FROM words WHERE globally_skipped = 0').get().n,
    openReports,
    learned: agg.learned,
    mastered: agg.mastered,
    accuracy: agg.c + agg.w ? Math.round(agg.c / (agg.c + agg.w) * 100) : 0,
    dehetCorrect: u.dehet_correct || 0,
    dehetWrong: u.dehet_wrong || 0,
    dehetTotal,
    dehetAccuracy,
    dueNow: db.prepare(`
      SELECT COUNT(*) n FROM progress p
      JOIN words w ON w.id = p.word_id
      WHERE p.user_id=? AND p.due<=? AND w.globally_skipped = 0
        AND NOT EXISTS(SELECT 1 FROM user_skips us WHERE us.user_id=? AND us.word_id=w.id)
    `).get(uid, Date.now(), uid).n,
    today: {
      reviews: todayRow.reviews,
      correct: todayRow.correct,
      newWords: todayRow.new_words,
      completedWords: completedWordsToday,
      goalMet,
    },
    studyConfig: {
      studyTrack: u.study_track || 'mix',
      activeThema: u.active_thema || 'auto',
      autoThema,
      mixBookPct: u.mix_book_pct ?? 70,
      randomBand: u.random_band || 'all',
      levelOrder: u.level_order || 'shuffle',
      targetLevel: u.target_level || 'auto',
      activeLevel,
      autoLevel,
    },
    dailyPlan: {
      dailyNewGoal: u.daily_new_goal,
      dailyReviewGoal: u.daily_review_goal,
      targetLevel: u.target_level || 'auto',
      activeLevel,
      autoLevel,
      newToday: todayRow.new_words,
      reviewsToday: todayRow.reviews,
      correctToday: todayRow.correct,
      completedWordsToday,
      goalMet,
      newProgressPct: Math.min(100, Math.round((todayRow.new_words / Math.max(1, u.daily_new_goal)) * 100)),
      reviewProgressPct: Math.min(100, Math.round((todayRow.reviews / Math.max(1, u.daily_review_goal)) * 100)),
    },
    books: BOOKS,
    levels,
    themas,
    leeches: db.prepare(`
      SELECT COUNT(*) n FROM progress p
      JOIN words w ON w.id = p.word_id
      WHERE p.user_id=? AND p.lapses >= 4 AND w.globally_skipped = 0
    `).get(uid).n,
    days: db.prepare(`
      SELECT day, reviews, correct, new_words AS newWords, goal_met AS goalMet
      FROM (SELECT * FROM daily WHERE user_id=? ORDER BY day DESC LIMIT 7)
      ORDER BY day
    `).all(uid),
    heatmap: db.prepare(`
      SELECT day, reviews, new_words AS newWords, goal_met AS goalMet
      FROM (SELECT * FROM daily WHERE user_id=? ORDER BY day DESC LIMIT 182)
      ORDER BY day
    `).all(uid),
  };
}

app.get('/api/stats', auth, (req, res) => res.json(getStats(req.user.id)));

app.get('/api/daily-words', auth, (req, res) => {
  const uid = req.user.id;
  const rawDay = String(req.query.day || '').trim();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(rawDay) ? rawDay : todayIso();
  const rows = db.prepare(`
    SELECT w.*, COALESCE(p.box, 0) AS box, COALESCE(p.priority, 1) AS priority, 0 AS isNew,
           p.stability, p.difficulty, p.reps, p.lapses, p.last_review,
           dw.is_new AS learnedToday, dw.last_rating AS lastRating,
           dw.reviews AS todayReviews, dw.updated_at AS reviewedAt
    FROM daily_words dw
    JOIN words w ON w.id = dw.word_id
    LEFT JOIN progress p ON p.word_id = w.id AND p.user_id = dw.user_id
    WHERE dw.user_id = ? AND dw.day = ?
    ORDER BY dw.updated_at DESC
  `).all(uid, day);

  res.json({
    day,
    words: rows.map(r => ({
      ...formatCard(r),
      learnedToday: !!r.learnedToday,
      lastRating: r.lastRating,
      todayReviews: r.todayReviews,
      reviewedAt: r.reviewedAt,
    })),
  });
});

// FSRS rating: 0 = again, 1 = hard, 2 = good, 3 = easy
app.post('/api/review', auth, (req, res) => {
  const { wordId, rating, dehetGuess } = req.body || {};
  if (!Number.isInteger(wordId) || ![0, 1, 2, 3].includes(rating)) return res.status(400).json({ error: 'Bad request' });
  if (!db.prepare('SELECT 1 FROM words WHERE id=?').get(wordId)) return res.status(404).json({ error: 'Unknown word' });

  const dehetC = dehetGuess === 'correct' ? 1 : 0;
  const dehetW = dehetGuess === 'wrong' ? 1 : 0;

  const uid = req.user.id, now = Date.now(), day = todayIso();
  const prevProgress = db.prepare(`
    SELECT box, due, correct, wrong, priority, last_rating, stability, difficulty, reps, lapses, last_review
    FROM progress WHERE user_id=? AND word_id=?
  `).get(uid, wordId) || null;
  const prevDaily = db.prepare('SELECT reviews, correct, new_words, goal_met FROM daily WHERE user_id=? AND day=?').get(uid, day) || null;
  const prevDailyWord = db.prepare('SELECT is_new, last_rating, reviews, updated_at FROM daily_words WHERE user_id=? AND day=? AND word_id=?').get(uid, day, wordId) || null;
  const prevUser = {
    score: req.user.score,
    streak: req.user.streak,
    bestStreak: req.user.best_streak,
    dayStreak: req.user.day_streak || 0,
    bestDayStreak: req.user.best_day_streak || 0,
    lastStudyDay: req.user.last_study_day || null,
    dehetCorrect: req.user.dehet_correct || 0,
    dehetWrong: req.user.dehet_wrong || 0,
  };

  const isFirstReview = !prevProgress;
  const sched = fsrs.scheduleCard(prevProgress, rating, now);
  const { box, priority, due, stability, difficulty, reps, lapses } = sched;
  const scoreMap = [0, 8, 10, 15];
  const baseGained = rating === 0 ? 0 : scoreMap[rating] + Math.min(req.user.streak, 10) * 2;
  const streak = rating === 0 ? 0 : req.user.streak + 1;
  const ok = rating === 0 ? 0 : 1;

  // Daily study streak calculation
  const yesterday = prevDayIso(day);
  let dayStreak = prevUser.dayStreak;
  if (prevUser.lastStudyDay === day) {
    dayStreak = Math.max(1, dayStreak);
  } else if (prevUser.lastStudyDay === yesterday) {
    dayStreak = dayStreak + 1;
  } else {
    dayStreak = 1;
  }
  const bestDayStreak = Math.max(prevUser.bestDayStreak, dayStreak);

  const nextReviews = (prevDaily?.reviews || 0) + 1;
  const nextNewWords = (prevDaily?.new_words || 0) + (isFirstReview ? 1 : 0);
  const wasGoalMet = Boolean(prevDaily?.goal_met);
  const isGoalMetNow = wasGoalMet || (nextNewWords >= req.user.daily_new_goal && nextReviews >= req.user.daily_review_goal);
  const dailyGoalJustMet = !wasGoalMet && isGoalMetNow;
  const gained = baseGained + (dailyGoalJustMet ? DAILY_GOAL_BONUS : 0);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO progress(user_id,word_id,box,due,correct,wrong,priority,last_rating,stability,difficulty,reps,lapses,last_review)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id,word_id) DO UPDATE SET
        box=?, due=?, correct=correct+?, wrong=wrong+?, priority=?, last_rating=?,
        stability=?, difficulty=?, reps=?, lapses=?, last_review=?
    `).run(
      uid, wordId, box, due, ok, 1 - ok, priority, rating, stability, difficulty, reps, lapses, now,
      box, due, ok, 1 - ok, priority, rating, stability, difficulty, reps, lapses, now
    );

    db.prepare(`
      UPDATE users
      SET score=score+?, streak=?, best_streak=MAX(best_streak,?),
          day_streak=?, best_day_streak=?, last_study_day=?,
          dehet_correct=dehet_correct+?, dehet_wrong=dehet_wrong+?
      WHERE id=?
    `).run(gained, streak, streak, dayStreak, bestDayStreak, day, dehetC, dehetW, uid);

    db.prepare(`
      INSERT INTO daily(user_id, day, reviews, correct, new_words, goal_met)
      VALUES(?, ?, 1, ?, ?, ?)
      ON CONFLICT(user_id, day) DO UPDATE SET
        reviews = reviews + 1,
        correct = correct + ?,
        new_words = new_words + ?,
        goal_met = MAX(goal_met, ?)
    `).run(
      uid, day, ok, isFirstReview ? 1 : 0, isGoalMetNow ? 1 : 0,
      ok, isFirstReview ? 1 : 0, isGoalMetNow ? 1 : 0
    );

    db.prepare(`
      INSERT INTO daily_words(user_id, day, word_id, is_new, last_rating, reviews, updated_at)
      VALUES(?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(user_id, day, word_id) DO UPDATE SET
        last_rating = excluded.last_rating,
        reviews = reviews + 1,
        updated_at = excluded.updated_at
    `).run(uid, day, wordId, isFirstReview ? 1 : 0, rating, now);

    const undoId = crypto.randomBytes(16).toString('hex');
    const undoPayload = JSON.stringify({ wordId, day, ok, isFirstReview, prevProgress, prevDaily, prevDailyWord, prevUser });
    db.prepare(`
      INSERT INTO undo_tokens(user_id, token, payload, created_at)
      VALUES(?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET token=excluded.token, payload=excluded.payload, created_at=excluded.created_at
    `).run(uid, undoId, undoPayload, now);
    res.locals.undoId = undoId;
  })();

  res.json({
    gained,
    dailyGoalJustMet,
    nextInterval: sched.intervalLabel,
    undoToken: { id: res.locals.undoId },
    stats: getStats(uid),
  });
});

app.post('/api/review/undo', auth, (req, res) => {
  const token = String(req.body?.id || '').trim();
  if (!token) return res.status(400).json({ error: 'Invalid undo token' });
  const uid = req.user.id;
  const row = db.prepare('SELECT payload FROM undo_tokens WHERE user_id=? AND token=?').get(uid, token);
  if (!row) return res.status(409).json({ error: 'Nothing to undo or undo expired' });

  let snap;
  try { snap = JSON.parse(row.payload); } catch {
    db.prepare('DELETE FROM undo_tokens WHERE user_id=?').run(uid);
    return res.status(500).json({ error: 'Corrupt undo state' });
  }
  const { wordId, day, prevProgress, prevDaily, prevDailyWord, prevUser } = snap;

  db.transaction(() => {
    db.prepare('DELETE FROM undo_tokens WHERE user_id=? AND token=?').run(uid, token);
    if (prevProgress) {
      db.prepare(`
        UPDATE progress
        SET box=?, due=?, correct=?, wrong=?, priority=?, last_rating=?,
            stability=?, difficulty=?, reps=?, lapses=?, last_review=?
        WHERE user_id=? AND word_id=?
      `).run(
        prevProgress.box, prevProgress.due, prevProgress.correct, prevProgress.wrong,
        prevProgress.priority ?? 1, prevProgress.last_rating ?? null,
        prevProgress.stability ?? 0, prevProgress.difficulty ?? 5.0,
        prevProgress.reps ?? 0, prevProgress.lapses ?? 0, prevProgress.last_review ?? null,
        uid, wordId
      );
    } else {
      db.prepare('DELETE FROM progress WHERE user_id=? AND word_id=?').run(uid, wordId);
    }
    db.prepare(`
      UPDATE users
      SET score=?, streak=?, best_streak=?,
          day_streak=COALESCE(?, day_streak),
          best_day_streak=COALESCE(?, best_day_streak),
          last_study_day=?,
          dehet_correct=COALESCE(?, dehet_correct),
          dehet_wrong=COALESCE(?, dehet_wrong)
      WHERE id=?
    `).run(
      prevUser.score,
      prevUser.streak,
      prevUser.bestStreak,
      prevUser.dayStreak ?? null,
      prevUser.bestDayStreak ?? null,
      prevUser.lastStudyDay ?? null,
      prevUser.dehetCorrect ?? null,
      prevUser.dehetWrong ?? null,
      uid
    );
    if (day) {
      if (prevDaily) {
        db.prepare('UPDATE daily SET reviews=?, correct=?, new_words=?, goal_met=? WHERE user_id=? AND day=?')
          .run(prevDaily.reviews, prevDaily.correct, prevDaily.new_words, prevDaily.goal_met, uid, day);
      } else {
        db.prepare('DELETE FROM daily WHERE user_id=? AND day=?').run(uid, day);
      }
      if (prevDailyWord) {
        db.prepare('UPDATE daily_words SET is_new=?, last_rating=?, reviews=?, updated_at=? WHERE user_id=? AND day=? AND word_id=?')
          .run(prevDailyWord.is_new, prevDailyWord.last_rating, prevDailyWord.reviews, prevDailyWord.updated_at, uid, day, wordId);
      } else {
        db.prepare('DELETE FROM daily_words WHERE user_id=? AND day=? AND word_id=?').run(uid, day, wordId);
      }
    }
  })();
  res.json({ stats: getStats(uid) });
});

app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error(err);
  if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
});

db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
startImport();
if (require.main === module) {
  const server = app.listen(process.env.PORT || 3000, () => console.log('Listening on :' + (process.env.PORT || 3000)));
  const shutdown = () => {
    server.close(() => {
      try { db.close(); } catch { /* ignore */ }
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = app;