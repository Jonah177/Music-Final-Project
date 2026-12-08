/*
Live answer checking against Deezer's free public API (server-side only:
the browser can't call Deezer directly because of CORS).

Used for "Name a song/album by <artist>" prompts: when an answer isn't on the
hand-written list, we ask Deezer whether that artist really has a song or
album with that name, and score it by how popular it is.
*/
import popularity from "@/data/popularity.json";
import answerEras from "@/data/answer-eras.json";
import { TIER_ORDER, allowedTypos, editDistance, findMatch, squash } from "@/lib/scoring";

const API_URL = "https://api.deezer.com";
const TIMEOUT_MS = 4000;

// "Swimming Pools (Drank) - Extended Version" → "swimmingpools"
export function baseTitle(text) {
  return squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));
}

// Removes Deezer's version labels: "Song (Album Version) - Remastered 2011" → "Song".
// Parentheses that are part of the real title, like "Swimming Pools (Drank)", stay.
export function cleanTitle(title) {
  return title
    .replace(/ - .*$/, "")
    .replace(/\s*[([][^)\]]*\b(version|remaster(ed)?|edit|mix|live|feat\.?|ft\.?|with|deluxe|explicit|mono|stereo|bonus|demo|acoustic|edition)\b[^)\]]*[)\]]/gi, "")
    .trim();
}

function sameArtist(a, b) {
  const x = squash(a);
  const y = squash(b);
  return x === y || x.includes(y) || y.includes(x);
}

async function getJSON(pathAndQuery) {
  const response = await fetch(`${API_URL}${pathAndQuery}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 86400 }, // let Next cache identical Deezer requests for a day
  });
  if (!response.ok) throw new Error(`Deezer responded ${response.status}`);
  const body = await response.json();
  if (body.error) throw new Error(`Deezer error: ${body.error.message ?? body.error.code}`);
  return body;
}

async function search(kind, query) {
  const body = await getJSON(`/search/${kind}?${new URLSearchParams({ q: query, limit: "25" })}`);
  return body.data ?? [];
}

// Finds the best-matching song/album by the prompt's artist, or null.
async function findOnDeezer(kind, artist, typed) {
  const wanted = baseTitle(typed);
  if (wanted.length < 2) return null;

  const [strict, loose] = await Promise.all([
    search(kind, `artist:"${artist}" ${kind}:"${typed}"`),
    search(kind, `${artist} ${typed}`),
  ]);

  let best = null;
  const versions = [];
  for (const item of [...strict, ...loose]) {
    if (!sameArtist(item.artist.name, artist)) continue;
    const distance = editDistance(wanted, baseTitle(item.title));
    if (distance > allowedTypos(wanted.length)) continue;
    // Prefer the closest title, then the most popular version of it.
    const score = kind === "track" ? item.rank : 0;
    versions.push({ item, distance });
    if (!best || distance < best.distance || (distance === best.distance && score > best.score)) {
      best = { item, distance, score };
    }
  }
  if (!best) return null;

  // Every found version of the same title; the earliest release is the original.
  const sameTitle = versions
    .filter((version) => baseTitle(version.item.title) === baseTitle(best.item.title))
    .map((version) => version.item);
  const releaseYear = async () => {
    const years = [];
    for (const item of sameTitle.slice(0, 3)) {
      const details = await getJSON(`/${kind}/${item.id}`).catch(() => null);
      const year = Number(String(details?.release_date ?? "").slice(0, 4));
      if (year >= 1900) years.push(year);
    }
    return years.length > 0 ? Math.min(...years) : null;
  };

  if (kind === "track") {
    return { title: best.item.title, popularity: best.item.rank, releaseYear };
  }
  const details = await getJSON(`/album/${best.item.id}`);
  return { title: best.item.title, popularity: details.fans ?? 0, releaseYear };
}

function eraOfYear(year) {
  if (year < 1970) return "classic";
  return `${String(Math.floor(year / 10) * 10).slice(2)}s`;
}

/*
Tier cut-offs for a prompt, from the cached popularity of its listed answers
(data/popularity.json): the top quarter of scores is "common", and so on.
*/
function tierFor(prompt, score) {
  const { type, artist } = prompt.lookup;
  const scores = TIER_ORDER.flatMap((tier) => prompt.answers[tier])
    .map((entry) => popularity[`${type}|${artist}|${Array.isArray(entry) ? entry[0] : entry}`]?.popularity)
    .filter((value) => typeof value === "number")
    .sort((a, b) => b - a);

  if (scores.length < 4) return "obscure"; // no data to compare against: an unlisted pick is a deep cut
  const cut = (fraction) => scores[Math.floor(scores.length * fraction)];
  if (score >= cut(0.25)) return "common";
  if (score >= cut(0.5)) return "known";
  if (score >= cut(0.75)) return "rare";
  return "obscure";
}

/*
Checks an unlisted answer for a song/album prompt.
`roundEras` (optional) limits which eras count, when an era filter narrowed the round.
Returns { found: true, name, tier }, { found: true, outOfEra: true, name, year }
or { found: false }.
*/
export async function checkAnswerOnDeezer(prompt, answer, roundEras = null) {
  const { type, artist } = prompt.lookup ?? {};
  if (type !== "track" && type !== "album") return { found: false };

  const hit = await findOnDeezer(type, artist, answer.trim());
  if (!hit) return { found: false };

  // A badly misspelled answer might still be one of the listed ones.
  const name = cleanTitle(hit.title);
  const listed = findMatch(prompt, name);
  if (listed) {
    const eras = answerEras[prompt.id]?.[listed.name];
    if (roundEras && eras && !eras.some((era) => roundEras.includes(era))) {
      return { found: true, outOfEra: true, name: listed.name, year: await hit.releaseYear() };
    }
    return { found: true, name: listed.name, tier: listed.tier };
  }

  if (roundEras) {
    const year = await hit.releaseYear();
    if (year && !roundEras.includes(eraOfYear(year))) {
      return { found: true, outOfEra: true, name, year };
    }
  }
  return { found: true, name, tier: tierFor(prompt, hit.popularity) };
}
