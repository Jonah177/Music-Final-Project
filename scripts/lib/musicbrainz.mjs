/*
Original release years for songs, from MusicBrainz (free, no key).

Why not Deezer? Deezer dates albums by their latest reissue: every Beatles
album says 2009 and "All Eyez on Me" says 2001. MusicBrainz records when each
single and album first came out.

songYear(artist, title, albumTitles) returns the earliest year found among:
  - the artist's release groups (singles, EPs, albums, compilations) with the
    song's title (any of them is an upper bound on when the song came out)
  - the artist's release groups named like the Deezer albums the song is on
  - a recording search for that title by that artist, unless a release group
    has the song's own title (album matches alone can be a greatest-hits
    reissue: Deezer files "Last Train to Clarksville" under a 2011 best-of)
or null when MusicBrainz doesn't know the song.

MusicBrainz allows 1 request per second. Results are cached in
data/musicbrainz-cache.json, so re-runs are quick.
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CACHE_FILE = path.join(ROOT, "data", "musicbrainz-cache.json");
const API = "https://musicbrainz.org/ws/2";
const USER_AGENT = "Tracklist/1.0 (student music trivia game)";
const GAP_MS = 1100;
const MAX_PAGES = 8; // 800 release groups is plenty for anyone but the Rolling Stones

const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : { artists: {}, songs: {} };
let dirty = 0;
// data/song-years.json: just the known song years, for the game server
// (lib/musicbrainz.js) to date "Name a rock song from the '60s" answers.
const YEARS_FILE = path.join(ROOT, "data", "song-years.json");
export function saveCache() {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache) + "\n");
  const years = Object.fromEntries(Object.entries(cache.songs).filter(([, year]) => year));
  fs.writeFileSync(YEARS_FILE, JSON.stringify(years) + "\n");
  dirty = 0;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let nextSlot = 0;
async function getJSON(pathAndQuery) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    nextSlot = Math.max(now, nextSlot) + GAP_MS;
    await sleep(wait);
    const response = await fetch(`${API}${pathAndQuery}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } }).catch(() => null);
    if (response?.ok) return response.json();
    if (response && response.status !== 503 && response.status !== 429) return null;
    await sleep(2000 * attempt);
  }
  return null;
}

export const squash = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
// "Paint It, Black (Remastered 2009) - Mono" → "paintitblack"
export const baseTitle = (text) => squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));
const yearOf = (date) => {
  const year = Number(String(date ?? "").slice(0, 4));
  return year >= 1900 ? year : null;
};

// The artist's MusicBrainz id and { baseTitle: earliest year } for all their release groups.
async function artistTitles(artist) {
  const key = squash(artist);
  if (cache.artists[key]) return cache.artists[key];

  const found = await getJSON(`/artist?${new URLSearchParams({ query: `artist:"${artist}"`, limit: "5", fmt: "json" })}`);
  const match = (found?.artists ?? []).find((candidate) => squash(candidate.name) === key || (candidate.aliases ?? []).some((alias) => squash(alias.name) === key));
  if (!match) {
    cache.artists[key] = { id: null, titles: {} };
    return cache.artists[key];
  }

  const titles = {};
  let complete = false;
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = await getJSON(`/release-group?${new URLSearchParams({ artist: match.id, limit: "100", offset: String(page * 100), fmt: "json" })}`);
    const groups = body?.["release-groups"] ?? [];
    for (const group of groups) {
      const year = yearOf(group["first-release-date"]);
      // Two-sided singles are named "A side / B side": file each side.
      for (const side of [group.title, ...group.title.split(" / ")]) {
        const title = baseTitle(side);
        if (year && title && (!titles[title] || year < titles[title])) titles[title] = year;
      }
    }
    if (groups.length < 100) {
      complete = true;
      break;
    }
  }
  cache.artists[key] = { id: match.id, titles, complete };
  if (++dirty >= 10) saveCache();
  return cache.artists[key];
}

async function searchRecording(artistId, title) {
  const body = await getJSON(
    `/recording?${new URLSearchParams({ query: `recording:"${title.replace(/"/g, "")}" AND arid:${artistId}`, limit: "25", fmt: "json" })}`
  );
  const wanted = baseTitle(title);
  const years = (body?.recordings ?? [])
    .filter((recording) => baseTitle(recording.title) === wanted)
    .map((recording) => yearOf(recording["first-release-date"]))
    .filter(Boolean);
  return years.length > 0 ? Math.min(...years) : null;
}

export async function songYear(artist, title, albumTitles = []) {
  const songKey = `${squash(artist)}|${baseTitle(title)}`;
  if (songKey in cache.songs) return cache.songs[songKey];

  const { id, titles, complete } = await artistTitles(artist);
  if (!id) return null;
  const ownTitle = titles[baseTitle(title)];
  const years = [ownTitle, ...albumTitles.map((album) => titles[baseTitle(album)])].filter(Boolean);
  // Huge catalogues (the Beatles) don't fit in MAX_PAGES, so the original
  // single may be missing; and a match on a best-of album says little.
  // Ask about the recording itself in both cases.
  if (!ownTitle || !complete) {
    const searched = await searchRecording(id, title);
    if (searched) years.push(searched);
  }
  const year = years.length > 0 ? Math.min(...years) : null;

  cache.songs[songKey] = year;
  if (++dirty >= 25) saveCache();
  return year;
}

export function eraOfYear(year) {
  if (year < 1970) return "classic";
  return `${String(year).slice(2, 3)}0s`;
}
