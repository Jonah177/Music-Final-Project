const STORAGE_KEY = "music-game:best-scores";

function getGenreKey(genreIds) {
  return [...genreIds].sort().join("+");
}

function readAllScores() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error("Could not read saved scores", error);
  }
  return {};
}

export function getBestScore(genreIds) {
  const scores = readAllScores();
  const best = scores[getGenreKey(genreIds)];
  if (best === undefined) {
    return 0;
  }
  return best;
}

export function saveBestScore(genreIds, score) {
  const scores = readAllScores();
  scores[getGenreKey(genreIds)] = score;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch (error) {
    console.error("Could not save score", error);
  }
}
