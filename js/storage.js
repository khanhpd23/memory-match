const STORAGE_KEY = 'memory_stats';
const MUTE_KEY = 'memory_muted';
const DEFAULT_STATS = { gamesPlayed: 0, gamesWon: 0, currentStreak: 0, bestMoves: null };

export function loadStats() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...parsed };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {}
}

export function recordGameResult(outcome, moves) {
  const stats = loadStats();
  stats.gamesPlayed += 1;
  let isNewRecord = false;

  if (outcome === 'WIN') {
    stats.gamesWon += 1;
    stats.currentStreak += 1;
    if (stats.bestMoves === null || moves < stats.bestMoves) {
      stats.bestMoves = moves;
      isNewRecord = true;
    }
  } else {
    stats.currentStreak = 0;
  }

  saveStats(stats);
  return { stats, isNewRecord };
}

export function loadMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted) {
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {}
}
