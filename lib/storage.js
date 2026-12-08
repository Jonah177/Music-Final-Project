import { EMPTY_FILTERS, filtersKey, parseFilters } from "@/lib/filters";

const SCORES_KEY = "music-game:best-scores";
const FILTERS_KEY = "music-game:last-filters";

function readJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error(`Could not read ${key}`, error);
  }
  return fallback;
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key}`, error);
  }
}

// Best scores are kept separately for each filter combination.
export function getBestScore(filters) {
  const scores = readJSON(SCORES_KEY, {});
  return scores[filtersKey(filters)] ?? 0;
}

export function saveBestScore(filters, score) {
  const scores = readJSON(SCORES_KEY, {});
  scores[filtersKey(filters)] = score;
  writeJSON(SCORES_KEY, scores);
}

// The home page remembers the last filters you picked.
export function loadFilters() {
  const saved = readJSON(FILTERS_KEY, {});
  // Re-validate in case genres or eras were renamed since it was saved.
  const asParams = {};
  for (const key of Object.keys(EMPTY_FILTERS)) {
    asParams[key] = Array.isArray(saved[key]) ? saved[key].join(",") : "";
  }
  return parseFilters(asParams);
}

export function saveFilters(filters) {
  writeJSON(FILTERS_KEY, filters);
}
