// Self-contained FSRS-4.5 inspired adaptive spaced repetition scheduler (zero external deps).
// Ratings: 0 = Again, 1 = Hard, 2 = Good, 3 = Easy

const DAY_MS = 86400000;
const MIN_MS = 60000;

// Default FSRS-4.5 initial stabilities (days) for [Again, Hard, Good, Easy]
const INIT_S = [0.4, 1.0, 3.0, 7.5];
const INIT_D = [6.8, 5.8, 4.9, 3.8];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function retrievability(elapsedDays, stability) {
  if (stability <= 0 || elapsedDays <= 0) return 1;
  return Math.pow(1 + elapsedDays / (9 * stability), -1);
}

function stabilityToBox(stability) {
  if (stability < 1) return 0;
  if (stability < 3) return 1;
  if (stability < 7) return 2;
  if (stability < 14) return 3;
  if (stability < 30) return 4;
  if (stability < 60) return 5;
  return 6;
}

function formatInterval(ms) {
  const mins = Math.round(ms / MIN_MS);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(ms / DAY_MS);
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.round(days / 7)}w`;
  return `${Math.round(days / 30)}mo`;
}

/**
 * Compute next FSRS state for a given card and rating (0=Again, 1=Hard, 2=Good, 3=Easy).
 */
function scheduleCard(prev, rating, now = Date.now()) {
  const r = clamp(Number(rating) || 0, 0, 3);
  const isNew = !prev || !prev.reps || prev.stability <= 0;

  let stability;
  let difficulty;
  let reps = (prev?.reps || 0) + 1;
  let lapses = prev?.lapses || 0;
  let intervalMs;

  if (isNew) {
    stability = INIT_S[r];
    difficulty = INIT_D[r];
    if (r === 0) {
      lapses += 1;
      intervalMs = 10 * MIN_MS;
    } else {
      intervalMs = Math.round(stability * DAY_MS);
    }
  } else {
    const prevS = Math.max(0.4, prev.stability || 1);
    const prevD = clamp(prev.difficulty || 5.0, 1, 10);
    const elapsedDays = prev.last_review ? Math.max(0, (now - prev.last_review) / DAY_MS) : 1;
    const R = retrievability(elapsedDays, prevS);

    // Update difficulty with mean reversion toward 5.0
    const deltaD = [1.1, 0.45, -0.15, -0.65][r];
    difficulty = clamp(prevD + deltaD + 0.08 * (5.0 - prevD), 1, 10);

    if (r === 0) {
      // Lapse: shrink stability smoothly instead of wiping all memory
      lapses += 1;
      stability = clamp(0.45 * Math.pow(prevS, 0.5), 0.4, Math.max(0.5, prevS * 0.5));
      intervalMs = 10 * MIN_MS;
    } else {
      // Recall success: stability grows faster when harder to retrieve (desirable difficulty)
      const hardPenalty = r === 1 ? 0.65 : 1.0;
      const easyBonus = r === 3 ? 1.38 : 1.0;
      const dFactor = Math.max(0.15, (11 - difficulty) / 10);
      const gain = 1 + 1.85 * dFactor * Math.pow(prevS, -0.18) * (Math.exp(0.95 * (1 - R)) - 0.15) * hardPenalty * easyBonus;
      stability = clamp(prevS * Math.max(r === 1 ? 1.15 : 1.35, gain), 0.5, 365);
      intervalMs = Math.max(DAY_MS, Math.round(stability * DAY_MS));
    }
  }

  const box = r === 0 ? 0 : stabilityToBox(stability);
  const priority = r === 0 ? 2 : (r === 1 ? 2 : (r === 2 ? 1 : 0));

  return {
    stability: Number(stability.toFixed(2)),
    difficulty: Number(difficulty.toFixed(2)),
    reps,
    lapses,
    box,
    priority,
    due: now + intervalMs,
    intervalMs,
    intervalLabel: formatInterval(intervalMs),
  };
}

function previewIntervals(prev, now = Date.now()) {
  return [0, 1, 2, 3].map(r => scheduleCard(prev, r, now).intervalLabel);
}

module.exports = {
  scheduleCard,
  previewIntervals,
  formatInterval,
  stabilityToBox,
};
