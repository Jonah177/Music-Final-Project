import answerPopularity from "@/data/answer-popularity.json";

// The four tiers answers are listed under in data/prompts.js, most common first.
export const TIER_ORDER = ["common", "known", "rare", "obscure"];

/*
Every tier a result can land in, most common first. "pull" (shown as
"Day One") is not a list of its own: it is the single rarest answer of each
question, which is the last entry of its most niche tier.
*/
export const RESULT_TIERS = [...TIER_ORDER, "pull"];

export const TIER_LABELS = {
  common: "Radio Hit",
  known: "Playlist Pick",
  rare: "Daily Listener",
  obscure: "Megafan",
  pull: "Day One",
  miss: "Missed",
};

export const TIER_POINTS = {
  common: 25,
  known: 50,
  rare: 75,
  obscure: 100,
  pull: 150,
  miss: 0,
};

// Answering quickly earns up to this many extra points: the full bonus
// within the first few seconds, then less the longer you take.
export const MAX_SPEED_BONUS = 50;
const SPEED_GRACE_SECONDS = 3;
const SPEED_HALF_LIFE_SECONDS = 8; // after the grace period the bonus halves every 8 seconds

export const MAX_POINTS_PER_ROUND = TIER_POINTS.pull + MAX_SPEED_BONUS;

export function speedBonus(secondsTaken, roundSeconds) {
  if (secondsTaken <= SPEED_GRACE_SECONDS) return MAX_SPEED_BONUS;
  if (secondsTaken >= roundSeconds) return 0;
  const halvings = (secondsTaken - SPEED_GRACE_SECONDS) / SPEED_HALF_LIFE_SECONDS;
  return Math.round(MAX_SPEED_BONUS * Math.pow(0.5, halvings));
}

/*
Turns any text into a comparable form:
"André 3000" → "andre 3000", "Brooks & Dunn" → "brooks and dunn",
"The Strokes" → "strokes", "Ca$h Out" → "cash out".
*/
export function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/[&+]/g, " and ")
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "");
}

// Same as normalize, with spaces removed so "lilbaby" matches "Lil Baby".
export function squash(text) {
  return normalize(text).replace(/ /g, "");
}

// Every way a single answer entry can be written.
function variantsOf(entry) {
  const names = Array.isArray(entry) ? entry : [entry];
  const variants = new Set();
  for (const name of names) {
    variants.add(squash(name));
    // "Single Ladies (Put a Ring on It)" also accepts "Single Ladies".
    const withoutParens = name.replace(/\([^)]*\)/g, "").trim();
    if (withoutParens && withoutParens !== name) {
      variants.add(squash(withoutParens));
    }
  }
  variants.delete("");
  return { name: names[0], variants: [...variants] };
}

/*
Optimal string alignment distance: insertions, deletions, substitutions
and swapping two neighbouring letters each cost 1.
*/
export function editDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i++) d[i][0] = i;
  for (let j = 0; j < cols; j++) d[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/*
How many typos we forgive, based on the length of the correct answer.
Short names must be exact ("Joe", "112", "Tad"), otherwise almost anything
would match them. This is deliberately stricter than "anything close".
*/
export function allowedTypos(length) {
  if (length <= 4) return 0;
  if (length <= 7) return 1;
  if (length <= 11) return 2;
  return 3;
}

/*
Finds the answer the player meant. Exact matches always win. Otherwise the
closest answer within the typo allowance wins; on a tie we pick the more
common answer, so a misspelling never earns more than the player could
have meant.
Returns { tier, name, exact } or null.
*/
export function findMatch(prompt, answer) {
  const typed = squash(answer);
  if (typed === "") {
    return null;
  }

  let best = null;

  for (const tier of TIER_ORDER) {
    for (const entry of prompt.answers[tier]) {
      const { name, variants } = variantsOf(entry);

      for (const variant of variants) {
        if (variant === typed) {
          return { tier, name, exact: true };
        }

        if (Math.abs(variant.length - typed.length) > allowedTypos(variant.length)) {
          continue;
        }

        const distance = editDistance(typed, variant);
        if (distance <= allowedTypos(variant.length) && (best === null || distance < best.distance)) {
          best = { tier, name, exact: false, distance };
        }
      }
    }
  }

  if (best === null) {
    return null;
  }
  return { tier: best.tier, name: best.name, exact: false };
}

/*
Day One: the single rarest answer of a prompt (or of an era-narrowed
round). It's the least popular answer on Deezer within the most niche tier
that has answers. Answers Deezer doesn't know are skipped, unless no answer in
that tier has data, in which case the tier's last entry is used.
*/
export function rarestAnswer(prompt) {
  // Generated prompts carry their own Deezer numbers.
  const scores = prompt.popularity ?? answerPopularity[prompt.base?.id ?? prompt.id] ?? {};
  for (const tier of [...TIER_ORDER].reverse()) {
    const names = prompt.answers[tier].map((entry) => (Array.isArray(entry) ? entry[0] : entry));
    if (names.length === 0) continue;
    const known = names.filter((name) => scores[name] > 0);
    if (known.length === 0) return names[names.length - 1];
    return known.reduce((a, b) => (scores[b] < scores[a] ? b : a));
  }
  return null;
}

export function scoreAnswer(prompt, answer) {
  const match = findMatch(prompt, answer);
  let tier = match ? match.tier : "miss";
  if (match && match.name === rarestAnswer(prompt)) tier = "pull";

  return {
    promptId: prompt.id,
    question: prompt.text,
    answer: answer.trim(),
    matchedName: match ? match.name : null,
    corrected: match ? !match.exact : false,
    tier,
    points: TIER_POINTS[tier],
  };
}
