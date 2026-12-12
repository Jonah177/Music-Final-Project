/*
Works out which eras each answer belongs to, using Deezer release dates,
and writes them to data/answer-eras.json for the game. It also writes
data/answer-popularity.json (each answer's Deezer popularity, from the cache
`npm run tiers` fills), which picks each question's Day One: the least
popular answer in its most niche tier.

  npm run eras                  look up anything new and rebuild answer-eras.json
  npm run eras -- --refresh     look every answer up again
  npm run eras -- --offline     just rebuild answer-eras.json from what's cached

What an answer's eras are
-------------------------
  artists         → every decade they released an album, EP or single in
                    (compilations ignored), plus the decade before if their
                    first Deezer release is in a decade's first half (xxx0–xxx4)
                    (Deezer often lacks early indie releases)
  songs / albums  → the decade of the earliest release Deezer has

The game uses these when an era filter only covers part of a prompt: with
"'90s only", "Name a rapper from New York" only accepts rappers who released
music in the '90s.

To fix an answer by hand, add it to data/era-overrides.json:
  { "hiphop-nyc-rappers": { "Some Rapper": ["90s", "00s"] } }

Results are cached in data/popularity.json (next to the popularity numbers),
so later runs only look up new answers. Answers in a prompt's `lookup.skip`
list (ambiguous names) get no era data, and are accepted under any filter.
*/

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TIERS = ["common", "known", "rare", "obscure"];
const API_URL = "https://api.deezer.com";
const GAP_MS = 110; // Deezer allows 50 requests per 5 seconds
const WORKERS = 6;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_FILE = path.join(root, "data/prompts.js");
const CACHE_FILE = path.join(root, "data/popularity.json");
const OUT_FILE = path.join(root, "data/answer-eras.json");
const OVERRIDES_FILE = path.join(root, "data/era-overrides.json");
const POPULARITY_FILE = path.join(root, "data/answer-popularity.json");
const REFRESH = process.argv.includes("--refresh");
const OFFLINE = process.argv.includes("--offline"); // only rebuild answer-eras.json from what's cached

// ───────────────────────── helpers ─────────────────────────

const displayName = (entry) => (Array.isArray(entry) ? entry[0] : entry);
const allNames = (entry) => (Array.isArray(entry) ? entry : [entry]);
const squash = (text) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[&+]/g, "and").replace(/\$/g, "s").replace(/^the /, "").replace(/[^a-z0-9]/g, "");
const baseTitle = (text) => squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));
const sameArtist = (a, b) => squash(a) === squash(b) || squash(a).includes(squash(b)) || squash(b).includes(squash(a));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function eraOfYear(year) {
  if (year < 1970) return "classic";
  return `${String(Math.floor(year / 10) * 10).slice(2)}s`; // 1990 → "90s", 2000 → "00s"
}

/*
The eras for a list of release years.
Deezer often lacks an artist's earliest (indie or out-of-print) releases, so an
artist whose first Deezer release is in the first half of a decade (xxx0–xxx4) also
counts for the decade before: Ludacris's catalogue there starts in 2003, but he
was releasing records in 1999. Lil Baby (2017) or A Boogie wit da Hoodie
(2016) are unaffected. Songs and albums use their release year as-is.
*/
function erasFor(years, type) {
  const eras = new Set(years.map(eraOfYear));
  const first = Math.min(...years);
  if (type === "artist" && first >= 1970 && first % 10 <= 4) {
    eras.add(eraOfYear(first - 10));
  }
  return [...eras];
}

function lookupFor(prompt, name) {
  const config = prompt.lookup ?? {};
  const type = config.type ?? "artist";
  if (type === "artist" || type === "collab") return { key: `artist|${name}`, type: "artist" };
  const artist = config.artistFor?.[name] ?? config.artist;
  return { key: `${type}|${artist}|${name}`, type, artist };
}

// ───────────────────────── Deezer (rate limited) ─────────────────────────

let nextSlot = 0;
async function getJSON(pathAndQuery) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    nextSlot = Math.max(now, nextSlot) + GAP_MS;
    await sleep(wait);

    const response = await fetch(`${API_URL}${pathAndQuery}`).catch(() => null);
    const body = response ? await response.json().catch(() => null) : null;
    if (body && !body.error && response.ok) return body;
    if (body?.error && body.error.code !== 4) return null; // real error (e.g. not found): don't retry
    await sleep(1500 * attempt); // quota or network hiccup
  }
  return null;
}

const search = async (kind, query) =>
  (await getJSON(`/search/${kind}?${new URLSearchParams({ q: query, limit: "25" })}`))?.data ?? [];

const yearOf = (date) => {
  const year = Number(String(date ?? "").slice(0, 4));
  return year >= 1900 ? year : null;
};

async function artistYears(entry) {
  const wanted = new Set(allNames(entry).map(squash));
  const matches = (await search("artist", displayName(entry))).filter((a) => wanted.has(squash(a.name)));
  if (matches.length === 0) return [];
  const artist = matches.reduce((a, b) => (b.nb_fan > a.nb_fan ? b : a));
  const albums = (await getJSON(`/artist/${artist.id}/albums?limit=300`))?.data ?? [];
  const years = albums.filter((album) => album.record_type !== "compile").map((album) => yearOf(album.release_date));
  return [...new Set(years.filter(Boolean))].sort();
}

async function releaseYear(entry, lookup) {
  const kind = lookup.type === "track" ? "track" : "album";
  const wanted = new Set(allNames(entry).map(baseTitle));
  const name = displayName(entry).replace(/\([^)]*\)/g, "").trim();
  const isMatch = (item) => wanted.has(baseTitle(item.title)) && sameArtist(item.artist.name, lookup.artist);

  const results = [
    ...(await search(kind, `artist:"${lookup.artist}" ${kind}:"${name}"`)),
    ...(await search(kind, `${lookup.artist} ${name}`)),
  ];
  const seen = new Set();
  const matches = results.filter((item) => isMatch(item) && !seen.has(item.id) && seen.add(item.id));
  if (kind === "track") matches.sort((a, b) => b.rank - a.rank);

  // The earliest release among the top few versions is (almost always) the original.
  // Songs use their album's date: a track's own date is when it went up digitally.
  const years = [];
  const albumIds = [...new Set(matches.map((item) => (kind === "track" ? item.album?.id : item.id)).filter(Boolean))];
  for (const id of albumIds.slice(0, 6)) {
    const details = await getJSON(`/album/${id}`);
    const year = yearOf(details?.release_date);
    if (year) years.push(year);
  }
  return years.length > 0 ? [Math.min(...years)] : [];
}

// ───────────────────────── main ─────────────────────────

async function main() {
  const { PROMPTS } = await import(`${pathToFileURL(DATA_FILE).href}?t=${Date.now()}`);
  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : {};
  const saveCache = () => {
    const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(CACHE_FILE, JSON.stringify(sorted, null, 2) + "\n");
  };

  // Queue every answer whose years we don't know yet.
  const queue = [];
  const queued = new Set();
  for (const prompt of PROMPTS) {
    for (const tier of TIERS) {
      for (const entry of prompt.answers[tier]) {
        const name = displayName(entry);
        if (prompt.lookup?.skip?.includes(name)) continue;
        const lookup = lookupFor(prompt, name);
        if ((REFRESH || !Array.isArray(cache[lookup.key]?.years)) && !queued.has(lookup.key)) {
          queued.add(lookup.key);
          queue.push({ lookup, entry });
        }
      }
    }
  }

  if (OFFLINE && queue.length > 0) {
    console.log(`--offline: skipping ${queue.length} answers that haven't been looked up yet.`);
    queue.length = 0;
  }

  if (queue.length > 0) {
    const minutes = Math.ceil((queue.length * 2.5 * GAP_MS) / 60000);
    console.log(`Looking up release dates for ${queue.length} answers (about ${minutes} min)…`);
    let done = 0;
    const worker = async () => {
      while (queue.length > 0) {
        const { lookup, entry } = queue.shift();
        const years = lookup.type === "artist" ? await artistYears(entry) : await releaseYear(entry, lookup);
        cache[lookup.key] = { ...cache[lookup.key], years };
        done++;
        if (done % 50 === 0) {
          saveCache();
          console.log(`  ${done}/${queued.size}`);
        }
      }
    };
    await Promise.all(Array.from({ length: WORKERS }, worker));
    saveCache();
  }

  // Build the compact file the game reads: { promptId: { answer: ["90s", ...] } }
  const overrides = fs.existsSync(OVERRIDES_FILE) ? JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf8")) : {};
  const out = {};
  const missing = [];
  for (const prompt of PROMPTS) {
    out[prompt.id] = {};
    for (const tier of TIERS) {
      for (const entry of prompt.answers[tier]) {
        const name = displayName(entry);
        const override = overrides[prompt.id]?.[name];
        if (override) {
          out[prompt.id][name] = override;
          continue;
        }
        if (prompt.lookup?.skip?.includes(name)) continue;
        const years = cache[lookupFor(prompt, name).key]?.years ?? [];
        if (years.length === 0) {
          missing.push(`${prompt.id}: ${name}`);
          continue;
        }
        out[prompt.id][name] = erasFor(years, lookupFor(prompt, name).type);
      }
    }
  }
  fs.writeFileSync(OUT_FILE, JSON.stringify(out) + "\n");

  // { promptId: { answer: popularity } }, only for answers Deezer recognised.
  const popularity = {};
  for (const prompt of PROMPTS) {
    popularity[prompt.id] = {};
    for (const tier of TIERS) {
      for (const entry of prompt.answers[tier]) {
        const name = displayName(entry);
        if (prompt.lookup?.skip?.includes(name)) continue;
        const score = cache[lookupFor(prompt, name).key]?.popularity;
        if (score > 0) popularity[prompt.id][name] = score;
      }
    }
  }
  fs.writeFileSync(POPULARITY_FILE, JSON.stringify(popularity) + "\n");

  const tagged = Object.values(out).reduce((sum, answers) => sum + Object.keys(answers).length, 0);
  console.log(`\nWrote eras for ${tagged} answers to data/answer-eras.json.`);
  if (missing.length > 0) {
    console.log(`${missing.length} answers have no release dates on Deezer (accepted under any era filter):`);
    console.log("  " + missing.join("\n  "));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
