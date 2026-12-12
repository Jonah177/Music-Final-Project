import { PROMPTS } from "@/data/prompts";
import { GENERATED_PROMPTS } from "@/data/generated-prompts";
import { TIER_ORDER } from "@/lib/scoring";

/*
The daily challenge: one question a day, the same for everyone, one try.

The question is picked from the date (the player's own calendar day, like
Wordle), so no server is needed: everyone's browser works out the same one.
Players compare by sharing a result line (see shareText).

The pool is every normal-mode written or generated question with a decent
answer list, sorted by id so the pick doesn't depend on file order.
Regenerating questions (`npm run songs`) can change future picks, never today's
for someone who already played (their result is saved).
*/

const FIRST_DAY = "2026-12-09"; // Daily #1
const MIN_ANSWERS = 20;

const POOL = [...PROMPTS, ...GENERATED_PROMPTS]
  .filter((prompt) => !prompt.extreme)
  .filter((prompt) => TIER_ORDER.reduce((sum, tier) => sum + prompt.answers[tier].length, 0) >= MIN_ANSWERS)
  .sort((a, b) => a.id.localeCompare(b.id));

// "2026-12-09" for the player's local date.
export function todayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dailyNumber(key) {
  const days = (Date.parse(`${key}T00:00:00Z`) - Date.parse(`${FIRST_DAY}T00:00:00Z`)) / 86400000;
  return Math.round(days) + 1;
}

// FNV-1a: a small, stable hash so neighbouring dates land far apart in the pool.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function dailyPrompt(key) {
  return POOL[hash(`tracklist:${key}`) % POOL.length];
}

// What the player pastes to friends. It doesn't give the answer away.
export function shareText({ number, question, tierLabel, points, seconds, url }) {
  const how = seconds ? ` · ${seconds}s` : "";
  return `Tracklist Daily #${number}\n${question}\n${tierLabel} · ${points} pts${how}\n${url}`;
}
