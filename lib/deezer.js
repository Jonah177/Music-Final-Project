/*
Live answer checking against Deezer's free public API (server-side only:
the browser can't call Deezer directly because of CORS).

Used for "Name a song/album by <artist>" prompts: when an answer isn't on the
hand-written list, we ask Deezer whether that artist really has a song or
album with that name, and score it by how popular it is.

Also used for "Name an artist <artist> has a song with" (lookup type "collab"):
we look for a Deezer track whose credits list both artists.
*/
import popularity from "@/data/popularity.json";
import answerEras from "@/data/answer-eras.json";
import { TIER_ORDER, allowedTypos, editDistance, findMatch, squash } from "@/lib/scoring";
import { albumYear, artistYears, songYear } from "@/lib/musicbrainz";
import { cached, createStore } from "@/lib/cache";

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

// Deezer responses, kept for a day (see lib/cache.js). Errors aren't kept.
const responses = createStore({ maxEntries: 20000 });

// `fresh`: skip the cache (preview links expire after ~30 minutes).
async function getJSON(pathAndQuery, { fresh = false } = {}) {
  const load = async () => {
    const response = await fetch(`${API_URL}${pathAndQuery}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (!response.ok) throw new Error(`Deezer responded ${response.status}`);
    const body = await response.json();
    if (body.error) throw new Error(`Deezer error: ${body.error.message ?? body.error.code}`);
    return body;
  };
  return fresh ? load() : cached(responses, pathAndQuery, load);
}

async function search(kind, query, options) {
  const body = await getJSON(`/search/${kind}?${new URLSearchParams({ q: query, limit: "25" })}`, options);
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
  /*
  The year of the earliest version found (up to 6, looked up at once). For songs
  this uses the album's release date: a track's own date on Deezer is when it
  went up digitally ('Till I Collapse says 2007; The Eminem Show says 2002).
  */
  const releaseYear = async () => {
    const albumIds = [...new Set(sameTitle.map((item) => (kind === "track" ? item.album?.id : item.id)).filter(Boolean))];
    const details = await Promise.all(albumIds.slice(0, 6).map((id) => getJSON(`/album/${id}`).catch(() => null)));
    const years = details
      .map((detail) => Number(String(detail?.release_date ?? "").slice(0, 4)))
      .filter((year) => year >= 1900);
    return years.length > 0 ? Math.min(...years) : null;
  };

  if (kind === "track") {
    return { title: best.item.title, popularity: best.item.rank, releaseYear };
  }
  const details = await getJSON(`/album/${best.item.id}`);
  return { title: best.item.title, popularity: details.fans ?? 0, releaseYear };
}

const ERA_ORDER = ["classic", "70s", "80s", "90s", "00s", "10s", "20s"];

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
  const keyOf = (name) => (type === "collab" ? `artist|${name}` : `${type}|${artist}|${name}`);
  const scores = TIER_ORDER.flatMap((tier) => prompt.answers[tier])
    .map((entry) => {
      const name = Array.isArray(entry) ? entry[0] : entry;
      return prompt.popularity ? prompt.popularity[name] : popularity[keyOf(name)]?.popularity;
    })
    .filter((value) => typeof value === "number")
    .sort((a, b) => b - a);

  if (scores.length < 4) return "obscure"; // no data to compare against: an unlisted pick counts as Megafan
  const cut = (fraction) => scores[Math.floor(scores.length * fraction)];
  if (score >= cut(0.25)) return "common";
  if (score >= cut(0.5)) return "known";
  if (score >= cut(0.75)) return "rare";
  return "obscure";
}

/*
Checks an answer against Deezer. Song, album and collaborator prompts send
every guess here: Deezer decides whether the answer exists and, for songs and
albums, when it came out. The prompt's list only supplies the tier for answers
it includes; anything else is tiered by its Deezer popularity.
`roundEras` (optional) limits which eras count, when an era filter narrowed the round.
Returns { found: true, name, tier, listed }, { found: true, outOfEra: true, name, year }
or { found: false }.
*/
/*
"Name an artist Drake has a song with": finds a track credited to both the
prompt's artist and (allowing typos) the typed name. Returns the collaborator
as Deezer spells it, with their fan count, or null.
*/
async function findCollaborator(artist, typed) {
  const wanted = squash(typed);
  if (wanted.length < 2) return null;

  const [a, b] = await Promise.all([search("track", `${artist} ${typed}`), search("track", `${typed} ${artist}`)]);
  const seen = new Set();
  const candidates = [...a, ...b]
    .filter((item) => !seen.has(item.id) && seen.add(item.id))
    .filter((item) => sameArtist(item.artist.name, artist) || editDistance(wanted, squash(item.artist.name)) <= allowedTypos(wanted.length))
    .slice(0, 6);

  const tracks = await Promise.all(candidates.map((item) => getJSON(`/track/${item.id}`).catch(() => null)));
  for (const track of tracks) {
    const credits = track?.contributors ?? [];
    if (!credits.some((credit) => sameArtist(credit.name, artist))) continue;
    const partner = credits.find(
      (credit) => !sameArtist(credit.name, artist) && editDistance(wanted, squash(credit.name)) <= allowedTypos(wanted.length)
    );
    if (partner) {
      const details = await getJSON(`/artist/${partner.id}`).catch(() => null);
      return { name: partner.name, popularity: details?.nb_fan ?? 0 };
    }
  }
  return null;
}

/*
Generic questions ("Name a hip-hop song from the 2020s") have no answer list,
so their tiers come from fixed cut-offs, set from where the hand-tiered answers
sit on Deezer (median rank of each tier: songs ~810k / 650k / 490k / 420k;
artists ~940k / 140k / 25k / 3k fans). Below the last cut-off is a Day One.
*/
const SONG_CUTOFFS = [[730000, "common"], [570000, "known"], [450000, "rare"], [200000, "obscure"]];
const ARTIST_CUTOFFS = [[500000, "common"], [60000, "known"], [10000, "rare"], [1000, "obscure"]];
// Album fans on Deezer: Thriller ~400k, Illmatic ~90k, Aquemini ~27k, Donuts ~14k.
const ALBUM_CUTOFFS = [[150000, "common"], [40000, "known"], [10000, "rare"], [1000, "obscure"]];

function tierByCutoffs(value, cutoffs) {
  for (const [minimum, tier] of cutoffs) {
    if (value >= minimum) return tier;
  }
  return "pull";
}

const yearOfDate = (date) => {
  const year = Number(String(date ?? "").slice(0, 4));
  return year >= 1900 ? year : null;
};

/*
"Name a hip-hop song from the 2020s": songs with this title, most popular
first. The first artist whose version Deezer files under the genre, and whose
earliest release of that song is in the era, counts. Taking the most popular
match means a common title ("Love") scores as the hit it usually is, not an
obscure namesake. Instrumentals, karaoke and remixes don't count as versions.
*/
const NOT_A_VERSION = /\b(instrumental|karaoke|remix|cover|tribute|originally performed|8-bit|lullaby|sped up|slowed)\b/i;

async function checkGenericSong(lookup, typed) {
  const wanted = baseTitle(typed);
  if (wanted.length < 2) return { found: false };

  const results = (await search("track", typed)).filter(
    (item) =>
      !NOT_A_VERSION.test(item.title) &&
      !NOT_A_VERSION.test(item.album?.title ?? "") &&
      editDistance(wanted, baseTitle(item.title)) <= allowedTypos(wanted.length)
  );

  // Group the versions by artist; the most popular artist's song is checked first.
  const byArtist = new Map();
  for (const item of results) {
    const key = squash(item.artist.name);
    if (!byArtist.has(key)) byArtist.set(key, { top: item, albumIds: new Set() });
    const group = byArtist.get(key);
    if (item.rank > group.top.rank) group.top = item;
    group.albumIds.add(item.album.id);
  }
  const groups = [...byArtist.values()].sort((a, b) => b.top.rank - a.top.rank).slice(0, 3);

  let outOfEra = null;
  let wrongGenre = null;
  for (const { top, albumIds } of groups) {
    const albums = (
      await Promise.all([...albumIds].slice(0, 5).map((id) => getJSON(`/album/${id}`).catch(() => null)))
    ).filter(Boolean);
    const name = `${cleanTitle(top.title)} by ${top.artist.name}`;
    const genreIds = albums.flatMap((album) => [album.genre_id, ...(album.genres?.data ?? []).map((genre) => genre.id)]);
    if (!genreIds.some((id) => lookup.genreIds.includes(id))) {
      wrongGenre ??= { found: false, wrongGenre: true, name };
      continue;
    }
    const years = albums.map((album) => yearOfDate(album.release_date)).filter(Boolean);
    let year = years.length > 0 ? Math.min(...years) : null;
    // Deezer's year can only be too late (reissues), so a later year is
    // double-checked against MusicBrainz's original release date.
    if (year && ERA_ORDER.indexOf(eraOfYear(year)) > ERA_ORDER.indexOf(lookup.era)) {
      const original = await songYear(top.artist.name, cleanTitle(top.title));
      if (original) year = Math.min(year, original);
    }
    if (year && eraOfYear(year) !== lookup.era) {
      outOfEra ??= { found: true, outOfEra: true, name, year };
      continue;
    }
    return { found: true, name, tier: tierByCutoffs(top.rank, SONG_CUTOFFS), listed: false };
  }
  return outOfEra ?? wrongGenre ?? { found: false };
}

/*
"Name a hip-hop artist from the 2020s": an artist (allowing typos, most fans
first) with at least one release in the genre during the era. As in
`npm run eras`, a catalogue that starts in a decade's first half also counts
for the decade before, since Deezer often lacks early releases.
*/
async function checkGenericArtist(lookup, typed) {
  const wanted = squash(typed);
  if (wanted.length < 2) return { found: false };

  const candidates = (await search("artist", typed))
    .filter((artist) => editDistance(wanted, squash(artist.name)) <= allowedTypos(wanted.length))
    .sort((a, b) => b.nb_fan - a.nb_fan)
    .slice(0, 2);

  let outOfEra = null;
  let wrongGenre = null;
  for (const artist of candidates) {
    const albums = (await getJSON(`/artist/${artist.id}/albums?limit=200`).catch(() => null))?.data ?? [];
    const years = albums
      .filter((album) => album.record_type !== "compile" && lookup.genreIds.includes(album.genre_id))
      .map((album) => yearOfDate(album.release_date))
      .filter(Boolean);
    if (years.length === 0) {
      wrongGenre ??= { found: false, wrongGenre: true, name: artist.name };
      continue;
    }
    const eras = new Set(years.map(eraOfYear));
    const first = Math.min(...years);
    if (first >= 1970 && first % 10 <= 4) eras.add(eraOfYear(first - 10));
    // Deezer often only has reissues of older catalogues (every Beatles album
    // says 2009): if the era is before anything Deezer lists, ask MusicBrainz.
    if (!eras.has(lookup.era) && ERA_ORDER.indexOf(lookup.era) < ERA_ORDER.indexOf(eraOfYear(first))) {
      for (const year of (await artistYears(artist.name)) ?? []) eras.add(eraOfYear(year));
    }
    if (!eras.has(lookup.era)) {
      outOfEra ??= { found: true, outOfEra: true, name: artist.name, year: null };
      continue;
    }
    return { found: true, name: artist.name, tier: tierByCutoffs(artist.nb_fan, ARTIST_CUTOFFS), listed: false };
  }
  return outOfEra ?? wrongGenre ?? { found: false };
}

/*
"Name a hip-hop album from the 1990s": an album (not a compilation) whose
title matches, filed under the genre, first released in the era. Editions are
grouped by artist, and the most-followed edition sets the tier.
*/
async function checkGenericAlbum(lookup, typed) {
  const wanted = baseTitle(typed);
  if (wanted.length < 2) return { found: false };

  const results = (await search("album", typed)).filter(
    (item) => item.record_type !== "compile" && editDistance(wanted, baseTitle(item.title)) <= allowedTypos(wanted.length)
  );
  const byArtist = new Map();
  for (const item of results) {
    const key = squash(item.artist.name);
    if (!byArtist.has(key)) byArtist.set(key, []);
    if (byArtist.get(key).length < 4) byArtist.get(key).push(item.id);
  }

  let outOfEra = null;
  let wrongGenre = null;
  for (const ids of [...byArtist.values()].slice(0, 3)) {
    const albums = (await Promise.all(ids.map((id) => getJSON(`/album/${id}`).catch(() => null)))).filter(Boolean);
    if (albums.length === 0) continue;
    const top = albums.reduce((best, album) => ((album.fans ?? 0) > (best.fans ?? 0) ? album : best));
    const name = `${cleanTitle(top.title)} by ${top.artist.name}`;
    const genreIds = albums.flatMap((album) => [album.genre_id, ...(album.genres?.data ?? []).map((genre) => genre.id)]);
    if (!genreIds.some((id) => lookup.genreIds.includes(id))) {
      wrongGenre ??= { found: false, wrongGenre: true, name };
      continue;
    }
    const years = albums.map((album) => yearOfDate(album.release_date)).filter(Boolean);
    let year = years.length > 0 ? Math.min(...years) : null;
    if (year && ERA_ORDER.indexOf(eraOfYear(year)) > ERA_ORDER.indexOf(lookup.era)) {
      const original = await albumYear(top.artist.name, cleanTitle(top.title));
      if (original) year = Math.min(year, original);
    }
    if (year && eraOfYear(year) !== lookup.era) {
      outOfEra ??= { found: true, outOfEra: true, name, year };
      continue;
    }
    return { found: true, name, tier: tierByCutoffs(top.fans ?? 0, ALBUM_CUTOFFS), listed: false };
  }
  return outOfEra ?? wrongGenre ?? { found: false };
}

/*
"Name a hip-hop artist, album or song from the 1990s": tries each in turn
and keeps the first that counts (or the most useful miss).
*/
async function checkGenericAny(lookup, typed) {
  const misses = [];
  for (const check of [checkGenericArtist, checkGenericAlbum, checkGenericSong]) {
    const result = await check(lookup, typed);
    if (result.found && !result.outOfEra) return result;
    misses.push(result);
  }
  return misses.find((miss) => miss.outOfEra) ?? misses.find((miss) => miss.wrongGenre) ?? { found: false };
}

// Whole answer checks, kept for a day: the same guess to the same question
// (with the same eras) gets the same verdict without asking Deezer again.
// A "no" is only kept for 10 minutes: it may come from a lookup that failed
// partway (a busy Deezer or MusicBrainz), and the next try should ask again.
const verdicts = createStore({ ttlFor: (verdict) => (verdict.found && !verdict.outOfEra ? null : 10 * 60 * 1000) });

export function checkAnswerOnDeezer(prompt, answer, roundEras = null) {
  const key = `${prompt.id}|${roundEras?.join(",") ?? ""}|${answer.trim().toLowerCase()}`;
  return cached(verdicts, key, () => checkUncached(prompt, answer, roundEras));
}

async function checkUncached(prompt, answer, roundEras) {
  const { type, artist } = prompt.lookup ?? {};

  if (type === "genericSong") return checkGenericSong(prompt.lookup, answer.trim());
  if (type === "genericArtist") return checkGenericArtist(prompt.lookup, answer.trim());
  if (type === "genericAlbum") return checkGenericAlbum(prompt.lookup, answer.trim());
  if (type === "genericAny") return checkGenericAny(prompt.lookup, answer.trim());

  if (type === "collab") {
    const partner = await findCollaborator(artist, answer.trim());
    if (!partner) return { found: false };
    const listed = findMatch(prompt, partner.name);
    if (listed) return { found: true, name: listed.name, tier: listed.tier, listed: true };
    return { found: true, name: partner.name, tier: tierFor(prompt, partner.popularity), listed: false };
  }

  if (type !== "track" && type !== "album") return { found: false };

  const hit = await findOnDeezer(type, artist, answer.trim());
  if (!hit) return { found: false };

  // Use the list's spelling and tier when the song/album is on it.
  const listed = findMatch(prompt, cleanTitle(hit.title));
  const name = listed ? listed.name : cleanTitle(hit.title);

  /*
  Which era is it from?
  - On the list with era tags: the tags decide. Song tags come from
    MusicBrainz (original release dates), which beats Deezer.
  - Otherwise Deezer's earliest release year. Deezer dates albums by their
    latest reissue, so its year can only be too late, never too early: a song
    dated before the round's eras is definitely out, but one dated after them
    is only rejected if the artist was active in a later era (otherwise it
    must be a reissue).
  */
  if (roundEras) {
    const tags = listed ? (prompt.answerEras ?? answerEras[prompt.id])?.[listed.name] : null;
    if (tags) {
      if (!tags.some((era) => roundEras.includes(era))) return { found: true, outOfEra: true, name, year: null };
    } else {
      const year = await hit.releaseYear();
      if (year && !roundEras.includes(eraOfYear(year))) {
        const index = ERA_ORDER.indexOf(eraOfYear(year));
        const lastAllowed = Math.max(...roundEras.map((era) => ERA_ORDER.indexOf(era)));
        const artistLater = prompt.eras.some((era) => ERA_ORDER.indexOf(era) > lastAllowed);
        if (index < lastAllowed || artistLater) return { found: true, outOfEra: true, name, year };
      }
    }
  }
  if (listed) return { found: true, name, tier: listed.tier, listed: true };
  return { found: true, name, tier: tierFor(prompt, hit.popularity), listed: false };
}

/*
A 30-second clip for the reveal screen: the most relevant Deezer track for
`query` (a song, album or artist name), preferring tracks by `artist` when
given. Returns { preview, title, artist, cover } or null.
*/
export async function findPreview(query, artist = "") {
  const results = await search("track", artist ? `${artist} ${query}` : query, { fresh: true });
  const playable = results.filter((item) => item.preview);
  const wanted = baseTitle(query);
  const byArtist = artist ? playable.filter((item) => sameArtist(item.artist.name, artist)) : playable;
  const pool = byArtist.length > 0 ? byArtist : playable;
  // A title match if there is one (a song), otherwise the top result (an artist or album).
  const track = pool.find((item) => baseTitle(item.title) === wanted) ?? pool[0];
  if (!track) return null;
  return {
    preview: track.preview,
    title: cleanTitle(track.title),
    artist: track.artist.name,
    cover: track.album?.cover_medium ?? null,
  };
}
