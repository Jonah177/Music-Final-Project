/*
Original release years from MusicBrainz, for the generic era questions
("Name a rock song from before the '70s").

Deezer dates albums by their latest reissue (Hey Jude says 2015, every Beatles
album 2009), so its year can only be too late. When Deezer says an answer is
later than the round's era, the checker asks here before rejecting it:
  - songYear: data/song-years.json (built by `npm run eras` / `npm run songs`)
    first, then a live MusicBrainz recording search
  - albumYear: a live MusicBrainz release-group search
  - artistYears: the years of an artist's albums, singles and EPs
Server-side only. MusicBrainz allows one request per second, so live requests
queue up; answers are kept in memory and Next's fetch cache for a day.
*/
import songYears from "@/data/song-years.json";

const API = "https://musicbrainz.org/ws/2";
const USER_AGENT = "Tracklist/1.0 (student music trivia game)";
const GAP_MS = 1200;
const TIMEOUT_MS = 4000;

// Same keys as scripts/lib/musicbrainz.mjs writes.
const squash = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
const baseTitle = (text) => squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));
const yearOf = (date) => {
  const year = Number(String(date ?? "").slice(0, 4));
  return year >= 1900 ? year : null;
};

let queue = Promise.resolve();
function getJSON(pathAndQuery) {
  // One request at a time, GAP_MS apart.
  const request = queue.then(async () => {
    // Up to two retries when MusicBrainz says it's busy (503), which it
    // sometimes does even at one request a second.
    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await fetch(`${API}${pathAndQuery}`, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store", // answers are kept in `memo` below
      }).catch(() => null);
      if (response?.ok) return response.json();
      if (response?.status !== 503) return null;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
    return null;
  });
  queue = request.then(
    () => new Promise((resolve) => setTimeout(resolve, GAP_MS)),
    () => new Promise((resolve) => setTimeout(resolve, GAP_MS))
  );
  return request;
}

const memo = new Map();
function remember(key, compute) {
  if (!memo.has(key)) {
    const pending = compute().catch(() => undefined);
    memo.set(key, pending);
    // A failed lookup (undefined) can be retried later.
    pending.then((value) => value === undefined && memo.delete(key));
  }
  return memo.get(key);
}

// The year a song first came out, null if MusicBrainz doesn't know it, or
// undefined if MusicBrainz couldn't be reached.
export function songYear(artist, title) {
  const key = `${squash(artist)}|${baseTitle(title)}`;
  if (songYears[key]) return Promise.resolve(songYears[key]);
  return remember(`song|${key}`, async () => {
    const query = `recording:"${title.replace(/"/g, "")}" AND artist:"${artist.replace(/"/g, "")}"`;
    const body = await getJSON(`/recording?${new URLSearchParams({ query, limit: "50", fmt: "json" })}`);
    if (!body) return undefined;
    const years = (body.recordings ?? [])
      .filter((recording) => baseTitle(recording.title) === baseTitle(title))
      .filter((recording) => (recording["artist-credit"] ?? []).some((credit) => squash(credit.name ?? credit.artist?.name ?? "") === squash(artist)))
      .map((recording) => yearOf(recording["first-release-date"]))
      .filter(Boolean);
    return years.length > 0 ? Math.min(...years) : null;
  });
}

// Years the artist put out albums, singles or EPs (not compilations or live
// albums), or null if MusicBrainz doesn't know them, or undefined if unreachable.
export function artistYears(artist) {
  return remember(`artist|${squash(artist)}`, async () => {
    const found = await getJSON(`/artist?${new URLSearchParams({ query: `artist:"${artist.replace(/"/g, "")}"`, limit: "5", fmt: "json" })}`);
    if (!found) return undefined;
    const match = (found.artists ?? []).find((candidate) => squash(candidate.name) === squash(artist));
    if (!match) return null;
    const body = await getJSON(`/release-group?${new URLSearchParams({ artist: match.id, type: "album|single|ep", limit: "100", fmt: "json" })}`);
    if (!body) return undefined;
    return (body["release-groups"] ?? [])
      .filter((group) => !(group["secondary-types"] ?? []).some((type) => ["Compilation", "Live", "Remix"].includes(type)))
      .map((group) => yearOf(group["first-release-date"]))
      .filter(Boolean);
  });
}

// The year an album first came out (same return values as songYear).
export function albumYear(artist, title) {
  const key = `${squash(artist)}|${baseTitle(title)}`;
  return remember(`album|${key}`, async () => {
    const query = `releasegroup:"${title.replace(/"/g, "")}" AND artist:"${artist.replace(/"/g, "")}"`;
    const body = await getJSON(`/release-group?${new URLSearchParams({ query, limit: "25", fmt: "json" })}`);
    if (!body) return undefined;
    const years = (body["release-groups"] ?? [])
      .filter((group) => baseTitle(group.title) === baseTitle(title))
      .map((group) => yearOf(group["first-release-date"]))
      .filter(Boolean);
    return years.length > 0 ? Math.min(...years) : null;
  });
}
