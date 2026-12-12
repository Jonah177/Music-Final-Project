import { GENRES, ERAS, PROMPTS } from "@/data/prompts";
import answerEras from "@/data/answer-eras.json";
import { GENERIC_PROMPTS } from "@/lib/generic";
import { GENERATED_PROMPTS } from "@/data/generated-prompts";
import { TIER_ORDER } from "@/lib/scoring";

// A prompt narrowed down by an era filter must still have this many answers.
const MIN_ROUND_ANSWERS = 6;

/*
A filter has a mode, "normal" or "extreme", and two lists of ids:
  genres / eras  → the ones picked. Anything not picked is left out; picking
                   nothing means no restriction.

A prompt is kept when:
  - it belongs to the mode: Extreme plays only prompts marked `extreme: true`
    (a nationality or location narrows them down), Normal plays all the others
  - its genre is picked (or no genre is)
  - at least one of its eras is picked (or no era is)
*/
export const EMPTY_FILTERS = { mode: "normal", genres: [], eras: [] };

export const MODES = [
  { id: "normal", label: "Normal" },
  { id: "extreme", label: "Extreme", hint: "Narrower questions, double points" },
];

// Every point scored in Extreme mode counts double.
export function pointsMultiplier(filters) {
  return filters.mode === "extreme" ? 2 : 1;
}

const KEYS = ["genres", "eras"];
const VALID_IDS = {
  genres: GENRES.map((genre) => genre.id),
  eras: ERAS.map((era) => era.id),
};

function isAllowed(id, picked) {
  return picked.length === 0 || picked.includes(id);
}

export function matchesFilters(prompt, filters) {
  if (Boolean(prompt.extreme) !== (filters.mode === "extreme")) return false;
  const genreOk = isAllowed(prompt.genre, filters.genres);
  const eraOk = prompt.eras.some((era) => isAllowed(era, filters.eras));
  return genreOk && eraOk;
}

export function allowedEraIds(filters) {
  return ERAS.map((era) => era.id).filter((id) => isAllowed(id, filters.eras));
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
  // "An artist Drake has a song with": when the collaborator was active says
  // nothing about when the song came out, so these rounds are never narrowed.
  if (roundEras.length === prompt.eras.length || prompt.lookup?.type === "collab") {
    return { ...prompt, base: prompt, roundEras: null };
  }

  // No era data for this prompt yet (added since `npm run eras` last ran): it
  // can't be narrowed safely, so it sits out era-filtered games.
  const tags = prompt.answerEras ?? answerEras[prompt.id];
  if (!tags) return null;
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

// Every playable round for these filters, generic filler questions included
// (they're marked `generic`).
export function getMatchingPrompts(filters) {
  return [...PROMPTS, ...GENERATED_PROMPTS, ...GENERIC_PROMPTS].map((prompt) => buildRound(prompt, filters)).filter(Boolean);
}

// Reads filters from URL search params, dropping unknown ids.
export function parseFilters(params) {
  const filters = { mode: params.mode === "extreme" ? "extreme" : "normal" };
  for (const key of KEYS) {
    const raw = typeof params[key] === "string" ? params[key] : "";
    filters[key] = raw.split(",").filter((id) => VALID_IDS[key].includes(id));
  }
  return filters;
}

// Turns filters into a query string like "mode=extreme&genres=rock,pop&eras=90s".
export function filtersToQuery(filters) {
  const query = new URLSearchParams();
  if (filters.mode === "extreme") query.set("mode", "extreme");
  for (const key of KEYS) {
    if (filters[key].length > 0) {
      query.set(key, filters[key].join(","));
    }
  }
  return query.toString().replace(/%2C/g, ",");
}

// A stable key for saving best scores per filter combination.
export function filtersKey(filters) {
  const key = KEYS.map((key) => [...filters[key]].sort().join("+")).join("|");
  return filters.mode === "extreme" ? `extreme|${key}` : key;
}

// True when nothing is picked: Normal mode, no genres or eras.
export function isDefaultFilters(filters) {
  return filters.mode !== "extreme" && KEYS.every((key) => filters[key].length === 0);
}

function labelsFor(ids, list) {
  return list.filter((item) => ids.includes(item.id)).map((item) => item.label);
}

// Human-readable summary, e.g. "Rock · Pop — '90s, 2000s".
export function describeFilters(filters) {
  const parts = filters.mode === "extreme" ? ["Extreme"] : [];
  const genres = labelsFor(filters.genres, GENRES);
  const eras = labelsFor(filters.eras, ERAS);

  parts.push(genres.length > 0 ? genres.join(" · ") : "All genres");
  parts.push(eras.length > 0 ? eras.join(", ") : "all eras");
  return parts.join(" — ");
}
