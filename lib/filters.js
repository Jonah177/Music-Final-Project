import { GENRES, ERAS, PROMPTS } from "@/data/prompts";
import answerEras from "@/data/answer-eras.json";
import { TIER_ORDER } from "@/lib/scoring";

// A prompt narrowed down by an era filter must still have this many answers.
const MIN_ROUND_ANSWERS = 6;

/*
A filter has four lists of ids:
  genres / eras        → "only these" (empty means no restriction)
  notGenres / notEras  → "never these"

A prompt is kept when:
  - its genre is allowed (in `genres` if that's not empty, and not in `notGenres`)
  - at least one of its eras is allowed (same rule with `eras` / `notEras`)
*/
export const EMPTY_FILTERS = { genres: [], notGenres: [], eras: [], notEras: [] };

const KEYS = Object.keys(EMPTY_FILTERS);
const VALID_IDS = {
  genres: GENRES.map((genre) => genre.id),
  notGenres: GENRES.map((genre) => genre.id),
  eras: ERAS.map((era) => era.id),
  notEras: ERAS.map((era) => era.id),
};

function isAllowed(id, include, exclude) {
  if (exclude.includes(id)) return false;
  return include.length === 0 || include.includes(id);
}

export function matchesFilters(prompt, filters) {
  const genreOk = isAllowed(prompt.genre, filters.genres, filters.notGenres);
  const eraOk = prompt.eras.some((era) => isAllowed(era, filters.eras, filters.notEras));
  return genreOk && eraOk;
}

export function allowedEraIds(filters) {
  return ERAS.map((era) => era.id).filter((id) => isAllowed(id, filters.eras, filters.notEras));
}

// ["90s", "00s"] → "the '90s or 2000s"
export function eraPhrase(eraIds) {
  const words = ERAS.filter((era) => eraIds.includes(era.id)).map((era) =>
    era.id === "classic" ? "pre-'70s era" : era.label
  );
  const joined = words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}` : words[0];
  return `the ${joined}`;
}

/*
Turns a prompt into a playable round for these filters.

If the filters allow every era the prompt covers, the round is the prompt as-is.
If they only allow some (e.g. "'90s only" on a prompt tagged '80s–2010s), the
round only accepts answers from the allowed eras (data/answer-eras.json, made by
`npm run eras`), and its text says so: "… (active in the '90s)". Answers with no
era data are accepted either way.

Returns null if the prompt doesn't fit the filters at all, or has too few answers
left after narrowing. `round.base` is always the full, unfiltered prompt.
*/
export function buildRound(prompt, filters) {
  if (!matchesFilters(prompt, filters)) return null;

  const allowed = allowedEraIds(filters);
  const roundEras = prompt.eras.filter((era) => allowed.includes(era));
  if (roundEras.length === prompt.eras.length) {
    return { ...prompt, base: prompt, roundEras: null };
  }

  const tags = answerEras[prompt.id] ?? {};
  const fits = (entry) => {
    const eras = tags[Array.isArray(entry) ? entry[0] : entry];
    return !eras || eras.some((era) => roundEras.includes(era));
  };
  const answers = Object.fromEntries(TIER_ORDER.map((tier) => [tier, prompt.answers[tier].filter(fits)]));
  const count = TIER_ORDER.reduce((sum, tier) => sum + answers[tier].length, 0);
  if (count < MIN_ROUND_ANSWERS) return null;

  const isRelease = prompt.lookup?.type === "track" || prompt.lookup?.type === "album";
  const phrase = eraPhrase(roundEras);
  return {
    ...prompt,
    text: `${prompt.text} (${isRelease ? "released in" : "active in"} ${phrase})`,
    answers,
    base: prompt,
    roundEras,
    eraPhrase: phrase,
  };
}

// Every playable round for these filters.
export function getMatchingPrompts(filters) {
  return PROMPTS.map((prompt) => buildRound(prompt, filters)).filter(Boolean);
}

// Reads filters from URL search params, dropping unknown ids.
export function parseFilters(params) {
  const filters = {};
  for (const key of KEYS) {
    const raw = typeof params[key] === "string" ? params[key] : "";
    filters[key] = raw.split(",").filter((id) => VALID_IDS[key].includes(id));
  }
  return filters;
}

// Turns filters into a query string like "genres=rock,pop&notEras=20s".
export function filtersToQuery(filters) {
  const query = new URLSearchParams();
  for (const key of KEYS) {
    if (filters[key].length > 0) {
      query.set(key, filters[key].join(","));
    }
  }
  return query.toString().replace(/%2C/g, ",");
}

// A stable key for saving best scores per filter combination.
export function filtersKey(filters) {
  return KEYS.map((key) => [...filters[key]].sort().join("+")).join("|");
}

function labelsFor(ids, list) {
  return list.filter((item) => ids.includes(item.id)).map((item) => item.label);
}

// Human-readable summary, e.g. "Rock · Pop — '90s, 2000s — no Country".
export function describeFilters(filters) {
  const parts = [];
  const genres = labelsFor(filters.genres, GENRES);
  const eras = labelsFor(filters.eras, ERAS);
  const excluded = [...labelsFor(filters.notGenres, GENRES), ...labelsFor(filters.notEras, ERAS)];

  parts.push(genres.length > 0 ? genres.join(" · ") : "All genres");
  parts.push(eras.length > 0 ? eras.join(", ") : "all eras");
  if (excluded.length > 0) {
    parts.push(`no ${excluded.join(", ")}`);
  }
  return parts.join(" — ");
}
