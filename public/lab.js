// Woordjes V2 — Browser Dutch Audio (Web Speech API), Dutch Lab Drills, and Activity Heatmap
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

  // ---------- Browser Dutch TTS ----------
  let nlVoice = null;
  function pickDutchVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    nlVoice = voices.find(v => /^nl[-_]NL/i.test(v.lang)) || voices.find(v => /^nl/i.test(v.lang)) || null;
    return nlVoice;
  }
  if ('speechSynthesis' in window) {
    pickDutchVoice();
    window.speechSynthesis.onvoiceschanged = pickDutchVoice;
  }

  function speakDutch(text, slow = false) {
    if (!text || !('speechSynthesis' in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'nl-NL';
      u.rate = slow ? 0.68 : 0.96;
      const v = nlVoice || pickDutchVoice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
      return true;
    } catch {
      return false;
    }
  }

  // ---------- Activity Heatmap (26 weeks / 182 days) ----------
  function heatmapHtml(rows = [], selectedDay = '') {
    const byDay = new Map(rows.map(r => [r.day, r]));
    const today = new Date();
    const cells = [];
    for (let i = 181; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const r = byDay.get(iso);
      const revs = r?.reviews || 0;
      const lvl = revs === 0 ? 0 : (r.goalMet ? 4 : (revs >= 25 ? 3 : (revs >= 10 ? 2 : 1)));
      const sel = selectedDay === iso ? 'hm-sel' : '';
      const title = r ? `${iso}: ${revs} reviews (+${r.newWords || 0} new)${r.goalMet ? ' ✓ Goal met' : ''}` : `${iso}: No activity`;
      cells.push(`<button type="button" class="hm-cell hm-${lvl} ${sel}" data-act="inspect-day" data-day="${iso}" title="${esc(title)}" aria-label="${esc(title)}"></button>`);
    }
    return `
      <div class="heatmap-wrap">
        <div class="heatmap-grid">${cells.join('')}</div>
        <div class="heatmap-legend muted small">
          <span>Less</span>
          <i class="hm-cell hm-0"></i><i class="hm-cell hm-1"></i><i class="hm-cell hm-2"></i><i class="hm-cell hm-3"></i><i class="hm-cell hm-4"></i>
          <span>More / Goal ✓</span>
        </div>
      </div>`;
  }

  // ---------- Dutch Lab State ----------
  const state = {
    loaded: false,
    sub: localStorage.labSub || 'verbs', // 'verbs' | 'sentences' | 'match' | 'traps'
    verbs: [],
    sentences: [],
    confusables: [],
    // Verb drill
    verbIdx: 0,
    verbTense: 'presens', // 'presens' | 'imperfectum' | 'perfectum'
    verbPronoun: 'ik',
    verbInput: '',
    verbResult: null,
    // Sentence builder
    sentIdx: 0,
    sentPool: [],
    sentPicked: [],
    sentResult: null,
    // Match blitz
    matchRunning: false,
    matchTimeLeft: 60,
    matchTimer: null,
    matchScore: 0,
    matchCombo: 0,
    matchPairs: [], // [{ id, nl, en, matched }]
    matchLeft: [],
    matchRight: [],
    matchSelLeft: null,
    matchSelRight: null,
    matchWrongPair: null,
    matchDone: false,
    // Traps
    trapRevealed: {},
  };

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function setupVerbRound() {
    if (!state.verbs.length) return;
    state.verbIdx = Math.floor(Math.random() * state.verbs.length);
    const tenses = ['presens', 'imperfectum', 'perfectum'];
    state.verbTense = tenses[Math.floor(Math.random() * tenses.length)];
    const pronouns = state.verbTense === 'presens' ? ['ik', 'jij', 'wij'] : ['ik', 'wij'];
    state.verbPronoun = pronouns[Math.floor(Math.random() * pronouns.length)];
    state.verbInput = '';
    state.verbResult = null;
  }

  function expectedVerbAnswer(v, tense, pronoun) {
    if (tense === 'presens') return v[pronoun];
    if (tense === 'imperfectum') return pronoun === 'wij' ? v.impPl : v.impSg;
    // perfectum
    const auxForm = v.aux === 'zijn'
      ? (pronoun === 'wij' ? 'zijn' : 'ben')
      : (pronoun === 'wij' ? 'hebben' : 'heb');
    return `${auxForm} ${v.pp}`;
  }

  function setupSentenceRound(idx) {
    if (!state.sentences.length) return;
    state.sentIdx = idx !== undefined ? idx % state.sentences.length : Math.floor(Math.random() * state.sentences.length);
    const s = state.sentences[state.sentIdx];
    state.sentPool = shuffle(s.tokens.map((tok, i) => ({ i, tok })));
    state.sentPicked = [];
    state.sentResult = null;
  }

  async function startMatchBlitz(api, onUpdate, onAward) {
    clearInterval(state.matchTimer);
    state.matchRunning = true;
    state.matchDone = false;
    state.matchTimeLeft = 60;
    state.matchScore = 0;
    state.matchCombo = 0;
    state.matchSelLeft = null;
    state.matchSelRight = null;
    state.matchWrongPair = null;
    await loadMatchBoard(api);
    onUpdate();
    state.matchTimer = setInterval(() => {
      state.matchTimeLeft--;
      if (state.matchTimeLeft <= 0) {
        clearInterval(state.matchTimer);
        state.matchRunning = false;
        state.matchDone = true;
        if (state.matchScore > 0) onAward(Math.min(25, Math.max(5, Math.round(state.matchScore / 15))));
      }
      onUpdate();
    }, 1000);
  }

  async function loadMatchBoard(api) {
    const cards = await api('cards?limit=6&mode=free&track=random').catch(() => []);
    const pairs = cards.slice(0, 6).map(c => ({
      id: c.id,
      nl: c.article ? `${c.article} ${c.word}` : c.word,
      en: (c.glosses[0] || '').split(';')[0].trim(),
      matched: false,
    }));
    state.matchPairs = pairs;
    state.matchLeft = shuffle(pairs.map(p => ({ id: p.id, text: p.nl })));
    state.matchRight = shuffle(pairs.map(p => ({ id: p.id, text: p.en })));
    state.matchSelLeft = null;
    state.matchSelRight = null;
  }

  async function ensureLoaded(api) {
    if (state.loaded) return;
    const data = await api('lab');
    state.verbs = data.verbs || [];
    state.sentences = data.sentences || [];
    state.confusables = data.confusables || [];
    state.loaded = true;
    setupVerbRound();
    setupSentenceRound(0);
  }

  function renderLabHtml() {
    const subNav = `
      <div class="lab-tabs segmented full" role="tablist">
        <button type="button" class="${state.sub === 'verbs' ? 'active' : ''}" data-act="lab-sub" data-sub="verbs">⚡ Verbs</button>
        <button type="button" class="${state.sub === 'sentences' ? 'active' : ''}" data-act="lab-sub" data-sub="sentences">🧩 Word Order</button>
        <button type="button" class="${state.sub === 'match' ? 'active' : ''}" data-act="lab-sub" data-sub="match">🔥 Match 60s</button>
        <button type="button" class="${state.sub === 'traps' ? 'active' : ''}" data-act="lab-sub" data-sub="traps">⚠️ Traps</button>
      </div>`;

    if (!state.loaded) {
      return `<section class="panel">${subNav}<p class="muted" style="margin-top:14px;">Loading Dutch Lab…</p></section>`;
    }

    let body = '';
    if (state.sub === 'verbs') {
      const v = state.verbs[state.verbIdx];
      if (v) {
        const expected = expectedVerbAnswer(v, state.verbTense, state.verbPronoun);
        const tenseLabel = { presens: 'Present (Presens)', imperfectum: 'Simple Past (Imperfectum)', perfectum: 'Perfect Tense (hebben/zijn + pp)' }[state.verbTense];
        body = `
          <div class="lab-card">
            <div class="badges">
              <span class="pill level-badge level-${esc(v.level)}">${esc(v.level)}</span>
              <span class="pill">${esc(v.type)}</span>
              <span class="pill stage-pill">${esc(tenseLabel)}</span>
            </div>
            <div class="lab-hero">
              <div class="word">${esc(v.inf)} <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(v.inf)}" title="Listen">🔊</button></div>
              <div class="muted">${esc(v.en)}</div>
            </div>
            <form id="lab-verb-form" class="type-form">
              <div class="type-input-row">
                <span class="pronoun-chip">${esc(state.verbPronoun)}</span>
                <input id="lab-verb-input" type="text" value="${esc(state.verbInput)}" placeholder="${state.verbTense === 'perfectum' ? 'e.g. heb gewerkt…' : 'Type conjugated form…'}" autocomplete="off" autocapitalize="none" spellcheck="false" ${state.verbResult ? 'readonly' : ''}>
              </div>
              ${!state.verbResult ? `
                <div class="row-actions center-actions">
                  <button type="submit" class="primary">Check Answer</button>
                  <button type="button" data-act="lab-verb-reveal">Show Answer</button>
                </div>` : `
                <div class="type-feedback ${state.verbResult.ok ? 'ok' : 'bad'}">
                  ${state.verbResult.ok ? '✓ Perfect!' : `✗ Answer:`} <b>${esc(state.verbPronoun)} ${esc(expected)}</b>
                  <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(state.verbPronoun + ' ' + expected)}">🔊</button>
                </div>
                <div class="rule-callout">💡 ${esc(v.tip)}</div>
                <div class="verb-table">
                  <div><small>Presens</small><b>ik ${esc(v.ik)} · jij ${esc(v.jij)} · wij ${esc(v.wij)}</b></div>
                  <div><small>Imperfectum</small><b>${esc(v.impSg)} / ${esc(v.impPl)}</b></div>
                  <div><small>Perfectum</small><b>${esc(v.aux)} + ${esc(v.pp)}</b></div>
                </div>
                <div class="row-actions center-actions">
                  <button type="button" class="primary" data-act="lab-verb-next">Next Verb →</button>
                </div>`}
            </form>
          </div>`;
      }
    } else if (state.sub === 'sentences') {
      const s = state.sentences[state.sentIdx];
      if (s) {
        const pickedIndices = new Set(state.sentPicked.map(x => x.i));
        body = `
          <div class="lab-card">
            <div class="badges">
              <span class="pill level-badge level-${esc(s.level)}">${esc(s.level)}</span>
              <span class="pill stage-pill">${esc(s.rule)}</span>
            </div>
            <div class="lab-hero">
              <div class="tr">${esc(s.en)}</div>
              <div class="muted small">Tap the Dutch tiles in the correct word order</div>
            </div>
            <div class="sentence-dropzone">
              ${state.sentPicked.length
                ? state.sentPicked.map((item, pos) => `<button type="button" class="word-tile placed" data-act="lab-sent-unpick" data-pos="${pos}">${esc(item.tok)}</button>`).join('')
                : '<span class="muted small">Tap tiles below to build the Dutch sentence…</span>'}
            </div>
            <div class="sentence-pool">
              ${state.sentPool.map(item => `<button type="button" class="word-tile ${pickedIndices.has(item.i) ? 'used' : ''}" data-act="lab-sent-pick" data-idx="${item.i}" ${pickedIndices.has(item.i) ? 'disabled' : ''}>${esc(item.tok)}</button>`).join('')}
            </div>
            ${!state.sentResult ? `
              <div class="row-actions center-actions">
                <button type="button" class="primary" data-act="lab-sent-check" ${state.sentPicked.length < s.tokens.length ? 'disabled' : ''}>Check Order</button>
                <button type="button" data-act="lab-sent-clear">Clear</button>
                <button type="button" data-act="lab-sent-next">Skip</button>
              </div>` : `
              <div class="type-feedback ${state.sentResult.ok ? 'ok' : 'bad'}">
                ${state.sentResult.ok ? '✓ Correct word order!' : '✗ Correct order:'} <b>${esc(s.tokens.join(' '))}</b>
                <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(s.tokens.join(' '))}">🔊</button>
              </div>
              <div class="rule-callout">💡 ${esc(s.tip)}</div>
              <div class="row-actions center-actions">
                <button type="button" class="primary" data-act="lab-sent-next">Next Sentence →</button>
              </div>`}
          </div>`;
      }
    } else if (state.sub === 'match') {
      if (!state.matchRunning && !state.matchDone) {
        body = `
          <div class="lab-card" style="text-align:center;">
            <h3>🔥 60-Second Dutch Match Blitz</h3>
            <p class="muted">Match Dutch words with their English translations as fast as you can. Build combos for bonus XP!</p>
            <div class="row-actions center-actions">
              <button type="button" class="primary" data-act="lab-match-start">▶ Start 60s Blitz</button>
            </div>
          </div>`;
      } else if (state.matchDone) {
        body = `
          <div class="lab-card" style="text-align:center;">
            <h2>🏁 Time’s Up!</h2>
            <div class="word" style="color:var(--accent);">${state.matchScore} pts</div>
            <p class="muted">Great speed recall! Bonus XP added to your account score.</p>
            <div class="row-actions center-actions">
              <button type="button" class="primary" data-act="lab-match-start">↺ Play Again</button>
            </div>
          </div>`;
      } else {
        const matchedIds = new Set(state.matchPairs.filter(p => p.matched).map(p => p.id));
        body = `
          <div class="lab-card">
            <div class="match-hud">
              <span class="mini-kpi">⏱️ ${state.matchTimeLeft}s</span>
              <span class="mini-kpi">⭐ ${state.matchScore} pts</span>
              <span class="mini-kpi">🔥 ×${Math.max(1, state.matchCombo)}</span>
            </div>
            <div class="match-grid">
              <div class="match-col">
                ${state.matchLeft.map(item => `
                  <button type="button" class="match-tile ${matchedIds.has(item.id) ? 'matched' : ''} ${state.matchSelLeft === item.id ? 'selected' : ''} ${state.matchWrongPair?.[0] === item.id ? 'wrong' : ''}"
                    data-act="lab-match-left" data-id="${item.id}" ${matchedIds.has(item.id) ? 'disabled' : ''}>${esc(item.text)}</button>
                `).join('')}
              </div>
              <div class="match-col">
                ${state.matchRight.map(item => `
                  <button type="button" class="match-tile ${matchedIds.has(item.id) ? 'matched' : ''} ${state.matchSelRight === item.id ? 'selected' : ''} ${state.matchWrongPair?.[1] === item.id ? 'wrong' : ''}"
                    data-act="lab-match-right" data-id="${item.id}" ${matchedIds.has(item.id) ? 'disabled' : ''}>${esc(item.text)}</button>
                `).join('')}
              </div>
            </div>
          </div>`;
      }
    } else if (state.sub === 'traps') {
      body = `
        <div class="traps-grid">
          ${state.confusables.map((c, idx) => {
            const open = !!state.trapRevealed[idx];
            return `<div class="trap-card ${open ? 'open' : ''}" data-act="lab-trap-toggle" data-idx="${idx}">
              <div class="trap-head">
                <strong>${esc(c.term)}</strong>
                <span class="pill level-badge level-${esc(c.level)}">${esc(c.level)}</span>
              </div>
              <div class="muted small">⚠️ ${esc(c.trap)}</div>
              ${open ? `
                <div class="trap-body reveal-anim">
                  <div><b>Truth:</b> ${esc(c.truth)}</div>
                  <div class="muted small" style="margin-top:4px;"><i>${esc(c.ex)}</i> <button type="button" class="icon audio-btn" data-act="speak" data-text="${esc(c.ex)}">🔊</button></div>
                </div>` : `<div class="small" style="color:var(--accent);font-weight:600;">Tap to reveal →</div>`}
            </div>`;
          }).join('')}
        </div>`;
    }

    return `<section class="panel lab-shell">
      <div class="panel-head wrap-head">
        <h2>🧪 Dutch Lab</h2>
        <span class="muted small">Interactive grammar, listening &amp; speed recall</span>
      </div>
      ${subNav}
      ${body}
    </section>`;
  }

  async function handleAction(act, el, { api, onUpdate, onAward }) {
    if (act === 'lab-sub') {
      state.sub = localStorage.labSub = el.dataset.sub || 'verbs';
      if (state.sub !== 'match' && state.matchTimer) {
        clearInterval(state.matchTimer);
        state.matchRunning = false;
      }
      onUpdate();
      return true;
    }
    if (act === 'lab-verb-reveal') {
      state.verbResult = { ok: false };
      onUpdate();
      return true;
    }
    if (act === 'lab-verb-next') {
      setupVerbRound();
      onUpdate();
      setTimeout(() => document.getElementById('lab-verb-input')?.focus(), 10);
      return true;
    }
    if (act === 'lab-sent-pick') {
      const idx = Number(el.dataset.idx);
      const item = state.sentPool.find(x => x.i === idx);
      if (item && !state.sentPicked.some(x => x.i === idx)) {
        state.sentPicked.push(item);
        onUpdate();
      }
      return true;
    }
    if (act === 'lab-sent-unpick') {
      const pos = Number(el.dataset.pos);
      if (Number.isInteger(pos)) {
        state.sentPicked.splice(pos, 1);
        onUpdate();
      }
      return true;
    }
    if (act === 'lab-sent-clear') {
      state.sentPicked = [];
      state.sentResult = null;
      onUpdate();
      return true;
    }
    if (act === 'lab-sent-check') {
      const s = state.sentences[state.sentIdx];
      const built = state.sentPicked.map(x => x.tok).join(' ');
      const ok = norm(built) === norm(s.tokens.join(' '));
      state.sentResult = { ok };
      if (ok) {
        speakDutch(s.tokens.join(' '));
        onAward(10);
      }
      onUpdate();
      return true;
    }
    if (act === 'lab-sent-next') {
      setupSentenceRound((state.sentIdx + 1) % Math.max(1, state.sentences.length));
      onUpdate();
      return true;
    }
    if (act === 'lab-match-start') {
      await startMatchBlitz(api, onUpdate, onAward);
      return true;
    }
    if (act === 'lab-match-left' || act === 'lab-match-right') {
      const id = Number(el.dataset.id);
      if (act === 'lab-match-left') state.matchSelLeft = id;
      else state.matchSelRight = id;
      if (state.matchSelLeft !== null && state.matchSelRight !== null) {
        if (state.matchSelLeft === state.matchSelRight) {
          const p = state.matchPairs.find(x => x.id === state.matchSelLeft);
          if (p) {
            p.matched = true;
            speakDutch(p.nl);
          }
          state.matchCombo++;
          state.matchScore += 10 * Math.min(5, state.matchCombo);
          state.matchSelLeft = null;
          state.matchSelRight = null;
          state.matchWrongPair = null;
          if (state.matchPairs.every(x => x.matched)) {
            await loadMatchBoard(api);
          }
        } else {
          state.matchCombo = 0;
          state.matchWrongPair = [state.matchSelLeft, state.matchSelRight];
          state.matchSelLeft = null;
          state.matchSelRight = null;
          setTimeout(() => { state.matchWrongPair = null; onUpdate(); }, 450);
        }
      }
      onUpdate();
      return true;
    }
    if (act === 'lab-trap-toggle') {
      const idx = Number(el.dataset.idx);
      state.trapRevealed[idx] = !state.trapRevealed[idx];
      onUpdate();
      return true;
    }
    return false;
  }

  function handleVerbSubmit(onUpdate, onAward) {
    const v = state.verbs[state.verbIdx];
    if (!v || state.verbResult) return;
    const inp = document.getElementById('lab-verb-input');
    const typed = norm(inp ? inp.value : state.verbInput);
    state.verbInput = typed;
    const expected = norm(expectedVerbAnswer(v, state.verbTense, state.verbPronoun));
    const ok = typed === expected || typed === norm(`${state.verbPronoun} ${expected}`);
    state.verbResult = { ok };
    if (ok) {
      speakDutch(`${state.verbPronoun} ${expected}`);
      onAward(5);
    }
    onUpdate();
  }

  window.WoordjesLab = {
    state,
    speakDutch,
    heatmapHtml,
    ensureLoaded,
    renderLabHtml,
    handleAction,
    handleVerbSubmit,
  };
})();
