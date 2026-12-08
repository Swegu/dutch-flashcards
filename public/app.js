const T = {
  login: 'Log in', register: 'Create account', username: 'Username', password: 'Password (min. 8 characters)',
  logout: 'Log out', show: 'Show answer', again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy', score: 'Score', streak: 'Streak',
  dayStreak: 'Day streak', answerStreak: 'Answer streak',
  best: 'Best streak', learned: 'Words started', mastered: 'Mastered', accuracy: 'Accuracy', today: 'Today', due: 'Due now',
  dehetAccuracy: 'de / het Accuracy',
  last7: 'Last 7 days (click a day to inspect words)', noCards: 'No cards match these filters.', stats: 'Progress Overview', newWord: '🌱 New', loading: 'Loading…',
  importing: 'Preparing the Dutch dictionary…', retry: 'Retry',
  source: 'Source', rank: 'frequency rank', unranked: 'Curriculum / Wiktionary',
  haveAccount: 'Already have an account? Log in', noAccount: 'No account yet? Create one', err: 'Something went wrong',
  formOf: 'Form of', forms: 'Inflected forms', shuffleOn: '🎲 Shuffle: On', shuffleOff: '📋 Order: Rank',
  report: 'Report wrong', reportTitle: 'Report incorrect card', reportHint: 'Why is this card wrong? (optional)',
  reportPlaceholder: 'e.g. wrong translation, typo, broken inflection…', sendReport: 'Report & Skip', cancel: 'Cancel',
  reportedToast: 'Card reported and hidden from your queue.', reviewReports: 'Flagged cards',
  noReports: 'No flagged cards waiting for review.', skipEveryone: 'Skip for everyone', keepWord: 'Dismiss flag',
  skippedGlobalToast: 'Skipped for all users.', dismissedToast: 'Flag dismissed.',
  conflictWarn: 'Sources disagree on meaning — verify on Wiktionary:',
  wiktionaryLabel: 'Wiktionary', freedictLabel: 'FreeDict',
  searchPlaceholder: 'Search Dutch or English word…', undo: 'Undo', undoneToast: 'Last rating undone.',
  dailyPattern: 'Daily Learn Pattern',
  modeDaily: '📅 Daily Plan', modeFree: '♾️ Free Practice',
  practiceFlashcard: '🃏 Cards', practiceType: '⌨️ Type', practiceListen: '🎧 Listen',
  dehetFilter: '🏷️ de/het Nouns',
  stepNew: '🌱 New words', stepReviews: '🔄 Reviews', stepGoal: '🎯 Today',
  goalCompleteBadge: '✓ Goal met',
  planSettings: '⚙️ Plan',
  inspectWordsBtn: '📋 Words',
  inspectCompletedBtn: '📋 Inspect Completed Words',
  dailyWordsTitle: 'Completed Words',
  noDailyWords: 'No words completed on this day yet.',
  filterAll: 'All', filterNew: '🌱 New', filterReviewed: '🔄 Reviewed',
  openCard: 'Practice',
  paceLight: '🐢 Casual (5 / 15)', paceRegular: '🚶 Regular (10 / 30)', paceIntensive: '🚀 Intensive (20 / 60)',
  newPerDay: 'New words / day', reviewsPerDay: 'Total reviews / day', targetLevelLabel: 'Difficulty level',
  savePlan: 'Save daily plan', planSavedToast: 'Daily learning plan updated.',
  dailyGoalToast: '🎉 Daily learn pattern complete! (+50 bonus)',
  dailyDoneTitle: '🎉 Daily Learn Pattern Complete!',
  dailyDoneDesc: 'You finished today’s structured session of new level-matched words and spaced-repetition reviews.',
  continueExtra: '➕ Continue Extra Practice', adjustPlan: '⚙️ Adjust Daily Goal',
  stageDue: '🔄 Due review', stageConsolidate: '🧠 Consolidate', boxLabel: 'Box',
  levelsTitle: 'CEFR Language Levels',
  themasTitle: 'De Opmaat Thema’s (1–9)',
  themaAll: 'All Thema’s',
  studyThema: '▶ Study Thema',
  viewWords: '📖 Word List',
  hideWords: 'Hide List',
  typePromptHint: 'Translate into Dutch',
  typePlaceholder: 'Type Dutch word…',
  checkAnswer: 'Check (Enter)',
  hintBtn: '💡 Hint',
  retryTypeBtn: '↺ Try typing again',
  chooseArticlePrompt: 'Which article?',
  filtersTitle: 'Study Track & Filters',
  doneBtn: 'Done',
  themaAuto: '🎓 Auto Thema',
  tracks: {
    mix: '🔀 Smart Mix',
    book: '📖 Book',
    levels: '🎓 Levels',
    random: '🎲 Random',
  },
  bands: {
    all: 'All levels',
    'A1-A2': 'A1–A2',
    'B1-B2': 'B1–B2',
    'C1-C2': 'C1–C2',
  },
  levelOrders: {
    shuffle: '🔀 Smart Shuffle',
    random: '🎲 True Random',
    rank: '📋 Freq. Rank',
  },
  levels: {
    auto: '🎓 Auto Level',
    all: 'All levels',
    A1: 'A1 · Beginner',
    A2: 'A2 · Elementary',
    B1: 'B1 · Intermediate',
    B2: 'B2 · Upper-Int.',
    C1: 'C1 · Advanced',
    C2: 'C2 · Mastery',
  },
  topics: {
    all: 'All dict. topics',
    food: '🍽️ Food & Drink',
    travel: '🚆 Travel & Transport',
    home: '🏠 Home & Daily',
    work: '💼 Work & Money',
    health: '🩺 Body & Health',
  },
};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let theme = localStorage.theme || 'auto'; // 'auto' | 'light' | 'dark'
let reducedMotion = localStorage.reducedMotion === '1';
let showDehetQuiz = localStorage.showDehetQuiz !== '0';
let showDetails = localStorage.showDetails !== '0';
let showHints = localStorage.showHints !== '0';
let currentUser = '';
let currentRole = 'learner';
let adminOverview = null, adminLoaded = false, adminTokenBanner = '';
let tab = localStorage.tab || 'study';
let studyTrack = ['book', 'levels', 'mix', 'random'].includes(localStorage.studyTrack) ? localStorage.studyTrack : 'mix';
let topic = localStorage.topic || 'all';
let thema = localStorage.thema || 'auto';
let level = localStorage.level || 'auto';
let mixBookPct = Number(localStorage.mixBookPct) || 70;
let randomBand = localStorage.randomBand || 'all';
let levelOrder = ['shuffle', 'random', 'rank'].includes(localStorage.levelOrder) ? localStorage.levelOrder : 'shuffle';
let dehetOnly = localStorage.dehetOnly === '1';
let practiceMode = ['flashcard', 'type', 'listen'].includes(localStorage.practiceMode) ? localStorage.practiceMode : 'flashcard';
let studyMode = localStorage.studyMode === 'free' ? 'free' : 'daily';
let extraPractice = false;
let themaOrder = localStorage.themaOrder === 'alpha' ? 'alpha' : 'random';

let activeModal = null; // null | 'filters' | 'search' | 'add-word'
let stats, queue = [], card = null, flipped = false, gain = 0, mode = 'login', authErr = '';
let queueEpoch = 0, fillPromise = null;
let reporting = false, showingReports = false, reportsList = [];
let dailyWordsDay = '', dailyWordsList = [], dailyWordsFilter = 'all', dailyWordsLoaded = false;
let inspectThemaSlug = '', inspectThemaData = null, themaSearch = '', themaArtFilter = 'all';
let searchQuery = '', searchResults = [], searchTimer = null;
let lastUndo = null, lastReviewedCard = null, toastTimer = null;

// Per-card interactive state
let cardDehetGuess = null; // null | 'correct' | 'wrong'
let cardGuessedArt = null; // null | 'de' | 'het'
let typeArticle = null;    // null | 'de' | 'het'
let typeText = '';
let typeHintStep = 0;
let typeResult = null;

const t = k => T[k];
const view = html => { $('#app').innerHTML = html; };

function applyTheme() {
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
  } else {
    delete document.documentElement.dataset.theme;
  }
  document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full';
  const icons = { auto: '🌓', light: '☀️', dark: '🌙' };
  const topBtn = $('#top-theme-btn');
  if (topBtn) topBtn.textContent = icons[theme] || '🌓';
}

function resetCardInteraction() {
  cardDehetGuess = null;
  cardGuessedArt = null;
  typeArticle = null;
  typeText = '';
  typeHintStep = 0;
  typeResult = null;
}

function showToast(msg, withUndo = false) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${withUndo ? ` <button class="toast-btn" data-act="undo">${t('undo')}</button>` : ''}`;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, withUndo ? 5500 : 3000);
}

async function api(path, body) {
  const r = await fetch('/api/' + path, body === undefined ? {} :
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || t('err')), { status: r.status });
  return j;
}

async function boot() {
  applyTheme();
  updateChrome();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  const s = await api('status');
  if (!s.ready && s.state === 'error') {
    return view(`<div class="panel"><p class="err">${esc(s.message)}</p><button type="button" class="primary" data-act="retry">${t('retry')}</button></div>`);
  }
  if (!s.ready) {
    view(`<div class="panel"><p>${t('importing')}</p><p class="muted">${esc(s.message)}</p></div>`);
    return setTimeout(boot, 3000);
  }
  try {
    authConfig = await api('auth/config');
  } catch { /* default */ }
  try {
    const me = await api('me');
    currentUser = me.username || '';
    currentRole = me.role || 'learner';
    await start();
  } catch (e) { e.status === 401 ? renderAuth() : view(`<p class="err">${esc(e.message)}</p>`); }
}

function updateChrome() {
  const loggedIn = !!stats;
  $('#app-shell')?.classList.toggle('auth-mode', !loggedIn);
  $('#sidebar').hidden = !loggedIn;
  $('#bottom-nav').hidden = !loggedIn;
  $('#logout').hidden = !loggedIn;
  $('#side-logout').hidden = !loggedIn;
  $('#top-search-btn').hidden = !loggedIn;
  const topAdd = $('#top-add-btn');
  if (topAdd) topAdd.hidden = !loggedIn;

  const repBtn = $('#reports-btn');
  const sideRepBtn = $('#side-reports-btn');
  repBtn.hidden = !loggedIn;
  sideRepBtn.hidden = !loggedIn;

  if (!loggedIn) {
    $('#top-daily-pill').hidden = true;
    return;
  }

  const count = stats.openReports || 0;
  $('#reports-count').textContent = count;
  $('#side-reports-count').textContent = count;
  repBtn.classList.toggle('has-reports', count > 0);
  sideRepBtn.classList.toggle('has-reports', count > 0);
  sideRepBtn.classList.toggle('active', showingReports);

  const dp = stats.dailyPlan;
  const pill = $('#top-daily-pill');
  if (dp) {
    pill.hidden = false;
    pill.classList.toggle('done', !!dp.goalMet);
    pill.textContent = dp.goalMet ? `✓ ${dp.reviewsToday}/${dp.dailyReviewGoal}` : `🎯 ${dp.reviewsToday}/${dp.dailyReviewGoal}`;
  }

  document.querySelectorAll('.nav-item[data-tab], .bnav-item[data-tab]').forEach(btn => {
    btn.classList.toggle('active', !showingReports && btn.dataset.tab === tab);
  });
}

function resetQueue() {
  queueEpoch++;
  fillPromise = null;
  queue = [];
  card = null;
}

function syncStudyConfig(sc) {
  if (!sc) return;
  if (sc.studyTrack) studyTrack = localStorage.studyTrack = sc.studyTrack;
  if (sc.activeThema) thema = localStorage.thema = sc.activeThema;
  if (sc.targetLevel) level = localStorage.level = sc.targetLevel;
  if (sc.mixBookPct) mixBookPct = localStorage.mixBookPct = sc.mixBookPct;
  if (sc.randomBand) randomBand = localStorage.randomBand = sc.randomBand;
  if (sc.levelOrder) levelOrder = localStorage.levelOrder = sc.levelOrder;
}

async function persistStudyConfig(patch) {
  try {
    const res = await api('settings', patch);
    stats = res.stats;
    syncStudyConfig(stats.studyConfig);
  } catch { /* ignore */ }
}

async function loadAdminOverview() {
  if (currentRole !== 'admin') return;
  try {
    adminOverview = await api('admin/overview');
    adminLoaded = true;
  } catch {
    adminOverview = null;
  }
}

async function start() {
  stats = await api('stats');
  syncStudyConfig(stats.studyConfig);
  resetQueue();
  showingReports = false; reporting = false; activeModal = null; extraPractice = false;
  dailyWordsLoaded = false;
  adminLoaded = false;
  adminTokenBanner = '';
  resetCardInteraction();
  updateChrome();
  renderModals();
  if (tab === 'progress') await loadDailyWords('');
  if (tab === 'lab' && window.WoordjesLab) await window.WoordjesLab.ensureLoaded(api);
  if (tab === 'settings' && currentRole === 'admin') await loadAdminOverview();
  await next();
}

async function fill() {
  if (studyMode === 'daily' && !extraPractice && stats?.dailyPlan?.goalMet) return;
  if (fillPromise) return fillPromise;
  const epoch = queueEpoch;
  const exclude = [card, ...queue].filter(Boolean).map(c => c.id);
  const order = studyTrack === 'book'
    ? themaOrder
    : (studyTrack === 'random' ? 'random' : levelOrder);
  const qs = new URLSearchParams({
    limit: '10',
    exclude: exclude.join(','),
    track: studyTrack,
    topic,
    thema,
    dehet: dehetOnly ? '1' : '0',
    level,
    mixBookPct: String(mixBookPct),
    randomBand,
    mode: studyMode,
    extra: extraPractice ? '1' : '0',
    order,
  });
  fillPromise = api(`cards?${qs}`)
    .then(cards => {
      if (epoch !== queueEpoch) return;
      const seen = new Set([card, ...queue].filter(Boolean).map(c => c.id));
      for (const c of cards) {
        if (!seen.has(c.id)) {
          seen.add(c.id);
          queue.push(c);
        }
      }
    })
    .finally(() => {
      if (epoch === queueEpoch) fillPromise = null;
    });
  return fillPromise;
}

async function next() {
  if (studyMode === 'daily' && !extraPractice && stats?.dailyPlan?.goalMet) {
    resetQueue();
    flipped = false;
    reporting = false;
    resetCardInteraction();
    render();
    return;
  }
  if (queue.length < 3) await fill().catch(() => {});
  card = queue.shift() || null;
  flipped = false;
  reporting = false;
  resetCardInteraction();
  render();
  if ((practiceMode === 'type' || practiceMode === 'listen') && tab === 'study' && card && !activeModal) {
    setTimeout(() => $('#type-input')?.focus(), 10);
    if (practiceMode === 'listen' && window.WoordjesLab) {
      const spoken = card.article ? `${card.article.split(',')[0].trim()} ${card.word}` : card.word;
      setTimeout(() => window.WoordjesLab.speakDutch(spoken), 120);
    }
  }
  if (queue.length < 3) fill().catch(() => {});
}

async function jumpToWord(wordStr) {
  try {
    const found = await api(`word/${encodeURIComponent(wordStr)}`);
    if (card && card.id !== found.id) queue.unshift(card);
    card = found;
    flipped = false;
    reporting = false;
    showingReports = false;
    activeModal = null;
    resetCardInteraction();
    tab = localStorage.tab = 'study';
    searchQuery = '';
    searchResults = [];
    updateChrome();
    renderModals();
    render();
    if (practiceMode === 'type') setTimeout(() => $('#type-input')?.focus(), 10);
  } catch (e) {
    showToast(e.message);
  }
}

function flip() {
  if (!card || flipped || reporting) return;
  flipped = true;
  render();
}

function guessArticle(chosen) {
  if (!card || !card.article || flipped || reporting) return;
  cardGuessedArt = chosen;
  const expected = card.article === 'het, de' ? ['de', 'het'] : [card.article];
  cardDehetGuess = expected.includes(chosen) ? 'correct' : 'wrong';
  flipped = true;
  render();
}

// ---------- Smart Forgiving Typing Evaluator ----------
function normStr(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAccents(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function buildAcceptableCandidates(rawWord) {
  const out = new Set();
  const w = normStr(rawWord);
  out.add(w);

  const noParens = normStr(w.replace(/\([^)]*\)/g, ''));
  if (noParens) out.add(noParens);

  const joinedParens = normStr(w.replace(/[()]/g, ''));
  if (joinedParens) out.add(joinedParens);

  if (/\(zich\)/i.test(w) && noParens) {
    out.add(`zich ${noParens}`);
    out.add(`${noParens} zich`);
  }

  for (const variant of [...out]) {
    if (variant.includes('/')) {
      for (const part of variant.split('/')) {
        const clean = normStr(part);
        if (clean) out.add(clean);
      }
    }
  }

  if (w.includes('...')) {
    const collapsed = normStr(noParens.replace(/\s*\.\.\.\s*/g, ''));
    const spaced = normStr(noParens.replace(/\s*\.\.\.\s*/g, ' '));
    if (collapsed) out.add(collapsed);
    if (spaced) out.add(spaced);
  }

  for (const v of [...out]) {
    const noPunct = normStr(v.replace(/[!?.,]+$/g, ''));
    if (noPunct) out.add(noPunct);
  }

  return [...out];
}

function evaluateTypedAnswer(c, selArt, rawInput) {
  let typed = normStr(rawInput);
  let chosenArt = selArt;

  const artMatch = /^(de|het)\s+(.+)$/i.exec(typed);
  if (artMatch && c.article && normStr(c.word) !== typed) {
    if (!chosenArt) chosenArt = artMatch[1].toLowerCase();
    typed = normStr(artMatch[2]);
  }

  const candidates = buildAcceptableCandidates(c.word);
  const typedPlain = stripAccents(typed);
  const wordCorrect = candidates.some(cand => cand === typed || stripAccents(cand) === typedPlain);

  let articleStatus = 'none';
  if (c.article) {
    const acceptableArts = c.article === 'het, de' ? ['de', 'het'] : [c.article];
    if (!chosenArt) articleStatus = 'missing';
    else if (acceptableArts.includes(chosenArt)) articleStatus = 'correct';
    else articleStatus = 'wrong';
  }

  let status = 'word_wrong';
  if (wordCorrect && (articleStatus === 'none' || articleStatus === 'correct')) {
    status = 'perfect';
  } else if (wordCorrect) {
    status = 'article_wrong';
  }

  return {
    status,
    wordCorrect,
    articleStatus,
    chosenArt,
    expectedFull: c.article ? `${c.article} ${c.word}` : c.word,
    typedDisplay: (chosenArt ? `${chosenArt} ` : '') + (typed || '—'),
  };
}

function submitTypedAnswer() {
  if (!card || flipped || reporting) return;
  const inp = $('#type-input');
  const raw = inp ? inp.value : typeText;
  typeText = raw;

  const res = evaluateTypedAnswer(card, typeArticle, raw);
  typeResult = res;
  if (res.chosenArt) cardGuessedArt = res.chosenArt;
  if (card.article) {
    cardDehetGuess = res.articleStatus === 'correct' ? 'correct' : 'wrong';
  }
  flipped = true;
  render();
}

function buildHintText(c, step) {
  const clean = normStr(c.word.replace(/\([^)]*\)/g, '')).split('/')[0].trim() || c.word;
  const artHint = c.article ? `${c.article.includes(',') ? 'de/het' : c.article} ` : '';
  const revealChars = Math.min(clean.length - 1, step <= 1 ? 1 : Math.max(2, Math.ceil(clean.length * 0.4)));
  const masked = clean.split('').map((ch, idx) => {
    if (ch === ' ' || ch === '-') return ch;
    return idx < revealChars ? ch : '_';
  }).join(' ');
  return `${step >= 2 ? artHint : ''}${masked} (${clean.replace(/\s+/g, '').length} letters)`;
}

async function rate(r) {
  if (!flipped || !card) return;
  const c = card;
  try {
    const res = await api('review', {
      wordId: c.id,
      rating: r,
      dehetGuess: cardDehetGuess,
    });
    stats = res.stats;
    gain = res.gained;
    lastUndo = res.undoToken;
    lastReviewedCard = c;
    dailyWordsLoaded = false;
    updateChrome();
    if (r === 0) {
      c.isNew = false;
      c.stage = 'due';
      queue = queue.filter(x => x.id !== c.id);
      queue.splice(Math.min(3, queue.length), 0, c);
    }
    if (res.dailyGoalJustMet) {
      showToast(t('dailyGoalToast'), true);
    } else {
      const lbl = t(['again', 'hard', 'good', 'easy'][r] || 'good');
      const iv = res.nextInterval ? ` · next ${res.nextInterval}` : '';
      showToast(`${lbl}${gain ? ` (+${gain})` : ''}${iv}`, true);
    }
  } catch (e) {
    return view(`<p class="err">${esc(e.message)}</p>`);
  }
  await next();
  gain = 0;
}

async function undoLast() {
  if (!lastUndo || !lastReviewedCard) return;
  try {
    const res = await api('review/undo', lastUndo);
    stats = res.stats;
    if (card) queue.unshift(card);
    card = lastReviewedCard;
    flipped = true;
    resetCardInteraction();
    lastUndo = null;
    lastReviewedCard = null;
    dailyWordsLoaded = false;
    tab = localStorage.tab = 'study';
    updateChrome();
    render();
    showToast(t('undoneToast'));
  } catch (e) {
    showToast(e.message);
  }
}

async function saveDailySettings(newGoal, revGoal, targetLvl) {
  try {
    const res = await api('settings', {
      dailyNewGoal: newGoal,
      dailyReviewGoal: revGoal,
      targetLevel: targetLvl,
    });
    stats = res.stats;
    level = localStorage.level = stats.dailyPlan.targetLevel;
    activeModal = null;
    extraPractice = false;
    resetQueue();
    updateChrome();
    renderModals();
    showToast(t('planSavedToast'));
    await next();
  } catch (e) {
    showToast(e.message);
  }
}

async function loadDailyWords(day = '') {
  try {
    const qs = day ? `?day=${encodeURIComponent(day)}` : '';
    const res = await api(`daily-words${qs}`);
    dailyWordsDay = res.day;
    dailyWordsList = res.words || [];
    dailyWordsLoaded = true;
  } catch {
    dailyWordsList = [];
  }
}

async function openThemaWordList(slug) {
  if (inspectThemaSlug === slug) {
    inspectThemaSlug = '';
    inspectThemaData = null;
    render();
    return;
  }
  inspectThemaSlug = slug;
  inspectThemaData = null;
  themaSearch = '';
  themaArtFilter = 'all';
  render();
  try {
    inspectThemaData = await api(`thema/${encodeURIComponent(slug)}/words`);
  } catch {
    inspectThemaData = { words: [] };
  }
  render();
}

async function submitReport(reason) {
  if (!card) return;
  const reportedId = card.id;
  try {
    const res = await api('report', { wordId: reportedId, reason });
    stats = res.stats;
    queue = queue.filter(x => x.id !== reportedId);
    updateChrome();
    showToast(t('reportedToast'));
    await next();
  } catch (e) {
    showToast(e.message);
  }
}

async function openReportsView() {
  showingReports = true;
  tab = localStorage.tab = 'study';
  activeModal = null;
  updateChrome();
  renderModals();
  render();
  try {
    reportsList = await api('reports');
  } catch {
    reportsList = [];
  }
  render();
}

async function resolveReport(wordId, action) {
  try {
    const res = await api(`reports/${wordId}/resolve`, { action });
    stats = res.stats;
    reportsList = reportsList.filter(r => r.id !== wordId);
    updateChrome();
    render();
    showToast(t(action === 'skip_all' ? 'skippedGlobalToast' : 'dismissedToast'));
  } catch (e) {
    showToast(e.message);
  }
}

function articleClass(art) {
  if (!art) return '';
  if (art.includes(',')) return 'art-both';
  return art === 'het' ? 'art-het' : 'art-de';
}

function articlePillHtml(art) {
  if (!art) return '';
  return `<span class="art-pill ${articleClass(art)}">${esc(art)}</span>`;
}

function priorityBadgeHtml(c) {
  if (!c || c.isNew) return '';
  const p = c.priority ?? 1;
  if (p === 2) return '<span class="pill prio-pill prio-high">🔴 High</span>';
  if (p === 0) return '<span class="pill prio-pill prio-low">🟢 Low</span>';
  return '<span class="pill prio-pill prio-norm">🟡 Normal</span>';
}

function filterControlsHtml(isModal = false) {
  const dp = stats.dailyPlan;
  const sc = stats.studyConfig;
  const themaList = stats.themas || [];
  const autoThemaMeta = themaList.find(th => th.slug === sc?.autoThema);
  const autoThemaLabel = autoThemaMeta ? `${t('themaAuto')} (T${autoThemaMeta.num})` : t('themaAuto');

  const trackButtons = ['mix', 'book', 'levels', 'random']
    .map(k => `<button type="button" class="track-btn ${studyTrack === k ? 'active' : ''}" data-act="set-track" data-track="${k}">${t('tracks')[k]}</button>`)
    .join('');

  const themaOpts = `<option value="auto"${thema === 'auto' ? ' selected' : ''}>${esc(autoThemaLabel)}</option>` +
    `<option value="all"${thema === 'all' ? ' selected' : ''}>📚 All Book Words</option>` +
    themaList.map(th => `<option value="${esc(th.slug)}"${thema === th.slug ? ' selected' : ''}>${esc(th.icon)} ${esc(th.title)} (${th.total})</option>`).join('');

  const levelOpts = Object.entries(t('levels'))
    .map(([k, label]) => {
      const text = k === 'auto' && dp?.autoLevel ? `${label} (${dp.autoLevel})` : label;
      return `<option value="${k}"${level === k ? ' selected' : ''}>${esc(text)}</option>`;
    })
    .join('');

  const topicOpts = Object.entries(t('topics'))
    .map(([k, label]) => `<option value="${k}"${topic === k ? ' selected' : ''}>${esc(label)}</option>`)
    .join('');

  let trackControls = '';
  if (studyTrack === 'book') {
    trackControls = `
      <select class="filter-thema" aria-label="Book Thema">${themaOpts}</select>
      <div class="chip-row">
        <button type="button" class="toggle-chip ${dehetOnly ? 'active-dehet' : ''}" data-act="toggle-dehet">${t('dehetFilter')}</button>
        <button type="button" class="toggle-chip active" data-act="toggle-thema-order">${themaOrder === 'alpha' ? '🔤 A–Z' : '🎲 Random'}</button>
      </div>`;
  } else if (studyTrack === 'levels') {
    const orderPills = ['shuffle', 'random', 'rank']
      .map(o => `<button type="button" class="${levelOrder === o ? 'active' : ''}" data-act="set-level-order" data-order="${o}">${t('levelOrders')[o]}</button>`)
      .join('');
    trackControls = `
      <select class="filter-level" aria-label="Difficulty level">${levelOpts}</select>
      <select class="filter-topic" aria-label="Topic">${topicOpts}</select>
      <div class="segmented full compact-seg" role="group" aria-label="Word order">${orderPills}</div>
      <div class="chip-row">
        <button type="button" class="toggle-chip ${dehetOnly ? 'active-dehet' : ''}" data-act="toggle-dehet">${t('dehetFilter')}</button>
      </div>`;
  } else if (studyTrack === 'random') {
    const bandPills = Object.entries(t('bands'))
      .map(([k, lbl]) => `<button type="button" class="${randomBand === k ? 'active' : ''}" data-act="set-random-band" data-band="${k}">${esc(lbl)}</button>`)
      .join('');
    trackControls = `
      <div class="band-grid" role="group" aria-label="Difficulty band">${bandPills}</div>
      <select class="filter-topic" aria-label="Topic">${topicOpts}</select>
      <div class="chip-row">
        <button type="button" class="toggle-chip ${dehetOnly ? 'active-dehet' : ''}" data-act="toggle-dehet">${t('dehetFilter')}</button>
      </div>`;
  } else {
    // Smart Mix (Book + Levels/Random)
    const ratioPills = [[70, '70% Book'], [50, '50 / 50'], [30, '30% Book']]
      .map(([pctVal, lbl]) => `<button type="button" class="${mixBookPct === pctVal ? 'active' : ''}" data-act="set-mix-pct" data-pct="${pctVal}">${lbl}</button>`)
      .join('');
    trackControls = `
      <select class="filter-thema" aria-label="Book Thema">${themaOpts}</select>
      <select class="filter-level" aria-label="Difficulty level">${levelOpts}</select>
      <div class="segmented full compact-seg" role="group" aria-label="Book to level mix ratio">${ratioPills}</div>
      <div class="chip-row">
        <button type="button" class="toggle-chip ${dehetOnly ? 'active-dehet' : ''}" data-act="toggle-dehet">${t('dehetFilter')}</button>
        <button type="button" class="toggle-chip active" data-act="cycle-level-order">${t('levelOrders')[levelOrder] || '🔀 Smart Shuffle'}</button>
      </div>`;
  }

  return `<div class="filter-stack">
    <div class="track-grid" role="group" aria-label="Study track">${trackButtons}</div>
    ${trackControls}
    ${isModal ? `<button type="button" class="primary" data-act="close-modal">${t('doneBtn')}</button>` : ''}
  </div>`;
}

function dailyRailHtml() {
  const dp = stats.dailyPlan;
  if (!dp) return '';
  const activeLvlLabel = dp.targetLevel === 'auto'
    ? `${t('levels').auto} (${dp.autoLevel})`
    : (t('levels')[dp.targetLevel] || dp.targetLevel);
  const todayAcc = dp.reviewsToday ? Math.round((dp.correctToday / dp.reviewsToday) * 100) : 100;
  const completedCount = dp.completedWordsToday ?? dp.newToday ?? 0;

  return `<aside class="study-rail">
    <section class="panel rail-card ${dp.goalMet ? 'goal-met' : ''}">
      <div class="rail-head">
        <h2>${t('dailyPattern')}</h2>
        <span class="pill level-badge level-${esc(dp.activeLevel === 'all' ? 'A1' : dp.activeLevel)}">${esc(activeLvlLabel)}</span>
      </div>
      <div class="kpi-chips">
        <span class="mini-kpi">🔥 ${stats.dayStreak || 0}d</span>
        <span class="mini-kpi">⏰ ${stats.dueNow} due</span>
        <span class="mini-kpi">⭐ ${stats.score}</span>
      </div>
      <div class="pattern-steps">
        <div class="pattern-step ${dp.newToday >= dp.dailyNewGoal ? 'done' : ''}">
          <div class="step-top"><span>${t('stepNew')}</span><b>${dp.newToday}/${dp.dailyNewGoal}</b></div>
          <div class="mini-bar"><i style="width:${dp.newProgressPct}%"></i></div>
        </div>
        <div class="pattern-step ${dp.reviewsToday >= dp.dailyReviewGoal ? 'done' : ''}">
          <div class="step-top"><span>${t('stepReviews')}</span><b>${dp.reviewsToday}/${dp.dailyReviewGoal}</b></div>
          <div class="mini-bar"><i style="width:${dp.reviewProgressPct}%"></i></div>
        </div>
        <div class="pattern-step ${dp.goalMet ? 'done' : ''}">
          <div class="step-top"><span>${t('stepGoal')}</span><b>${dp.goalMet ? t('goalCompleteBadge') : `${todayAcc}%`}</b></div>
          <div class="mini-bar"><i style="width:${dp.goalMet ? 100 : Math.round((dp.newProgressPct + dp.reviewProgressPct) / 2)}%"></i></div>
        </div>
      </div>
      <div class="rail-actions">
        <button type="button" data-act="inspect-today-words">${t('inspectWordsBtn')} (${completedCount})</button>
        <button type="button" data-act="switch-tab" data-tab="settings">${t('planSettings')}</button>
      </div>
    </section>

    <section class="panel rail-card">
      <div class="rail-head">
        <h2>${t('filtersTitle')}</h2>
        <button type="button" class="small-btn ${studyMode === 'daily' ? 'active' : ''}" data-act="toggle-study-mode">
          ${t(studyMode === 'daily' ? 'modeDaily' : 'modeFree')}
        </button>
      </div>
      <div style="margin-bottom:8px;">
        <div class="segmented full compact-seg" role="group" aria-label="Practice mode">
          <button type="button" class="${practiceMode === 'flashcard' ? 'active' : ''}" data-act="set-practice-mode" data-mode="flashcard">${t('practiceFlashcard')}</button>
          <button type="button" class="${practiceMode === 'type' ? 'active' : ''}" data-act="set-practice-mode" data-mode="type">${t('practiceType')}</button>
          <button type="button" class="${practiceMode === 'listen' ? 'active' : ''}" data-act="set-practice-mode" data-mode="listen">${t('practiceListen')}</button>
        </div>
      </div>
      ${filterControlsHtml(false)}
    </section>
  </aside>`;
}

function mobileStudyBarHtml() {
  const dp = stats.dailyPlan;
  const sc = stats.studyConfig;
  const pct = dp ? Math.round((dp.newProgressPct + dp.reviewProgressPct) / 2) : 0;
  const themaSlug = thema === 'auto' ? sc?.autoThema : thema;
  const thInfo = (stats.themas || []).find(x => x.slug === themaSlug);
  const lvlShort = level === 'auto' ? (dp?.autoLevel || 'Auto') : level;

  let trackSummary = t('tracks')[studyTrack] || '🔀 Smart Mix';
  if (studyTrack === 'book') {
    trackSummary = `📖 ${thInfo ? `T${thInfo.num}` : 'All Book'}`;
  } else if (studyTrack === 'levels') {
    trackSummary = `🎓 ${lvlShort}`;
  } else if (studyTrack === 'random') {
    trackSummary = `🎲 ${t('bands')[randomBand] || 'All'}`;
  } else {
    trackSummary = `🔀 ${mixBookPct}% ${thInfo ? `T${thInfo.num}` : 'Book'} + ${lvlShort}`;
  }

  const activeSummary = [trackSummary, dehetOnly ? '🏷️ de/het' : null].filter(Boolean).join(' · ');

  return `<div class="mobile-study-bar">
    <div class="mob-strip">
      <div class="mob-progress-wrap">
        <span class="pill level-badge level-${esc(dp?.activeLevel === 'all' ? 'A1' : (dp?.activeLevel || 'A1'))}">${esc(dp?.activeLevel || 'A1')}</span>
        <div class="mob-bar-col">
          <div class="mob-bar-labels">
            <span>${t('stepNew')} <b>${dp?.newToday || 0}/${dp?.dailyNewGoal || 10}</b></span>
            <span>🔥 <b>${stats.dayStreak || 0}d</b></span>
          </div>
          <div class="mini-bar"><i style="width:${dp?.goalMet ? 100 : pct}%"></i></div>
        </div>
      </div>
      <button type="button" class="small-btn ${studyMode === 'daily' ? 'active' : ''}" data-act="toggle-study-mode">
        ${studyMode === 'daily' ? '📅 Daily' : '♾️ Free'}
      </button>
    </div>
    <div class="mob-filter-row">
      <button type="button" class="mob-filter-btn" data-act="open-filters">🎛️ ${esc(activeSummary)}</button>
      <div class="segmented" role="group" aria-label="Practice mode">
        <button type="button" class="${practiceMode === 'flashcard' ? 'active' : ''}" data-act="set-practice-mode" data-mode="flashcard" title="Flashcards">🃏</button>
        <button type="button" class="${practiceMode === 'type' ? 'active' : ''}" data-act="set-practice-mode" data-mode="type" title="Type Word">⌨️</button>
        <button type="button" class="${practiceMode === 'listen' ? 'active' : ''}" data-act="set-practice-mode" data-mode="listen" title="Listen & Type">🎧</button>
      </div>
    </div>
  </div>`;
}

function dailyDoneHtml() {
  const dp = stats.dailyPlan;
  const todayAcc = dp.reviewsToday ? Math.round((dp.correctToday / dp.reviewsToday) * 100) : 100;
  const completedCount = dp.completedWordsToday ?? dp.newToday ?? 0;
  return `<section class="panel daily-done">
    <h2>${t('dailyDoneTitle')}</h2>
    <p class="muted">${t('dailyDoneDesc')}</p>
    <div class="done-metrics">
      <div><b>${dp.newToday}/${dp.dailyNewGoal}</b><span>${t('stepNew')}</span></div>
      <div><b>${dp.reviewsToday}/${dp.dailyReviewGoal}</b><span>${t('stepReviews')}</span></div>
      <div><b>${todayAcc}%</b><span>${t('accuracy')}</span></div>
      <div><b>🔥 ${stats.dayStreak}</b><span>${t('dayStreak')}</span></div>
    </div>
    <div class="row-actions center-actions">
      <button type="button" class="primary" data-act="extra-practice">${t('continueExtra')}</button>
      <button type="button" data-act="inspect-today-words">${t('inspectCompletedBtn')} (${completedCount})</button>
      <button type="button" data-act="switch-tab" data-tab="settings">${t('adjustPlan')}</button>
    </div>
  </section>`;
}

function cardBadgesHtml(c) {
  const themaMap = new Map((stats.themas || []).map(th => [th.slug, th]));
  const themaBadges = (c.themas || []).slice(0, 2).map(slug => {
    const meta = themaMap.get(slug);
    return `<span class="pill thema-pill">${esc(meta ? `${meta.icon} Thema ${meta.num}` : slug)}</span>`;
  }).join('');
  const topicBadges = (c.topics || [])
    .map(tp => `<span class="pill topic-pill">${esc(t('topics')[tp] || tp)}</span>`)
    .join('');
  const stageBadge = c.isNew || c.stage === 'new'
    ? `<span class="tag">${t('newWord')}</span>`
    : (c.stage === 'consolidate'
      ? `<span class="pill stage-pill">${t('stageConsolidate')} · ${t('boxLabel')} ${c.box}</span>`
      : `<span class="pill stage-pill">${t('stageDue')} · ${t('boxLabel')} ${c.box}</span>`);
  let sourceBadge = '';
  if (studyTrack === 'mix' && c.trackSource) {
    sourceBadge = c.trackSource === 'book'
      ? '<span class="pill source-pill source-book">📖 Book</span>'
      : '<span class="pill source-pill source-level">🎓 General</span>';
  } else if (studyTrack === 'random') {
    sourceBadge = '<span class="pill source-pill source-random">🎲 Random</span>';
  }
  const leechBadge = c.isLeech ? '<span class="pill leech-pill">🩸 Hard word</span>' : '';
  const levelBadge = `<span class="pill level-badge level-${esc(c.level || 'C2')}">${esc(c.level || 'C2')}</span>`;
  return `${levelBadge}${stageBadge}${sourceBadge}${leechBadge}${priorityBadgeHtml(c)}${themaBadges}${topicBadges}`;
}

function cardBackDetailsHtml(c) {
  const rankLabel = c.rank ? `${t('rank')} #${c.rank}` : t('unranked');
  const ruleHtml = c.dehetRule ? `<div class="rule-callout">💡 ${esc(c.dehetRule)}</div>` : '';
  const conflictHtml = c.meaningConflict && c.altGlosses?.length ? `
    <div class="warn-box">
      <strong>⚠️ ${t('conflictWarn')}</strong>
      <div><b>${t('wiktionaryLabel')}:</b> ${c.glosses.map(esc).join('; ')}</div>
      <div><b>${t('freedictLabel')}:</b> ${c.altGlosses.map(esc).join('; ')}</div>
    </div>` : '';

  const formsHtml = showDetails && c.forms?.length ? `
    <div class="forms-box">
      <span class="muted">${t('forms')}:</span>
      ${c.forms.map(f => `<span class="pill form-pill" title="${esc(f.gloss)}">${esc(f.word)}</span>`).join('')}
    </div>` : '';

  return `
    ${ruleHtml}
    ${conflictHtml}
    ${formsHtml}
    ${c.exampleNl ? `<div class="ex"><i>${esc(c.exampleNl)}</i> <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(c.exampleNl)}" title="Listen to example">🔊</button><br>${esc(c.exampleEn || '')}</div>` : ''}
    <div class="src">
      ${t('source')}: <a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener">Wiktionary ↗</a>
      · ${rankLabel}
    </div>`;
}

function ratingButtonsHtml(suggestedRating = null) {
  const ivs = card?.nextIntervals || ['10m', '1d', '3d', '7d'];
  return `<div class="rate rate-4">${[['again', 0], ['hard', 1], ['good', 2], ['easy', 3]]
    .map(([k, r]) => `<button type="button" class="${suggestedRating === r ? 'suggested-rate' : ''}" data-act="rate" data-r="${r}">
      <span class="rate-lbl">${t(k)}${showHints ? ` <small>${r + 1}</small>` : ''}</span>
      <span class="rate-iv">${esc(ivs[r] || '')}</span>
    </button>`).join('')}</div>`;
}

function cardHtml() {
  const c = card;
  const spokenWord = c.article ? `${c.article.split(',')[0].trim()} ${c.word}` : c.word;
  const reportModal = reporting ? `
    <div class="report-box" data-stop="1">
      <h3>${t('reportTitle')}: <b>${esc(c.word)}</b></h3>
      <p class="muted">${t('reportHint')}</p>
      <input id="report-reason" placeholder="${t('reportPlaceholder')}" maxlength="200">
      <div class="row-actions">
        <button type="button" class="danger" data-act="send-report">${t('sendReport')}</button>
        <button type="button" data-act="cancel-report">${t('cancel')}</button>
      </div>
    </div>` : '';

  if (practiceMode === 'type' || practiceMode === 'listen') {
    const isListen = practiceMode === 'listen';
    let typeContent = '';
    let suggested = null;

    if (reporting) {
      typeContent = reportModal;
    } else if (!flipped) {
      const hintLine = typeHintStep > 0
        ? `<div class="hint-box">💡 ${esc(buildHintText(c, typeHintStep))}</div>`
        : '';

      const artControls = c.article ? `
        <div class="art-picker" role="group" aria-label="Choose article">
          <button type="button" class="art-btn art-de ${typeArticle === 'de' ? 'selected' : ''}" data-act="pick-type-art" data-art="de">de</button>
          <button type="button" class="art-btn art-het ${typeArticle === 'het' ? 'selected' : ''}" data-act="pick-type-art" data-art="het">het</button>
        </div>` : '';

      const promptHeader = isListen ? `
        <div class="type-prompt-label muted">🎧 Listen &amp; type the Dutch word ${c.article ? '· <strong class="dehet-callout">include de / het</strong>' : ''}</div>
        <div class="row-actions center-actions" style="margin:6px 0;">
          <button type="button" class="primary" data-act="speak" data-text="${esc(spokenWord)}">🔊 Play Audio${showHints ? ' <small>A</small>' : ''}</button>
          <button type="button" data-act="speak-slow" data-text="${esc(spokenWord)}">🐢 Slow</button>
        </div>` : `
        <div class="type-prompt-label muted">${t('typePromptHint')} ${c.article ? '· <strong class="dehet-callout">include de / het</strong>' : ''}</div>
        <div class="tr prompt-gloss">${c.glosses.map(esc).join('; ')}</div>
        <div class="meta">${esc(c.pos || '')}</div>`;

      typeContent = `<div class="card-center">
        ${promptHeader}
        ${hintLine}
        <form id="type-form" class="type-form" data-stop="1">
          <div class="type-input-row">
            ${artControls}
            <input id="type-input" type="text" value="${esc(typeText)}" placeholder="${t('typePlaceholder')}" autocomplete="off" autocapitalize="none" spellcheck="false">
          </div>
          <div class="row-actions center-actions">
            <button type="submit" class="primary">${t('checkAnswer')}</button>
            <button type="button" data-act="type-hint">${t('hintBtn')}</button>
            <button type="button" data-act="flip">${t('show')}</button>
          </div>
        </form>
      </div>`;
    } else {
      let bannerHtml = '';
      if (typeResult) {
        if (typeResult.status === 'perfect') {
          suggested = 2;
          bannerHtml = `<div class="type-feedback ok">✓ Perfect! <b>${esc(typeResult.expectedFull)}</b></div>`;
        } else if (typeResult.status === 'article_wrong') {
          suggested = 1;
          const artDisp = c.article.toUpperCase();
          bannerHtml = `<div class="type-feedback warn">⚠️ Spelling is right, but the article is <b>${esc(artDisp)}</b> ${esc(c.word)} ${typeResult.chosenArt ? `(you chose <i>${esc(typeResult.chosenArt)}</i>)` : '(no article chosen)'}</div>`;
        } else {
          suggested = 0;
          bannerHtml = `<div class="type-feedback bad">✗ You typed: <code>${esc(typeResult.typedDisplay)}</code> → Answer: <b>${esc(typeResult.expectedFull)}</b></div>`;
        }
      }

      typeContent = `<div class="card-center reveal-anim">
        ${bannerHtml}
        <div class="word">
          ${c.article ? `${articlePillHtml(c.article)} ` : ''}${esc(c.word)}
          <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(spokenWord)}" title="Listen (A)">🔊</button>
        </div>
        ${showDetails ? `<div class="meta">${esc(c.pos || '')} ${esc(c.ipa || '')}</div>` : (c.pos ? `<div class="meta">${esc(c.pos)}</div>` : '')}
        <div class="tr">${c.glosses.map(esc).join('; ')}</div>
        ${cardBackDetailsHtml(c)}
        ${typeResult && typeResult.status !== 'perfect' ? `<div><button type="button" class="small-btn" data-act="retry-type">${t('retryTypeBtn')}</button></div>` : ''}
      </div>`;
    }

    return `
      <div class="card card-type">
        <div class="card-top">
          <div class="badges">${cardBadgesHtml(c)}</div>
          <div class="card-actions">
            ${gain ? `<span class="gain">+${gain}</span>` : ''}
            <button type="button" class="icon report-btn" data-act="open-report" title="${t('report')}">🚩</button>
          </div>
        </div>
        ${c.lemma ? `<div class="lemma-link">${t('formOf')} <a data-act="jump" data-word="${esc(c.lemma)}">${esc(c.lemma)}</a></div>` : ''}
        ${typeContent}
      </div>
      ${flipped && !reporting ? ratingButtonsHtml(suggested) : ''}`;
  }

  // Flashcard mode
  let frontQuiz = '';
  if (!flipped && !reporting) {
    frontQuiz = c.article && showDehetQuiz ? `
      <div class="dehet-quiz" data-stop="1">
        <div class="muted small">${t('chooseArticlePrompt')}</div>
        <div class="dehet-quiz-btns">
          <button type="button" class="art-btn art-de" data-act="guess-art" data-art="de">de${showHints ? ' <small>D</small>' : ''}</button>
          <button type="button" class="art-btn art-het" data-act="guess-art" data-art="het">het${showHints ? ' <small>H</small>' : ''}</button>
        </div>
        <button type="button" class="primary show-btn" data-act="flip">${t('show')}${showHints ? ' <small>Space</small>' : ''}</button>
      </div>` : `<div><button type="button" class="primary show-btn" data-act="flip">${t('show')}${showHints ? ' <small>Space</small>' : ''}</button>${showHints ? '<div class="desktop-flip-hint">Click anywhere on card to flip · Press A for audio</div>' : ''}</div>`;
  }

  let guessFeedback = '';
  if (flipped && cardDehetGuess && c.article) {
    guessFeedback = cardDehetGuess === 'correct'
      ? `<div class="type-feedback ok">✓ Correct article: <b>${esc(cardGuessedArt)} ${esc(c.word)}</b></div>`
      : `<div class="type-feedback bad">✗ Article is <b>${esc(c.article.toUpperCase())}</b> ${esc(c.word)} (you picked <i>${esc(cardGuessedArt)}</i>)</div>`;
  }

  const back = flipped ? `<div class="reveal-anim">
    ${guessFeedback}
    <div class="tr">${c.glosses.map(esc).join('; ')}</div>
    ${cardBackDetailsHtml(c)}
  </div>` : '';

  const suggestedFlash = cardDehetGuess === 'wrong' ? 0 : (cardDehetGuess === 'correct' ? 2 : null);

  return `
    <div class="card" data-act="flip">
      <div class="card-top">
        <div class="badges">${cardBadgesHtml(c)}</div>
        <div class="card-actions">
          ${gain ? `<span class="gain">+${gain}</span>` : ''}
          <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(flipped ? spokenWord : c.word)}" title="Listen (A)">🔊</button>
          <button type="button" class="icon report-btn" data-act="open-report" title="${t('report')}">🚩</button>
        </div>
      </div>

      <div class="card-center">
        ${c.lemma ? `<div class="lemma-link">${t('formOf')} <a data-act="jump" data-word="${esc(c.lemma)}">${esc(c.lemma)}</a></div>` : ''}
        <div class="word">${flipped && c.article ? `${articlePillHtml(c.article)} ` : ''}${esc(c.word)}</div>
        <div class="meta">${esc(c.pos || '')} ${showDetails ? esc(c.ipa || '') : ''}</div>
        ${reporting ? reportModal : (flipped ? back : frontQuiz)}
      </div>
    </div>
    ${flipped && !reporting ? ratingButtonsHtml(suggestedFlash) : ''}`;
}

function reportsPanelHtml() {
  return `<section class="panel">
    <div class="panel-head">
      <h2>🚩 ${t('reviewReports')}</h2>
      <button type="button" data-act="close-reports">✕</button>
    </div>
    ${!reportsList.length ? `<p class="muted">${t('noReports')}</p>` : reportsList.map(r => `
      <div class="report-item">
        <div>
          <span class="pill level-badge level-${esc(r.level || 'C2')}">${esc(r.level || 'C2')}</span>
          ${r.article ? articlePillHtml(r.article) : ''}
          <strong>${esc(r.word)}</strong> <span class="muted">(${esc(r.pos || '')}) · ×${r.reportCount}</span>
          <div>${r.glosses.map(esc).join('; ')}</div>
          ${r.reasons.length ? `<div class="muted small">“${r.reasons.map(esc).join('”, “')}”</div>` : ''}
        </div>
        <div class="row-actions">
          <button type="button" class="danger" data-act="resolve-report" data-id="${r.id}" data-resolution="skip_all">${t('skipEveryone')}</button>
          <button type="button" data-act="resolve-report" data-id="${r.id}" data-resolution="dismiss">${t('keepWord')}</button>
        </div>
      </div>
    `).join('')}
  </section>`;
}

function curriculumTabHtml() {
  const s = stats, pct = (n, tot) => Math.round(n / (tot || 1) * 100);

  const themasGrid = (s.themas || []).map(th => {
    const mastPct = pct(th.mastered, th.total);
    const learnPct = pct(Math.max(0, th.learned - th.mastered), th.total);
    const isCurrent = thema === th.slug;
    const isInspecting = inspectThemaSlug === th.slug;
    return `<div class="thema-card ${isCurrent ? 'selected' : ''}">
      <div class="thema-card-head">
        <div>
          <div class="thema-title-row">
            <span class="thema-icon">${esc(th.icon)}</span>
            <strong>${esc(th.title)}</strong>
          </div>
          <div class="muted small">${esc(th.subtitle)}</div>
        </div>
        <span class="pill level-badge level-${esc(th.level)}">${esc(th.level)}</span>
      </div>
      <div class="small muted"><b>${th.learned}</b>/${th.total} words · <b>${th.nouns}</b> de/het nouns${th.due ? ` · <span class="due-dot">${th.due} due</span>` : ''}</div>
      <div class="bar small-bar"><i style="width:${mastPct}%"></i><i class="l" style="width:${learnPct}%"></i></div>
      <div class="row-actions">
        <button type="button" class="small-btn primary" data-act="study-thema" data-slug="${esc(th.slug)}">${t('studyThema')}</button>
        <button type="button" class="small-btn ${isInspecting ? 'active' : ''}" data-act="open-thema-words" data-slug="${esc(th.slug)}">${t(isInspecting ? 'hideWords' : 'viewWords')}</button>
      </div>
    </div>`;
  }).join('');

  let inspectorHtml = '';
  if (inspectThemaSlug) {
    const words = inspectThemaData?.words || [];
    const q = themaSearch.trim().toLowerCase();
    const filtered = words.filter(w => {
      if (themaArtFilter === 'de' && !(w.article && w.article.includes('de'))) return false;
      if (themaArtFilter === 'het' && !(w.article && w.article.includes('het'))) return false;
      if (themaArtFilter === 'nouns' && !w.article) return false;
      if (q && !w.word.toLowerCase().includes(q) && !w.glosses.join(' ').toLowerCase().includes(q)) return false;
      return true;
    });

    const thInfo = (s.themas || []).find(x => x.slug === inspectThemaSlug);
    inspectorHtml = `<section class="panel" id="thema-inspector">
      <div class="panel-head">
        <h2>${thInfo ? `${esc(thInfo.icon)} ${esc(thInfo.title)}` : inspectThemaSlug} (${words.length})</h2>
        <button type="button" data-act="close-thema-words">✕</button>
      </div>
      ${!inspectThemaData ? `<p class="muted">${t('loading')}</p>` : `
        <div class="daily-words-toolbar">
          <input id="thema-word-search" type="search" value="${esc(themaSearch)}" placeholder="Filter words in this Thema…">
          <div class="filter-tabs">
            <button type="button" class="${themaArtFilter === 'all' ? 'active' : ''}" data-act="filter-thema-art" data-art="all">All</button>
            <button type="button" class="${themaArtFilter === 'nouns' ? 'active' : ''}" data-act="filter-thema-art" data-art="nouns">de/het</button>
            <button type="button" class="${themaArtFilter === 'de' ? 'active' : ''}" data-act="filter-thema-art" data-art="de">de</button>
            <button type="button" class="${themaArtFilter === 'het' ? 'active' : ''}" data-act="filter-thema-art" data-art="het">het</button>
          </div>
        </div>
        <div class="daily-words-list">
          ${filtered.map(w => `
            <div class="daily-word-item">
              <div class="daily-word-main">
                <div class="badges">
                  ${w.article ? articlePillHtml(w.article) : ''}
                  <strong class="daily-word-term">${esc(w.word)}</strong>
                  <span class="pill level-badge level-${esc(w.level || 'A1')}">${esc(w.level || 'A1')}</span>
                  ${w.isNew ? `<span class="muted small">Unseen</span>` : `<span class="pill">${t('boxLabel')} ${w.box}</span>${priorityBadgeHtml(w)}`}
                </div>
                <div class="daily-word-gloss">${w.glosses.map(esc).join('; ')}</div>
              </div>
              <button type="button" class="small-btn" data-act="jump" data-word="${esc(w.word)}">${t('openCard')}</button>
            </div>
          `).join('')}
        </div>
      `}
    </section>`;
  }

  const levelsHtml = (s.levels || []).map(l => {
    const isSelected = level === l.level || (level === 'auto' && s.dailyPlan?.autoLevel === l.level);
    const mastPct = pct(l.mastered, l.total);
    const learnPct = pct(Math.max(0, l.learned - l.mastered), l.total);
    return `<button type="button" class="level-card ${isSelected ? 'selected' : ''}" data-act="select-level" data-level="${esc(l.level)}">
      <div class="level-card-head">
        <span class="pill level-badge level-${esc(l.level)}">${esc(t('levels')[l.level] || l.level)}</span>
        <span class="small"><b>${l.learned}</b>/${l.total}${l.due ? ` · <span class="due-dot">${l.due} due</span>` : ''}</span>
      </div>
      <div class="bar small-bar"><i style="width:${mastPct}%"></i><i class="l" style="width:${learnPct}%"></i></div>
    </button>`;
  }).join('');

  const autoThemaSlug = s.studyConfig?.autoThema || 'thema1';
  const autoThemaMeta = (s.themas || []).find(x => x.slug === autoThemaSlug);
  const autoThemaBtnLabel = autoThemaMeta ? `▶ Auto Book (T${autoThemaMeta.num})` : '▶ Auto Book';

  return `
    <section class="panel">
      <div class="panel-head wrap-head">
        <h2>${t('themasTitle')}</h2>
        <div class="row-actions">
          <button type="button" class="small-btn primary" data-act="study-thema" data-slug="auto">${esc(autoThemaBtnLabel)}</button>
          <button type="button" class="small-btn ${studyTrack === 'mix' ? 'active' : ''}" data-act="launch-track" data-track="mix">🔀 Smart Mix</button>
          <button type="button" class="small-btn ${studyTrack === 'random' ? 'active' : ''}" data-act="launch-track" data-track="random">🎲 Random</button>
        </div>
      </div>
      <div class="themas-grid">${themasGrid}</div>
    </section>
    ${inspectorHtml}
    <section class="panel">
      <div class="panel-head wrap-head">
        <h2>${t('levelsTitle')}</h2>
        <button type="button" class="small-btn ${studyTrack === 'levels' && level === 'auto' ? 'active' : ''}" data-act="select-level" data-level="auto">🎓 Auto Level (${esc(s.dailyPlan?.autoLevel || 'A1')})</button>
      </div>
      <div class="levels-grid">${levelsHtml}</div>
    </section>
  `;
}

function dailyWordsInspectorHtml() {
  const newCount = dailyWordsList.filter(w => w.learnedToday).length;
  const revCount = dailyWordsList.length - newCount;
  const filtered = dailyWordsList.filter(w => {
    if (dailyWordsFilter === 'new') return w.learnedToday;
    if (dailyWordsFilter === 'review') return !w.learnedToday;
    return true;
  });

  const dayTabs = (stats.days || []).map(d => `
    <button type="button" class="pill-btn ${dailyWordsDay === d.day ? 'active' : ''}" data-act="inspect-day" data-day="${esc(d.day)}">
      ${esc(d.day.slice(5))}${d.goalMet ? ' ✓' : ''}
    </button>
  `).join('');

  const ratingLabel = r => [t('again'), t('hard'), t('good'), t('easy')][r] || t('good');
  const ratingClass = r => ['rate-bad', 'rate-warn', 'rate-ok', 'rate-good'][r] || 'rate-ok';

  return `<section class="panel">
    <div class="panel-head">
      <h2>📋 ${t('dailyWordsTitle')} <span class="muted">(${esc(dailyWordsDay || t('today'))})</span></h2>
    </div>
    <div class="daily-words-toolbar">
      <div class="filter-tabs">
        <button type="button" class="${dailyWordsFilter === 'all' ? 'active' : ''}" data-act="filter-daily-words" data-filter="all">${t('filterAll')} (${dailyWordsList.length})</button>
        <button type="button" class="${dailyWordsFilter === 'new' ? 'active' : ''}" data-act="filter-daily-words" data-filter="new">${t('filterNew')} (${newCount})</button>
        <button type="button" class="${dailyWordsFilter === 'review' ? 'active' : ''}" data-act="filter-daily-words" data-filter="review">${t('filterReviewed')} (${revCount})</button>
      </div>
      ${dayTabs ? `<div class="day-pills">${dayTabs}</div>` : ''}
    </div>
    ${!dailyWordsLoaded ? `<p class="muted">${t('loading')}</p>` : (!filtered.length ? `<p class="muted">${t('noDailyWords')}</p>` : `<div class="daily-words-list">${filtered.map(w => `
      <div class="daily-word-item">
        <div class="daily-word-main">
          <div class="badges">
            <span class="pill level-badge level-${esc(w.level || 'C2')}">${esc(w.level || 'C2')}</span>
            ${w.learnedToday ? `<span class="tag">${t('newWord')}</span>` : `<span class="pill">${t('boxLabel')} ${w.box}</span>`}
            <span class="pill ${ratingClass(w.lastRating)}">${esc(ratingLabel(w.lastRating))}${w.todayReviews > 1 ? ` ×${w.todayReviews}` : ''}</span>
            ${w.article ? articlePillHtml(w.article) : ''}
            <strong class="daily-word-term">${esc(w.word)}</strong>
            <span class="muted small">${esc(w.pos || '')} ${esc(w.ipa || '')}</span>
          </div>
          <div class="daily-word-gloss">${w.glosses.map(esc).join('; ')}</div>
          ${w.exampleNl ? `<div class="muted small"><i>${esc(w.exampleNl)}</i> — ${esc(w.exampleEn || '')}</div>` : ''}
        </div>
        <button type="button" class="small-btn" data-act="jump" data-word="${esc(w.word)}">${t('openCard')}</button>
      </div>
    `).join('')}</div>`)}
  </section>`;
}

function progressTabHtml() {
  const s = stats, pct = (n, tot) => Math.round(n / (tot || 1) * 100), max = Math.max(1, ...s.days.map(d => d.reviews));
  const dehetStr = s.dehetTotal ? `${s.dehetAccuracy}% (${s.dehetCorrect}/${s.dehetTotal})` : '—';
  const heatmapSection = window.WoordjesLab ? `
    <section class="panel">
      <div class="panel-head wrap-head">
        <h2>🗓️ Study Activity (Last 26 Weeks)</h2>
        ${s.leeches ? `<span class="pill leech-pill">🩸 ${s.leeches} hard word${s.leeches === 1 ? '' : 's'}</span>` : ''}
      </div>
      ${window.WoordjesLab.heatmapHtml(s.heatmap || [], dailyWordsDay)}
    </section>` : '';

  return `
    <section class="stats-grid">
      <div class="stat-box"><b>${esc(s.score)}</b><span>${t('score')}</span></div>
      <div class="stat-box"><b>🔥 ${s.dayStreak || 0}</b><span>${t('dayStreak')}</span></div>
      <div class="stat-box"><b>${s.learned}</b><span>${t('learned')}</span></div>
      <div class="stat-box"><b>${s.mastered}/${s.totalWords}</b><span>${t('mastered')}</span></div>
      <div class="stat-box"><b>${s.accuracy}%</b><span>${t('accuracy')}</span></div>
      <div class="stat-box"><b>${esc(dehetStr)}</b><span>${t('dehetAccuracy')}</span></div>
    </section>
    ${heatmapSection}
    <section class="panel">
      <h2>${t('stats')}</h2>
      <p class="muted">${t('answerStreak')}: <b>${s.streak}</b> (${t('best')}: <b>${s.bestStreak}</b>) · ${t('today')}: <b>${s.today.correct}/${s.today.reviews}</b></p>
      <div class="bar"><i style="width:${pct(s.mastered, s.totalWords)}%"></i><i class="l" style="width:${pct(s.learned - s.mastered, s.totalWords)}%"></i></div>
      <h3>${t('last7')}</h3>
      <div class="days">${s.days.map(d => `<div class="day-col ${d.goalMet ? 'day-goal-met' : ''} ${dailyWordsDay === d.day ? 'day-selected' : ''}" data-act="inspect-day" data-day="${esc(d.day)}" title="${d.day}: ${d.correct}/${d.reviews} (+${d.newWords || 0} new)"><i style="height:${Math.round(d.reviews / max * 100)}%"></i><span>${d.day.slice(5)}${d.goalMet ? ' ✓' : ''}</span></div>`).join('')}</div>
    </section>
    ${dailyWordsInspectorHtml()}
  `;
}

function settingsTabHtml() {
  const dp = stats.dailyPlan;
  return `<div class="settings-grid">
    <section class="panel settings-card">
      <h2>📅 ${t('dailyPattern')}</h2>
      <div class="pace-presets">
        <button type="button" class="${dp.dailyNewGoal === 5 && dp.dailyReviewGoal === 15 ? 'active' : ''}" data-act="preset-pace" data-new="5" data-rev="15">${t('paceLight')}</button>
        <button type="button" class="${dp.dailyNewGoal === 10 && dp.dailyReviewGoal === 30 ? 'active' : ''}" data-act="preset-pace" data-new="10" data-rev="30">${t('paceRegular')}</button>
        <button type="button" class="${dp.dailyNewGoal === 20 && dp.dailyReviewGoal === 60 ? 'active' : ''}" data-act="preset-pace" data-new="20" data-rev="60">${t('paceIntensive')}</button>
      </div>
      <div class="plan-grid">
        <label>
          <span>${t('newPerDay')}</span>
          <input id="plan-new" type="number" min="1" max="100" value="${dp.dailyNewGoal}">
        </label>
        <label>
          <span>${t('reviewsPerDay')}</span>
          <input id="plan-rev" type="number" min="1" max="500" value="${dp.dailyReviewGoal}">
        </label>
        <label>
          <span>${t('targetLevelLabel')}</span>
          <select id="plan-level">
            ${Object.entries(t('levels')).map(([k, lbl]) => `
              <option value="${k}"${dp.targetLevel === k ? ' selected' : ''}>${esc(k === 'auto' ? `${lbl} (${dp.autoLevel})` : lbl)}</option>
            `).join('')}
          </select>
        </label>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Study session mode</strong>
          <span>Daily Plan enforces your daily goals; Free Practice is unlimited</span>
        </div>
        <button type="button" class="setting-ctrl ${studyMode === 'daily' ? 'active' : ''}" data-act="toggle-study-mode">
          ${t(studyMode === 'daily' ? 'modeDaily' : 'modeFree')}
        </button>
      </div>
      <div class="row-actions">
        <button type="button" class="primary" data-act="save-plan">${t('savePlan')}</button>
      </div>
    </section>

    <section class="panel settings-card">
      <h2>🎨 Appearance &amp; Interface</h2>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Color theme</strong>
          <span>Choose Auto (system), Light, or Dark mode</span>
        </div>
        <div class="segmented setting-ctrl" role="group" aria-label="Color theme">
          <button type="button" class="${theme === 'auto' ? 'active' : ''}" data-act="set-theme" data-theme="auto">🌓 Auto</button>
          <button type="button" class="${theme === 'light' ? 'active' : ''}" data-act="set-theme" data-theme="light">☀️ Light</button>
          <button type="button" class="${theme === 'dark' ? 'active' : ''}" data-act="set-theme" data-theme="dark">🌙 Dark</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Animations &amp; effects</strong>
          <span>Card entrance, reveal motion, and hover spotlight</span>
        </div>
        <button type="button" class="setting-ctrl ${!reducedMotion ? 'active' : ''}" data-act="toggle-pref" data-pref="reducedMotion">
          ${reducedMotion ? 'Reduced' : '✨ Smooth'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Keyboard shortcut hints</strong>
          <span>Show key labels (Space, D, H, 1–3) on buttons</span>
        </div>
        <button type="button" class="setting-ctrl ${showHints ? 'active' : ''}" data-act="toggle-pref" data-pref="showHints">
          ${showHints ? 'Shown' : 'Hidden'}
        </button>
      </div>
    </section>

    <section class="panel settings-card">
      <h2>🧠 Study &amp; Practice</h2>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Default practice mode</strong>
          <span>Flip flashcards or type Dutch translations</span>
        </div>
        <div class="segmented setting-ctrl" role="group" aria-label="Default practice mode">
          <button type="button" class="${practiceMode === 'flashcard' ? 'active' : ''}" data-act="set-practice-mode" data-mode="flashcard">🃏 Cards</button>
          <button type="button" class="${practiceMode === 'type' ? 'active' : ''}" data-act="set-practice-mode" data-mode="type">⌨️ Type</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>de / het flashcard quiz</strong>
          <span>Show de &amp; het guess buttons on noun card fronts</span>
        </div>
        <button type="button" class="setting-ctrl ${showDehetQuiz ? 'active' : ''}" data-act="toggle-pref" data-pref="showDehetQuiz">
          ${showDehetQuiz ? 'On' : 'Off'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Nouns only filter (de / het)</strong>
          <span>Practice only words that have a de or het article</span>
        </div>
        <button type="button" class="setting-ctrl ${dehetOnly ? 'active-dehet' : ''}" data-act="toggle-dehet">
          ${dehetOnly ? 'On' : 'Off'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>IPA &amp; inflected forms</strong>
          <span>Display phonetic pronunciation and word forms</span>
        </div>
        <button type="button" class="setting-ctrl ${showDetails ? 'active' : ''}" data-act="toggle-pref" data-pref="showDetails">
          ${showDetails ? 'Shown' : 'Hidden'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Thema practice order</strong>
          <span>Study a selected Thema randomly or alphabetically (A–Z)</span>
        </div>
        <div class="segmented setting-ctrl" role="group" aria-label="Thema order">
          <button type="button" class="${themaOrder === 'random' ? 'active' : ''}" data-act="set-thema-order" data-order="random">🎲 Random</button>
          <button type="button" class="${themaOrder === 'alpha' ? 'active' : ''}" data-act="set-thema-order" data-order="alpha">🔤 A–Z</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Level &amp; Mix word order</strong>
          <span>Smart Shuffle (top tier), True Random, or Frequency Rank</span>
        </div>
        <div class="segmented setting-ctrl" role="group" aria-label="Level word order">
          <button type="button" class="${levelOrder === 'shuffle' ? 'active' : ''}" data-act="set-level-order" data-order="shuffle">🔀 Shuffle</button>
          <button type="button" class="${levelOrder === 'random' ? 'active' : ''}" data-act="set-level-order" data-order="random">🎲 Random</button>
          <button type="button" class="${levelOrder === 'rank' ? 'active' : ''}" data-act="set-level-order" data-order="rank">📋 Rank</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Smart Mix ratio</strong>
          <span>Balance between Book Thema words and CEFR Level words</span>
        </div>
        <div class="segmented setting-ctrl" role="group" aria-label="Smart Mix ratio">
          <button type="button" class="${mixBookPct === 70 ? 'active' : ''}" data-act="set-mix-pct" data-pct="70">70/30</button>
          <button type="button" class="${mixBookPct === 50 ? 'active' : ''}" data-act="set-mix-pct" data-pct="50">50/50</button>
          <button type="button" class="${mixBookPct === 30 ? 'active' : ''}" data-act="set-mix-pct" data-pct="30">30/70</button>
        </div>
      </div>
    </section>

    <section class="panel settings-card">
      <h2>👤 Account &amp; Data</h2>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Signed in as</strong>
          <span>${esc(currentUser || 'Learner')} · <span class="pill">${esc(currentRole)}</span></span>
        </div>
        <button type="button" class="setting-ctrl danger" data-act="logout">${t('logout')}</button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Flagged cards</strong>
          <span>Review cards reported for translation or article issues</span>
        </div>
        <button type="button" class="setting-ctrl" data-act="toggle-reports">🚩 Review (${stats.openReports || 0})</button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <strong>Reset local preferences</strong>
          <span>Restore default theme, filters, and UI toggles</span>
        </div>
        <button type="button" class="setting-ctrl" data-act="reset-prefs">↺ Reset</button>
      </div>
    </section>
  </div>
  ${currentRole === 'admin' ? adminPanelHtml() : ''}`;
}

function adminPanelHtml() {
  if (!adminLoaded || !adminOverview) {
    return `<section class="panel admin-panel" style="margin-top:14px;">
      <div class="panel-head"><h2>🛡️ Admin Panel</h2><span class="muted small">Loading…</span></div>
    </section>`;
  }
  const c = adminOverview.config;
  const users = adminOverview.users || [];
  const imp = adminOverview.importStatus || {};

  const toggleRow = (key, title, desc, onText = 'On', offText = 'Off') => `
    <div class="setting-row">
      <div class="setting-info">
        <strong>${title}</strong>
        <span>${desc}</span>
      </div>
      <button type="button" class="setting-ctrl ${c[key] ? 'active' : ''}" data-act="admin-toggle" data-key="${key}" data-val="${c[key] ? '0' : '1'}">
        ${c[key] ? onText : offText}
      </button>
    </div>`;

  return `<section class="admin-section" style="margin-top:16px;">
    <div class="panel-head wrap-head" style="margin-bottom:10px;">
      <h2>🛡️ Admin Panel</h2>
      <span class="muted small">All changes take effect immediately and persist in SQLite</span>
    </div>
    ${adminTokenBanner ? `<div class="rule-callout" style="margin:0 0 12px;max-width:none;">${adminTokenBanner}</div>` : ''}

    <div class="settings-grid">
      <section class="panel settings-card">
        <h2>⚙️ Instance Functions &amp; Security</h2>
        ${toggleRow('allowRegistration', 'Public registration', 'Allow new people to create accounts on the login page', 'Open', 'Closed')}
        ${toggleRow('enableRbac', 'Role-based permissions (RBAC)', 'Restrict global card skipping to admins & moderators', 'Enforced', 'Open')}
        ${toggleRow('enableHardening', 'Security headers & rate limiting', 'CSP/HSTS headers + brute-force protection on auth routes', 'On', 'Off')}
        ${toggleRow('enablePasswordReset', 'Password reset flow', 'Show "Forgot password?" on login using one-time tokens', 'On', 'Off')}
        ${toggleRow('allowCustomWords', 'Learners can add custom words', 'When off, only admins & moderators can add custom words', 'Allowed', 'Staff only')}
      </section>

      <section class="panel settings-card">
        <h2>🔐 SSO (OIDC) &amp; Offline Lexicon Pack</h2>
        <form id="admin-config-form" class="filter-stack">
          <label class="admin-field">
            <span>Max auth attempts / 15 min (when hardening is On)</span>
            <input name="rateLimitMax" type="number" min="5" max="500" value="${esc(c.rateLimitMax)}">
          </label>
          <label class="admin-field">
            <span>Offline Lexicon Pack URL (<code>dutch-lexicon.json.gz</code>)</span>
            <input name="lexiconUrl" value="${esc(c.lexiconUrl)}" placeholder="https://github.com/.../dutch-lexicon.json.gz">
          </label>
          <label class="admin-field">
            <span>OIDC Issuer URL (e.g. Google, Authentik, Keycloak)</span>
            <input name="oidcIssuer" value="${esc(c.oidcIssuer)}" placeholder="https://accounts.google.com">
          </label>
          <div class="add-word-row">
            <label class="admin-field">
              <span>SSO Button Name</span>
              <input name="oidcProviderName" value="${esc(c.oidcProviderName)}" placeholder="SSO">
            </label>
            <label class="admin-field">
              <span>OIDC Client ID</span>
              <input name="oidcClientId" value="${esc(c.oidcClientId)}" placeholder="Client ID">
            </label>
          </div>
          <label class="admin-field">
            <span>OIDC Client Secret ${c.hasOidcSecret ? '(saved — leave blank to keep)' : '(optional)'}</span>
            <input name="oidcClientSecret" type="password" placeholder="${c.hasOidcSecret ? '••••••••' : 'Client secret'}">
          </label>
          <label class="admin-field">
            <span>Password Reset Webhook URL (optional: ntfy / Discord / email bridge)</span>
            <input name="resetWebhookUrl" value="${esc(c.resetWebhookUrl)}" placeholder="https://...">
          </label>
          <div class="row-actions">
            <button type="submit" class="primary">Save Instance Config</button>
            <button type="button" data-act="admin-refresh-dict">🔄 Refresh Dictionary (${adminOverview.totalWords || 0})</button>
          </div>
          ${imp.enriching ? `<div class="muted small">⏳ ${esc(imp.message || 'Importing dictionary…')}</div>` : ''}
        </form>
      </section>
    </div>

    <section class="panel settings-card" style="margin-top:14px;">
      <div class="panel-head wrap-head" style="margin:0;">
        <h2>👥 Users &amp; Permissions (${users.length})</h2>
        <span class="muted small">Admins manage settings &amp; users · Moderators resolve flagged cards</span>
      </div>
      <div class="admin-users-list">
        ${users.map(u => {
          const isMe = u.username.toLowerCase() === currentUser.toLowerCase();
          return `<div class="admin-user-row">
            <div class="admin-user-info">
              <strong>${esc(u.username)} ${isMe ? '<span class="pill">You</span>' : ''}</strong>
              <span class="muted small">${u.learned} words · 🔥 ${u.dayStreak || 0}d · ⭐ ${u.score}</span>
            </div>
            <div class="admin-user-actions">
              <select class="admin-role-select" data-username="${esc(u.username)}" aria-label="Role for ${esc(u.username)}">
                <option value="learner"${u.effectiveRole === 'learner' ? ' selected' : ''}>Learner</option>
                <option value="moderator"${u.effectiveRole === 'moderator' ? ' selected' : ''}>Moderator</option>
                <option value="admin"${u.effectiveRole === 'admin' ? ' selected' : ''}>Admin</option>
              </select>
              <button type="button" class="small-btn" data-act="admin-reset-user" data-id="${u.id}" data-username="${esc(u.username)}" title="Generate password reset token">🔑 Reset</button>
              <button type="button" class="small-btn danger" data-act="admin-delete-user" data-id="${u.id}" data-username="${esc(u.username)}" ${isMe ? 'disabled' : ''} title="Delete user">🗑️</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>

    ${users.length >= 2 ? `
    <section class="panel settings-card" style="margin-top:14px;">
      <div class="panel-head wrap-head" style="margin:0;">
        <h2>🔁 Transfer Progress Between Users</h2>
        <span class="muted small">Copy, merge, or move words, streaks, score &amp; daily history</span>
      </div>
      <form id="admin-transfer-form" class="filter-stack">
        <div class="plan-grid">
          <label class="admin-field">
            <span>From user (source)</span>
            <select name="fromUserId" required>
              ${users.map(u => `<option value="${u.id}">${esc(u.username)} (${u.learned} words)</option>`).join('')}
            </select>
          </label>
          <label class="admin-field">
            <span>To user (destination)</span>
            <select name="toUserId" required>
              ${users.map((u, idx) => `<option value="${u.id}"${idx === 1 ? ' selected' : ''}>${esc(u.username)} (${u.learned} words)</option>`).join('')}
            </select>
          </label>
          <label class="admin-field">
            <span>Transfer mode</span>
            <select name="mode">
              <option value="replace">Copy &amp; Overwrite destination</option>
              <option value="merge">Merge (keep best of both)</option>
            </select>
          </label>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:.86rem;cursor:pointer;">
          <input type="checkbox" name="clearSource" value="1" style="width:auto;min-height:0;">
          <span>Reset source user’s progress after transfer (move instead of copy)</span>
        </label>
        <div class="row-actions">
          <button type="submit" class="primary">🔁 Transfer Progress</button>
        </div>
      </form>
    </section>` : ''}
  </section>`;
}

function searchResultsHtml(results) {
  return results.map(r => `
    <button type="button" class="search-result-btn" data-act="jump" data-word="${esc(r.word)}">
      <div>
        <span class="pill level-badge level-${esc(r.level || 'C2')}">${esc(r.level || 'C2')}</span>
        ${r.article ? articlePillHtml(r.article) : ''}
        <b>${esc(r.word)}</b>
      </div>
      <span class="search-result-gloss">${esc(r.glosses.slice(0, 2).join('; '))}</span>
    </button>
  `).join('');
}

function renderModals() {
  const root = $('#modal-root');
  if (!root || !stats) {
    if (root) root.innerHTML = '';
    return;
  }
  if (!activeModal) {
    root.innerHTML = '';
    return;
  }

  let content = '';
  if (activeModal === 'filters') {
    content = `
      <div class="panel-head">
        <h2>🎛️ ${t('filtersTitle')}</h2>
        <button type="button" data-act="close-modal">✕</button>
      </div>
      ${filterControlsHtml(true)}`;
  } else if (activeModal === 'search') {
    content = `
      <div class="panel-head">
        <h2>🔍 Search</h2>
        <button type="button" data-act="close-modal">✕</button>
      </div>
      <input id="modal-search-input" type="search" value="${esc(searchQuery)}" placeholder="${t('searchPlaceholder')}" autocomplete="off">
      <div class="search-results-list">${searchResultsHtml(searchResults)}</div>`;
  } else if (activeModal === 'add-word') {
    content = `
      <div class="panel-head">
        <h2>➕ Add Custom Dutch Word</h2>
        <button type="button" data-act="close-modal">✕</button>
      </div>
      <form id="add-word-form" class="filter-stack">
        <div class="add-word-row">
          <select name="article" aria-label="Article">
            <option value="">No article</option>
            <option value="de">de</option>
            <option value="het">het</option>
            <option value="het, de">het, de</option>
          </select>
          <input name="word" placeholder="Dutch word (e.g. gezelligheid)" required maxlength="60">
        </div>
        <input name="gloss" placeholder="English meaning (e.g. coziness, conviviality)" required maxlength="180">
        <div class="add-word-row">
          <select name="level" aria-label="CEFR Level">
            <option value="A1">A1 · Beginner</option>
            <option value="A2" selected>A2 · Elementary</option>
            <option value="B1">B1 · Intermediate</option>
            <option value="B2">B2 · Upper-Int.</option>
            <option value="C1">C1 · Advanced</option>
          </select>
          <input name="pos" placeholder="Part of speech (noun, verb…)" maxlength="24">
        </div>
        <input name="exampleNl" placeholder="Dutch example sentence (optional)" maxlength="200">
        <input name="exampleEn" placeholder="English example translation (optional)" maxlength="200">
        <button type="submit" class="primary">Save &amp; Practice Word</button>
      </form>`;
  }

  root.innerHTML = `<div class="modal-backdrop" data-act="backdrop-close"><div class="modal-sheet" data-stop="1">${content}</div></div>`;
}

function render() {
  const activeId = document.activeElement?.id;
  const selStart = activeId && document.activeElement.selectionStart !== undefined ? document.activeElement.selectionStart : null;

  let bodyHtml = '';
  if (showingReports) {
    bodyHtml = reportsPanelHtml();
  } else if (tab === 'lab' && window.WoordjesLab) {
    bodyHtml = window.WoordjesLab.renderLabHtml();
  } else if (tab === 'curriculum') {
    bodyHtml = curriculumTabHtml();
  } else if (tab === 'progress') {
    bodyHtml = progressTabHtml();
  } else if (tab === 'settings') {
    bodyHtml = settingsTabHtml();
  } else {
    const isDailyCompleteView = studyMode === 'daily' && !extraPractice && stats.dailyPlan?.goalMet && !card;
    const studyStage = isDailyCompleteView
      ? dailyDoneHtml()
      : (card ? cardHtml() : `<div class="panel">${t('noCards')}</div>`);
    bodyHtml = `
      <div class="study-layout">
        <div class="study-stage">
          ${mobileStudyBarHtml()}
          ${studyStage}
        </div>
        ${dailyRailHtml()}
      </div>
    `;
  }

  view(bodyHtml);

  if (activeId === 'type-input' || activeId === 'thema-word-search' || activeId === 'lab-verb-input') {
    const inp = document.getElementById(activeId);
    if (inp) {
      inp.focus();
      if (selStart !== null) {
        try { inp.setSelectionRange(selStart, selStart); } catch {}
      }
    }
  }
}

let authConfig = { allowRegistration: true, oidcEnabled: false, oidcProviderName: 'SSO', passwordResetEnabled: false };

function renderAuth() {
  stats = null;
  activeModal = null;
  updateChrome();
  renderModals();
  if (mode === 'reset') {
    view(`<form class="panel auth-card" id="auth-reset">
      <h2>Reset Password</h2>
      <p class="muted small">Enter your username to request a reset token (check server logs/webhook), or enter your token and new password below.</p>
      <input name="username" placeholder="${t('username')}" autocomplete="username">
      <button type="button" data-act="request-reset">Request Reset Token</button>
      <input name="token" placeholder="Reset token (paste here)">
      <input name="password" type="password" placeholder="New password (min. 8 characters)" autocomplete="new-password">
      <p class="err">${esc(authErr)}</p>
      <button type="submit" class="primary">Confirm New Password</button>
      <a data-act="mode-login">Back to log in</a>
    </form>`);
    return;
  }
  const reg = mode === 'register' && authConfig.allowRegistration;
  const oidcBtn = authConfig.oidcEnabled
    ? `<a href="/api/auth/oidc/start" style="text-align:center;"><button type="button" style="width:100%;">🔐 Continue with ${esc(authConfig.oidcProviderName || 'SSO')}</button></a>`
    : '';
  const resetLink = authConfig.passwordResetEnabled && !reg
    ? `<a data-act="mode-reset" class="small">Forgot password?</a>`
    : '';
  const toggleLink = authConfig.allowRegistration
    ? `<a data-act="mode">${t(reg ? 'haveAccount' : 'noAccount')}</a>`
    : '';
  view(`<form class="panel auth-card" id="auth">
    <h2>${t(reg ? 'register' : 'login')}</h2>
    <input name="username" placeholder="${t('username')}" autocomplete="username" required>
    <input name="password" type="password" placeholder="${t('password')}" autocomplete="${reg ? 'new-password' : 'current-password'}" required>
    <p class="err">${esc(authErr)}</p>
    <button type="submit" class="primary">${t(reg ? 'register' : 'login')}</button>
    ${oidcBtn}
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">${toggleLink}${resetLink}</div>
  </form>`);
}

async function awardLabPoints(points) {
  if (!points) return;
  try {
    const res = await api('lab/score', { points });
    stats = res.stats;
    updateChrome();
    showToast(`+${points} XP!`);
  } catch { /* ignore */ }
}

document.addEventListener('submit', async e => {
  if (e.target.id === 'auth') {
    e.preventDefault();
    try {
      const authRes = await api(mode, Object.fromEntries(new FormData(e.target)));
      currentUser = authRes.username || '';
      currentRole = authRes.role || 'learner';
      authErr = '';
      await start();
    } catch (err) { authErr = err.message; renderAuth(); }
  } else if (e.target.id === 'auth-reset') {
    e.preventDefault();
    try {
      const fd = Object.fromEntries(new FormData(e.target));
      await api('auth/reset-confirm', { token: fd.token, password: fd.password });
      mode = 'login';
      authErr = '';
      renderAuth();
      showToast('Password updated! You can now log in.');
    } catch (err) { authErr = err.message; renderAuth(); }
  } else if (e.target.id === 'admin-config-form') {
    e.preventDefault();
    try {
      const fd = Object.fromEntries(new FormData(e.target));
      adminOverview = await api('admin/config', {
        rateLimitMax: Number(fd.rateLimitMax) || 25,
        lexiconUrl: fd.lexiconUrl || '',
        oidcIssuer: fd.oidcIssuer || '',
        oidcProviderName: fd.oidcProviderName || 'SSO',
        oidcClientId: fd.oidcClientId || '',
        oidcClientSecret: fd.oidcClientSecret || '',
        resetWebhookUrl: fd.resetWebhookUrl || '',
      });
      authConfig = await api('auth/config').catch(() => authConfig);
      render();
      showToast('Instance configuration saved.');
    } catch (err) { showToast(err.message); }
  } else if (e.target.id === 'admin-transfer-form') {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const fromUserId = Number(fd.fromUserId);
    const toUserId = Number(fd.toUserId);
    if (fromUserId === toUserId) {
      showToast('Pick two different users.');
      return;
    }
    const fromName = adminOverview?.users?.find(u => u.id === fromUserId)?.username || 'source';
    const toName = adminOverview?.users?.find(u => u.id === toUserId)?.username || 'target';
    const modeLabel = fd.mode === 'merge' ? 'merge' : 'copy & overwrite';
    const moveNote = fd.clearSource ? ' and RESET the source user' : '';
    if (!confirm(`Are you sure you want to ${modeLabel} progress from "${fromName}" → "${toName}"${moveNote}?`)) return;
    try {
      const res = await api('admin/transfer-progress', {
        fromUserId,
        toUserId,
        mode: fd.mode || 'replace',
        clearSource: Boolean(fd.clearSource),
      });
      adminOverview = res.overview;
      stats = res.stats;
      resetQueue();
      updateChrome();
      render();
      showToast(`Progress transferred from ${fromName} → ${toName}!`);
    } catch (err) { showToast(err.message); }
  } else if (e.target.id === 'type-form') {
    e.preventDefault();
    submitTypedAnswer();
  } else if (e.target.id === 'lab-verb-form' && window.WoordjesLab) {
    e.preventDefault();
    window.WoordjesLab.handleVerbSubmit(render, awardLabPoints);
  } else if (e.target.id === 'add-word-form') {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(e.target));
      const res = await api('words/custom', data);
      stats = res.stats;
      if (card && card.id !== res.card.id) queue.unshift(card);
      card = res.card;
      flipped = false;
      reporting = false;
      showingReports = false;
      activeModal = null;
      tab = localStorage.tab = 'study';
      resetCardInteraction();
      updateChrome();
      renderModals();
      render();
      showToast(`Added "${res.card.word}"!`);
    } catch (err) {
      showToast(err.message);
    }
  }
});

document.addEventListener('change', async e => {
  if (e.target.classList.contains('filter-topic')) {
    topic = localStorage.topic = e.target.value;
    resetQueue();
    await next();
  } else if (e.target.classList.contains('filter-thema')) {
    thema = localStorage.thema = e.target.value;
    if (stats?.dailyPlan?.goalMet) extraPractice = true;
    resetQueue();
    await persistStudyConfig({ activeThema: thema });
    await next();
  } else if (e.target.classList.contains('filter-level')) {
    level = localStorage.level = e.target.value;
    if (stats?.dailyPlan?.goalMet) extraPractice = true;
    resetQueue();
    await persistStudyConfig({ targetLevel: level });
    await next();
  } else if (e.target.classList.contains('admin-role-select')) {
    const username = e.target.dataset.username;
    const role = e.target.value;
    try {
      const res = await api('admin/role', { username, role });
      adminOverview = res.overview;
      render();
      showToast(`Updated ${username} → ${role}`);
    } catch (err) {
      showToast(err.message);
      await loadAdminOverview();
      render();
    }
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'modal-search-input') {
    searchQuery = e.target.value;
    clearTimeout(searchTimer);
    if (searchQuery.trim().length < 2) {
      searchResults = [];
      const listEl = $('.search-results-list');
      if (listEl) listEl.innerHTML = '';
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        searchResults = await api(`search?q=${encodeURIComponent(searchQuery.trim())}`);
        const listEl = $('.search-results-list');
        if (listEl) listEl.innerHTML = searchResultsHtml(searchResults);
      } catch { /* ignore */ }
    }, 180);
  } else if (e.target.id === 'type-input') {
    typeText = e.target.value;
  } else if (e.target.id === 'lab-verb-input' && window.WoordjesLab) {
    window.WoordjesLab.state.verbInput = e.target.value;
  } else if (e.target.id === 'thema-word-search') {
    themaSearch = e.target.value;
    render();
  }
});

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  const stopEl = e.target.closest('[data-stop]');
  if (el?.dataset.act === 'backdrop-close' && e.target === el) {
    activeModal = null;
    renderModals();
    return;
  }
  if (stopEl && (!el || !stopEl.contains(el))) return;
  if (!el) return;
  const act = el.dataset.act;

  if (act === 'speak' || act === 'speak-slow') {
    e.stopPropagation();
    if (window.WoordjesLab) {
      window.WoordjesLab.speakDutch(el.dataset.text || card?.word || '', act === 'speak-slow');
    }
    return;
  }
  if (act === 'open-add-word') {
    activeModal = 'add-word';
    renderModals();
    setTimeout(() => $('#add-word-form input[name="word"]')?.focus(), 10);
    return;
  }
  if (act === 'admin-toggle') {
    const key = el.dataset.key;
    const val = el.dataset.val === '1';
    try {
      adminOverview = await api('admin/config', { [key]: val });
      authConfig = await api('auth/config').catch(() => authConfig);
      render();
      showToast('Setting updated.');
    } catch (err) { showToast(err.message); }
    return;
  }
  if (act === 'admin-reset-user') {
    const userId = Number(el.dataset.id);
    const uname = el.dataset.username;
    try {
      const res = await api('admin/user-reset', { userId });
      adminTokenBanner = `🔑 Reset token for <b>${esc(uname)}</b> (valid 30 min): <code>${esc(res.token)}</code> — share this with the user to set a new password on the login screen.`;
      render();
      showToast(`Reset token generated for ${uname}.`);
    } catch (err) { showToast(err.message); }
    return;
  }
  if (act === 'admin-delete-user') {
    const userId = Number(el.dataset.id);
    const uname = el.dataset.username;
    if (!confirm(`Delete account "${uname}" and all their progress?`)) return;
    try {
      const r = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || t('err'));
      adminOverview = j.overview;
      render();
      showToast(`Deleted "${uname}".`);
    } catch (err) { showToast(err.message); }
    return;
  }
  if (act === 'admin-refresh-dict') {
    try {
      const res = await api('admin/import', {});
      adminOverview = res.overview;
      render();
      showToast('Dictionary refresh started in background.');
    } catch (err) { showToast(err.message); }
    return;
  }
  if (act.startsWith('lab-') && window.WoordjesLab) {
    const handled = await window.WoordjesLab.handleAction(act, el, {
      api,
      onUpdate: render,
      onAward: awardLabPoints,
    });
    if (handled) return;
  }

  if (act === 'switch-tab') {
    tab = localStorage.tab = el.dataset.tab || 'study';
    showingReports = false;
    activeModal = null;
    updateChrome();
    renderModals();
    if (tab === 'progress' && !dailyWordsLoaded) {
      render();
      await loadDailyWords(dailyWordsDay);
    } else if (tab === 'lab' && window.WoordjesLab && !window.WoordjesLab.state.loaded) {
      render();
      await window.WoordjesLab.ensureLoaded(api);
    } else if (tab === 'settings' && currentRole === 'admin' && !adminLoaded) {
      render();
      await loadAdminOverview();
    }
    render();
    if (tab === 'study' && (practiceMode === 'type' || practiceMode === 'listen') && card && !flipped) {
      setTimeout(() => $('#type-input')?.focus(), 10);
    }
  } else if (act === 'cycle-theme') {
    const order = ['auto', 'light', 'dark'];
    theme = localStorage.theme = order[(order.indexOf(theme) + 1) % order.length];
    applyTheme();
    if (tab === 'settings') render();
  } else if (act === 'set-theme') {
    theme = localStorage.theme = el.dataset.theme || 'auto';
    applyTheme();
    render();
  } else if (act === 'toggle-pref') {
    const pref = el.dataset.pref;
    if (pref === 'reducedMotion') {
      reducedMotion = !reducedMotion;
      localStorage.reducedMotion = reducedMotion ? '1' : '0';
      applyTheme();
    } else if (pref === 'showDehetQuiz') {
      showDehetQuiz = !showDehetQuiz;
      localStorage.showDehetQuiz = showDehetQuiz ? '1' : '0';
    } else if (pref === 'showDetails') {
      showDetails = !showDetails;
      localStorage.showDetails = showDetails ? '1' : '0';
    } else if (pref === 'showHints') {
      showHints = !showHints;
      localStorage.showHints = showHints ? '1' : '0';
    }
    render();
  } else if (act === 'reset-prefs') {
    theme = localStorage.theme = 'auto';
    reducedMotion = false; localStorage.reducedMotion = '0';
    showDehetQuiz = true; localStorage.showDehetQuiz = '1';
    showDetails = true; localStorage.showDetails = '1';
    showHints = true; localStorage.showHints = '1';
    applyTheme();
    render();
    showToast('Preferences reset to defaults.');
  } else if (act === 'open-filters') {
    activeModal = 'filters';
    renderModals();
  } else if (act === 'open-search') {
    activeModal = 'search';
    renderModals();
    setTimeout(() => $('#modal-search-input')?.focus(), 10);
  } else if (act === 'close-modal') {
    activeModal = null;
    renderModals();
  } else if (act === 'toggle-reports') {
    if (showingReports) { showingReports = false; updateChrome(); render(); }
    else openReportsView();
  } else if (act === 'logout') {
    await api('logout', {});
    mode = 'login';
    authErr = '';
    resetQueue();
    showingReports = false;
    lastUndo = null;
    lastReviewedCard = null;
    renderAuth();
  } else if (act === 'flip') {
    if (el.tagName !== 'BUTTON' && e.target.closest('button, a, input')) return;
    flip();
  } else if (act === 'guess-art') {
    e.stopPropagation();
    guessArticle(el.dataset.art);
  } else if (act === 'pick-type-art') {
    e.stopPropagation();
    const chosen = el.dataset.art;
    typeArticle = typeArticle === chosen ? null : chosen;
    render();
    $('#type-input')?.focus();
  } else if (act === 'type-hint') {
    e.stopPropagation();
    typeHintStep++;
    render();
    $('#type-input')?.focus();
  } else if (act === 'retry-type') {
    flipped = false;
    resetCardInteraction();
    render();
    setTimeout(() => $('#type-input')?.focus(), 10);
  } else if (act === 'rate') {
    rate(+el.dataset.r);
  } else if (act === 'set-practice-mode') {
    const m = el.dataset.mode;
    practiceMode = localStorage.practiceMode = ['flashcard', 'type', 'listen'].includes(m) ? m : 'flashcard';
    flipped = false;
    resetCardInteraction();
    render();
    if (practiceMode === 'type' || practiceMode === 'listen') {
      setTimeout(() => $('#type-input')?.focus(), 10);
      if (practiceMode === 'listen' && card && window.WoordjesLab) {
        const spoken = card.article ? `${card.article.split(',')[0].trim()} ${card.word}` : card.word;
        setTimeout(() => window.WoordjesLab.speakDutch(spoken), 120);
      }
    }
  } else if (act === 'toggle-dehet') {
    dehetOnly = !dehetOnly;
    localStorage.dehetOnly = dehetOnly ? '1' : '0';
    if (stats?.dailyPlan?.goalMet) extraPractice = true;
    resetQueue();
    await next();
    if (activeModal === 'filters') renderModals();
  } else if (act === 'toggle-thema-order') {
    themaOrder = localStorage.themaOrder = themaOrder === 'alpha' ? 'random' : 'alpha';
    resetQueue();
    await next();
    if (activeModal === 'filters') renderModals();
  } else if (act === 'set-thema-order') {
    themaOrder = localStorage.themaOrder = el.dataset.order === 'alpha' ? 'alpha' : 'random';
    resetQueue();
    await next();
  } else if (act === 'set-track') {
    const picked = el.dataset.track;
    if (['book', 'levels', 'mix', 'random'].includes(picked) && picked !== studyTrack) {
      studyTrack = localStorage.studyTrack = picked;
      if (stats?.dailyPlan?.goalMet) extraPractice = true;
      resetQueue();
      await persistStudyConfig({ studyTrack });
      await next();
      if (activeModal === 'filters') renderModals();
    }
  } else if (act === 'launch-track') {
    const picked = el.dataset.track;
    if (['book', 'levels', 'mix', 'random'].includes(picked)) {
      studyTrack = localStorage.studyTrack = picked;
      tab = localStorage.tab = 'study';
      showingReports = false;
      if (stats?.dailyPlan?.goalMet) extraPractice = true;
      resetQueue();
      await persistStudyConfig({ studyTrack });
      updateChrome();
      await next();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } else if (act === 'set-mix-pct') {
    const pctVal = Number(el.dataset.pct);
    if (Number.isFinite(pctVal)) {
      mixBookPct = localStorage.mixBookPct = Math.max(10, Math.min(90, Math.round(pctVal)));
      resetQueue();
      await persistStudyConfig({ mixBookPct });
      await next();
      if (activeModal === 'filters') renderModals();
    }
  } else if (act === 'set-random-band') {
    const band = el.dataset.band;
    if (['all', 'A1-A2', 'B1-B2', 'C1-C2'].includes(band)) {
      randomBand = localStorage.randomBand = band;
      resetQueue();
      await persistStudyConfig({ randomBand });
      await next();
      if (activeModal === 'filters') renderModals();
    }
  } else if (act === 'set-level-order') {
    const ord = el.dataset.order;
    if (['shuffle', 'random', 'rank'].includes(ord)) {
      levelOrder = localStorage.levelOrder = ord;
      resetQueue();
      await persistStudyConfig({ levelOrder });
      await next();
      if (activeModal === 'filters') renderModals();
    }
  } else if (act === 'cycle-level-order') {
    const cycle = ['shuffle', 'random', 'rank'];
    levelOrder = localStorage.levelOrder = cycle[(cycle.indexOf(levelOrder) + 1) % cycle.length];
    resetQueue();
    await persistStudyConfig({ levelOrder });
    await next();
    if (activeModal === 'filters') renderModals();
  } else if (act === 'toggle-study-mode') {
    studyMode = studyMode === 'daily' ? 'free' : 'daily';
    localStorage.studyMode = studyMode;
    extraPractice = false;
    resetQueue();
    await next();
  } else if (act === 'extra-practice') {
    extraPractice = true;
    resetQueue();
    await next();
  } else if (act === 'inspect-today-words') {
    tab = localStorage.tab = 'progress';
    showingReports = false;
    activeModal = null;
    updateChrome();
    renderModals();
    render();
    await loadDailyWords('');
    render();
  } else if (act === 'inspect-day') {
    tab = localStorage.tab = 'progress';
    updateChrome();
    await loadDailyWords(el.dataset.day || '');
    render();
  } else if (act === 'filter-daily-words') {
    dailyWordsFilter = el.dataset.filter || 'all';
    render();
  } else if (act === 'study-thema') {
    thema = localStorage.thema = el.dataset.slug || 'auto';
    studyTrack = localStorage.studyTrack = 'book';
    tab = localStorage.tab = 'study';
    showingReports = false;
    if (stats?.dailyPlan?.goalMet) extraPractice = true;
    resetQueue();
    await persistStudyConfig({ studyTrack: 'book', activeThema: thema });
    updateChrome();
    await next();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (act === 'open-thema-words') {
    await openThemaWordList(el.dataset.slug);
  } else if (act === 'close-thema-words') {
    inspectThemaSlug = '';
    inspectThemaData = null;
    render();
  } else if (act === 'filter-thema-art') {
    themaArtFilter = el.dataset.art || 'all';
    render();
  } else if (act === 'preset-pace') {
    const newInp = $('#plan-new');
    const revInp = $('#plan-rev');
    if (newInp) newInp.value = el.dataset.new;
    if (revInp) revInp.value = el.dataset.rev;
  } else if (act === 'save-plan') {
    const newGoal = +($('#plan-new')?.value || 10);
    const revGoal = +($('#plan-rev')?.value || 30);
    const targetLvl = $('#plan-level')?.value || level;
    await saveDailySettings(newGoal, revGoal, targetLvl);
  } else if (act === 'select-level') {
    const picked = el.dataset.level;
    if (picked) {
      level = localStorage.level = picked;
      studyTrack = localStorage.studyTrack = 'levels';
      tab = localStorage.tab = 'study';
      if (stats?.dailyPlan?.goalMet) extraPractice = true;
      resetQueue();
      await persistStudyConfig({ studyTrack: 'levels', targetLevel: level });
      updateChrome();
      await next();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } else if (act === 'open-report') {
    e.stopPropagation();
    reporting = true;
    render();
    $('#report-reason')?.focus();
  } else if (act === 'cancel-report') {
    e.stopPropagation();
    reporting = false;
    render();
  } else if (act === 'send-report') {
    e.stopPropagation();
    await submitReport($('#report-reason')?.value || '');
  } else if (act === 'close-reports') {
    showingReports = false;
    updateChrome();
    render();
  } else if (act === 'resolve-report') {
    await resolveReport(+el.dataset.id, el.dataset.resolution);
  } else if (act === 'jump') {
    e.stopPropagation();
    await jumpToWord(el.dataset.word);
  } else if (act === 'undo') {
    await undoLast();
  } else if (act === 'mode') {
    mode = mode === 'login' ? 'register' : 'login';
    authErr = '';
    renderAuth();
  } else if (act === 'mode-reset') {
    mode = 'reset';
    authErr = '';
    renderAuth();
  } else if (act === 'mode-login') {
    mode = 'login';
    authErr = '';
    renderAuth();
  } else if (act === 'request-reset') {
    const username = $('#auth-reset input[name="username"]')?.value?.trim() || '';
    if (!username) { authErr = 'Enter your username first.'; renderAuth(); return; }
    try {
      const r = await api('auth/reset-request', { username });
      authErr = '';
      showToast(r.message || 'Reset token issued (check server logs).');
    } catch (err) { authErr = err.message; renderAuth(); }
  } else if (act === 'retry') {
    await api('import/retry', {});
    boot();
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && activeModal) {
    activeModal = null;
    renderModals();
    return;
  }
  if (e.target.matches('input, select, textarea')) {
    if (e.key === 'Escape') {
      e.target.blur();
      if (reporting) { reporting = false; render(); }
    }
    return;
  }
  if (e.key === '/' && stats) {
    e.preventDefault();
    activeModal = 'search';
    renderModals();
    setTimeout(() => $('#modal-search-input')?.focus(), 10);
    return;
  }
  if ((e.key === 'z' || e.key === 'Z') && lastUndo) {
    e.preventDefault();
    undoLast();
    return;
  }
  if (activeModal || tab !== 'study' || !card || showingReports || reporting) return;
  if ((e.key === 'a' || e.key === 'A') && window.WoordjesLab) {
    e.preventDefault();
    const spoken = (flipped || practiceMode === 'listen') && card.article
      ? `${card.article.split(',')[0].trim()} ${card.word}`
      : card.word;
    window.WoordjesLab.speakDutch(spoken);
    return;
  }
  if (!flipped) {
    if (practiceMode === 'flashcard') {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      else if ((e.key === 'd' || e.key === 'D') && card.article) { e.preventDefault(); guessArticle('de'); }
      else if ((e.key === 'h' || e.key === 'H') && card.article) { e.preventDefault(); guessArticle('het'); }
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      $('#type-input')?.focus();
    }
  } else {
    if (['1', '2', '3', '4'].includes(e.key)) {
      rate(+e.key - 1);
    } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
      if (practiceMode === 'type' || practiceMode === 'listen') {
        e.preventDefault();
        const suggested = typeResult
          ? (typeResult.status === 'perfect' ? 2 : (typeResult.status === 'article_wrong' ? 1 : 0))
          : 2;
        rate(suggested);
      } else if (cardDehetGuess) {
        e.preventDefault();
        rate(cardDehetGuess === 'wrong' ? 0 : 2);
      }
    }
  }
  if (e.key === 'r' || e.key === 'R') { reporting = true; render(); $('#report-reason')?.focus(); }
});

// Mobile swipe gestures on flipped flashcards (left=Again, right=Good, up=Easy)
let touchStartX = 0, touchStartY = 0;
document.addEventListener('touchstart', e => {
  if (!flipped || tab !== 'study' || !e.target.closest('.card') || e.touches.length !== 1) return;
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!flipped || tab !== 'study' || !card || reporting || !touchStartX) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  touchStartX = 0; touchStartY = 0;
  if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    rate(dx < 0 ? 0 : 2);
  } else if (dy < -85 && Math.abs(dy) > Math.abs(dx) * 1.4) {
    rate(3);
  }
}, { passive: true });

document.addEventListener('mousemove', e => {
  const cardEl = e.target.closest('.card');
  if (!cardEl) return;
  const r = cardEl.getBoundingClientRect();
  cardEl.style.setProperty('--mx', `${e.clientX - r.left}px`);
  cardEl.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });

boot();
