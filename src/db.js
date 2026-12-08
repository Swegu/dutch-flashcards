const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { BOOKS, THEMA_LIST, seedThemaWords } = require('./themas');

const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(dir, { recursive: true });

const db = new Database(path.join(dir, 'app.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const LEVELS_VERSION = '1';
const THEMAS_VERSION = '3';

function computeWordLevel({ rank, word, topics, exampleNl, rawTopics }) {
  if (rawTopics) {
    for (const rt of rawTopics) {
      const m = /\b(A1|A2|B1|B2|C1|C2)\b/i.exec(String(rt));
      if (m) return m[1].toUpperCase();
    }
  }
  const w = String(word || '');
  const len = w.length;
  const hasTopics = Array.isArray(topics) ? topics.length > 0 : (typeof topics === 'string' && topics.length > 2);
  const hasExample = Boolean(exampleNl);

  if (rank !== null && rank !== undefined && rank > 0) {
    let eff = rank;
    if (len <= 5 && rank <= 3000) eff *= 0.85;
    else if (len >= 17) eff *= 1.6;
    else if (len >= 13) eff *= 1.3;

    if (hasTopics && hasExample) eff *= 0.9;

    if (eff <= 750) return 'A1';
    if (eff <= 2000) return 'A2';
    if (eff <= 4500) return 'B1';
    if (eff <= 9000) return 'B2';
    if (eff <= 18000) return 'C1';
    return 'C2';
  }

  if (hasTopics && hasExample && len <= 9) return 'B2';
  if (hasTopics || (hasExample && len <= 10)) return 'C1';
  return 'C2';
}

db.exec(`
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS words(
  id INTEGER PRIMARY KEY,
  rank INTEGER,
  word TEXT UNIQUE NOT NULL,
  pos TEXT,
  article TEXT,
  glosses TEXT NOT NULL,
  alt_glosses TEXT,
  meaning_conflict INTEGER NOT NULL DEFAULT 0,
  ipa TEXT,
  example_nl TEXT,
  example_en TEXT,
  freq INTEGER,
  forms TEXT,
  lemma TEXT,
  topics TEXT,
  themas TEXT,
  level TEXT NOT NULL DEFAULT 'C2',
  globally_skipped INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS words_rank ON words(rank);

CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL COLLATE NOCASE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  daily_new_goal INTEGER NOT NULL DEFAULT 10,
  daily_review_goal INTEGER NOT NULL DEFAULT 30,
  target_level TEXT NOT NULL DEFAULT 'auto',
  day_streak INTEGER NOT NULL DEFAULT 0,
  best_day_streak INTEGER NOT NULL DEFAULT 0,
  last_study_day TEXT,
  dehet_correct INTEGER NOT NULL DEFAULT 0,
  dehet_wrong INTEGER NOT NULL DEFAULT 0,
  study_track TEXT NOT NULL DEFAULT 'mix',
  active_thema TEXT NOT NULL DEFAULT 'auto',
  mix_book_pct INTEGER NOT NULL DEFAULT 70,
  random_band TEXT NOT NULL DEFAULT 'all',
  level_order TEXT NOT NULL DEFAULT 'shuffle',
  role TEXT NOT NULL DEFAULT 'learner',
  oidc_sub TEXT
);

CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS progress(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  box INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  wrong INTEGER NOT NULL DEFAULT 0,
  priority INTEGER NOT NULL DEFAULT 1,
  last_rating INTEGER,
  stability REAL NOT NULL DEFAULT 0,
  difficulty REAL NOT NULL DEFAULT 5.0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_review INTEGER,
  PRIMARY KEY(user_id, word_id)
);
CREATE INDEX IF NOT EXISTS progress_due ON progress(user_id, due);

CREATE TABLE IF NOT EXISTS daily(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  reviews INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  new_words INTEGER NOT NULL DEFAULT 0,
  goal_met INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id, day)
);

CREATE TABLE IF NOT EXISTS daily_words(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  is_new INTEGER NOT NULL DEFAULT 0,
  last_rating INTEGER NOT NULL DEFAULT 1,
  reviews INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(user_id, day, word_id)
);
CREATE INDEX IF NOT EXISTS daily_words_day ON daily_words(user_id, day, updated_at DESC);

CREATE TABLE IF NOT EXISTS reports(
  id INTEGER PRIMARY KEY,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
);
CREATE INDEX IF NOT EXISTS reports_status ON reports(status, word_id);

CREATE TABLE IF NOT EXISTS user_skips(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id, word_id)
);

CREATE TABLE IF NOT EXISTS undo_tokens(
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reset_tokens(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
`);

// Schema migrations for existing databases
function ensureColumns(table, defs) {
  const existing = new Set(db.prepare(`SELECT name FROM pragma_table_info('${table}')`).all().map(c => c.name));
  for (const [col, def] of defs) {
    if (!existing.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

ensureColumns('words', [
  ['freq', 'INTEGER'],
  ['article', 'TEXT'],
  ['alt_glosses', 'TEXT'],
  ['meaning_conflict', 'INTEGER NOT NULL DEFAULT 0'],
  ['forms', 'TEXT'],
  ['lemma', 'TEXT'],
  ['topics', 'TEXT'],
  ['themas', 'TEXT'],
  ['level', "TEXT NOT NULL DEFAULT 'C2'"],
  ['globally_skipped', 'INTEGER NOT NULL DEFAULT 0'],
]);
db.exec('CREATE INDEX IF NOT EXISTS words_skip ON words(globally_skipped)');
db.exec('CREATE INDEX IF NOT EXISTS words_level ON words(level, rank)');
db.exec('CREATE INDEX IF NOT EXISTS words_themas ON words(themas)');
db.exec('CREATE INDEX IF NOT EXISTS words_article ON words(article)');

ensureColumns('users', [
  ['daily_new_goal', 'INTEGER NOT NULL DEFAULT 10'],
  ['daily_review_goal', 'INTEGER NOT NULL DEFAULT 30'],
  ['target_level', "TEXT NOT NULL DEFAULT 'auto'"],
  ['day_streak', 'INTEGER NOT NULL DEFAULT 0'],
  ['best_day_streak', 'INTEGER NOT NULL DEFAULT 0'],
  ['last_study_day', 'TEXT'],
  ['dehet_correct', 'INTEGER NOT NULL DEFAULT 0'],
  ['dehet_wrong', 'INTEGER NOT NULL DEFAULT 0'],
  ['study_track', "TEXT NOT NULL DEFAULT 'mix'"],
  ['active_thema', "TEXT NOT NULL DEFAULT 'auto'"],
  ['mix_book_pct', 'INTEGER NOT NULL DEFAULT 70'],
  ['random_band', "TEXT NOT NULL DEFAULT 'all'"],
  ['level_order', "TEXT NOT NULL DEFAULT 'shuffle'"],
  ['role', "TEXT NOT NULL DEFAULT 'learner'"],
  ['oidc_sub', 'TEXT'],
]);
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_oidc_sub ON users(oidc_sub) WHERE oidc_sub IS NOT NULL');

ensureColumns('daily', [
  ['new_words', 'INTEGER NOT NULL DEFAULT 0'],
  ['goal_met', 'INTEGER NOT NULL DEFAULT 0'],
]);

ensureColumns('progress', [
  ['priority', 'INTEGER NOT NULL DEFAULT 1'],
  ['last_rating', 'INTEGER'],
  ['stability', 'REAL NOT NULL DEFAULT 0'],
  ['difficulty', 'REAL NOT NULL DEFAULT 5.0'],
  ['reps', 'INTEGER NOT NULL DEFAULT 0'],
  ['lapses', 'INTEGER NOT NULL DEFAULT 0'],
  ['last_review', 'INTEGER'],
]);
db.exec('CREATE INDEX IF NOT EXISTS progress_priority ON progress(user_id, priority DESC, due ASC)');
if (db.prepare("SELECT value FROM meta WHERE key='progress_fsrs_migrated'").get()?.value !== '1') {
  db.exec(`
    UPDATE progress
    SET stability = CASE box
          WHEN 0 THEN 0.4
          WHEN 1 THEN 1.0
          WHEN 2 THEN 3.0
          WHEN 3 THEN 7.0
          WHEN 4 THEN 14.0
          WHEN 5 THEN 30.0
          ELSE 60.0
        END,
        reps = MAX(1, correct + wrong),
        lapses = wrong
    WHERE reps = 0
  `);
  db.prepare("INSERT INTO meta VALUES('progress_fsrs_migrated', '1') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
}
if (db.prepare("SELECT value FROM meta WHERE key='progress_priority_migrated'").get()?.value !== '1') {
  db.exec(`
    UPDATE progress
    SET priority = CASE
      WHEN wrong > correct OR box = 0 THEN 2
      WHEN box >= 3 THEN 0
      ELSE 1
    END
    WHERE last_rating IS NULL
  `);
  db.prepare("INSERT INTO meta VALUES('progress_priority_migrated', '1') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
}

// Allow NULL rank on older schemas where rank had NOT NULL constraint
const rankInfo = db.prepare("SELECT \"notnull\" FROM pragma_table_info('words') WHERE name='rank'").get();
if (rankInfo && rankInfo.notnull === 1) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN TRANSACTION;
    CREATE TABLE words_new(
      id INTEGER PRIMARY KEY, rank INTEGER, word TEXT UNIQUE NOT NULL, pos TEXT, article TEXT,
      glosses TEXT NOT NULL, alt_glosses TEXT, meaning_conflict INTEGER NOT NULL DEFAULT 0,
      ipa TEXT, example_nl TEXT, example_en TEXT, freq INTEGER, forms TEXT, lemma TEXT,
      topics TEXT, themas TEXT, level TEXT NOT NULL DEFAULT 'C2', globally_skipped INTEGER NOT NULL DEFAULT 0
    );
    INSERT INTO words_new(id,rank,word,pos,article,glosses,alt_glosses,meaning_conflict,ipa,example_nl,example_en,freq,forms,lemma,topics,themas,level,globally_skipped)
      SELECT id,rank,word,pos,article,glosses,alt_glosses,meaning_conflict,ipa,example_nl,example_en,freq,forms,lemma,topics,themas,level,globally_skipped FROM words;
    DROP TABLE words;
    ALTER TABLE words_new RENAME TO words;
    CREATE INDEX IF NOT EXISTS words_rank ON words(rank);
    CREATE INDEX IF NOT EXISTS words_skip ON words(globally_skipped);
    CREATE INDEX IF NOT EXISTS words_level ON words(level, rank);
    CREATE INDEX IF NOT EXISTS words_themas ON words(themas);
    CREATE INDEX IF NOT EXISTS words_article ON words(article);
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

// Backfill CEFR levels for existing databases if not yet computed
const curLevelsVer = db.prepare("SELECT value FROM meta WHERE key='levels_version'").get()?.value;
if (curLevelsVer !== LEVELS_VERSION) {
  const rows = db.prepare('SELECT id, rank, word, topics, example_nl FROM words').all();
  if (rows.length > 0) {
    const upd = db.prepare('UPDATE words SET level = ? WHERE id = ?');
    db.transaction(() => {
      for (const r of rows) {
        const lvl = computeWordLevel({
          rank: r.rank,
          word: r.word,
          topics: r.topics,
          exampleNl: r.example_nl,
        });
        upd.run(lvl, r.id);
      }
      db.prepare("INSERT INTO meta VALUES('levels_version', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(LEVELS_VERSION);
    })();
  }
}

// Seed De Opmaat Thema 1-9 word lists if not yet seeded at this version
const curThemasVer = db.prepare("SELECT value FROM meta WHERE key='themas_version'").get()?.value;
if (curThemasVer !== THEMAS_VERSION) {
  db.prepare("UPDATE words SET article = NULL WHERE pos IS NOT NULL AND pos != 'noun' AND article IS NOT NULL").run();
  seedThemaWords(db);
  db.prepare("INSERT INTO meta VALUES('themas_version', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(THEMAS_VERSION);
}

db.CEFR_LEVELS = CEFR_LEVELS;
db.LEVELS_VERSION = LEVELS_VERSION;
db.THEMAS_VERSION = THEMAS_VERSION;
db.BOOKS = BOOKS;
db.THEMA_LIST = THEMA_LIST;
db.seedThemaWords = seedThemaWords;
db.computeWordLevel = computeWordLevel;
module.exports = db;
