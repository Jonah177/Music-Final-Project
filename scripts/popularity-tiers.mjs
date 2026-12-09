/*
Re-tiers the answers in data/prompts.js using real popularity data from
Deezer's free public API (no account or API key needed).

  npm run tiers                     look everything up and print suggested changes
  npm run tiers -- --apply          ...and rewrite data/prompts.js with them
  npm run tiers -- --only <id>      only one prompt (e.g. --only rock-queen-songs)
  npm run tiers -- --refresh        ignore the cache and look everything up again
  npm run tiers -- --full           let the data move answers any number of tiers

What "popular" means
--------------------
  artists → number of Deezer fans
  songs   → Deezer's popularity rank for the track (best-ranked version found)
  albums  → number of Deezer fans of the album (best version found)

How tiers are decided
---------------------
For each prompt, every answer Deezer recognises is ranked by popularity and
split into quarters: the most popular quarter becomes "common", the next
"known", then "rare", and the least popular quarter "obscure". Within each
tier, answers are re-ordered most popular first, so the review screen's
"most niche first" order follows real data.

Answers Deezer can't find, and names in a prompt's `lookup.skip` list, keep
the tier they were given by hand. Prompts with fewer than 4 recognised answers
are left alone.

By default the data can only nudge an answer ONE tier up or down from where it
was placed by hand. Popularity data is noisy (Deezer's song score mostly
reflects recent streaming, and some artists are split across several
profiles), so this keeps the good corrections without letting a bad number
send a classic to "obscure". Pass --full to remove the limit. The hand-placed tiers are remembered in
data/hand-tiers.json (to change one deliberately, edit it there).

Lookups are cached in data/popularity.json, so re-runs only fetch new answers.
*/

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TIERS = ["common", "known", "rare", "obscure"];
const MIN_RANKED = 4;
const REQUEST_GAP_MS = 150; // Deezer allows 50 requests per 5 seconds
const API_URL = "https://api.deezer.com";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const optionValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const DATA_FILE = path.resolve(optionValue("--data", path.join(root, "data/prompts.js")));
const CACHE_FILE = path.resolve(optionValue("--cache", path.join(root, "data/popularity.json")));
// The tiers people placed by hand. The one-tier limit is always measured from
// these, so running --apply again never drifts answers further.
const HAND_FILE = path.resolve(optionValue("--hand", path.join(root, "data/hand-tiers.json")));
const APPLY = hasFlag("--apply");
const REFRESH = hasFlag("--refresh");
const ONLY = optionValue("--only", null);
const MAX_MOVE = hasFlag("--full") ? Infinity : 1; // tiers an answer may move from its hand-placed tier

// ───────────────────────── helpers ─────────────────────────

const displayName = (entry) => (Array.isArray(entry) ? entry[0] : entry);
const allNames = (entry) => (Array.isArray(entry) ? entry : [entry]);

const squash = (text) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[&+]/g, "and").replace(/\$/g, "s").replace(/^the /, "").replace(/[^a-z0-9]/g, "");

// "Swimming Pools (Drank) - Extended Version" → "swimmingpools"
const baseTitle = (text) => squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readCache() {
  if (REFRESH || !fs.existsSync(CACHE_FILE)) return {};
  return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
}

function writeCache(cache) {
  const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(CACHE_FILE, JSON.stringify(sorted, null, 2) + "\n");
}

// What to look up for one answer of one prompt.
function lookupFor(prompt, name) {
  const config = prompt.lookup ?? {};
  const type = config.type ?? "artist";
  // "collab" answers ("an artist Drake has a song with") are artists too.
  if (type === "artist" || type === "collab") {
    return { key: `artist|${name}`, type: "artist" };
  }
  const artist = config.artistFor?.[name] ?? config.artist;
  return { key: `${type}|${artist}|${name}`, type, artist };
}

// ───────────────────────── Deezer ─────────────────────────

async function getJSON(pathAndQuery) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await fetch(`${API_URL}${pathAndQuery}`);
    const body = await response.json().catch(() => null);
    const quotaHit = body?.error?.code === 4 || response.status === 429;
    if (body && !quotaHit && response.ok) {
      await sleep(REQUEST_GAP_MS);
      return body;
    }
    await sleep(1500 * attempt); // rate limited or server hiccup: back off and retry
  }
  throw new Error(`Deezer kept failing for ${pathAndQuery}`);
}

function search(kind, query) {
  return getJSON(`/search/${kind}?${new URLSearchParams({ q: query, limit: "25" })}`).then((body) => body.data ?? []);
}

const sameArtist = (a, b) => squash(a) === squash(b) || squash(a).includes(squash(b)) || squash(b).includes(squash(a));

async function lookupArtist(entry) {
  const wanted = new Set(allNames(entry).map(squash));
  const results = await search("artist", displayName(entry));
  // Only accept an exact name match: a "close" artist is usually a different artist.
  const matches = results.filter((artist) => wanted.has(squash(artist.name)));
  if (matches.length === 0) {
    return { popularity: null, closest: results[0]?.name ?? null };
  }
  const best = matches.reduce((a, b) => (b.nb_fan > a.nb_fan ? b : a));
  return { popularity: best.nb_fan, matched: best.name };
}

async function lookupTrackOrAlbum(entry, lookup) {
  const kind = lookup.type === "track" ? "track" : "album";
  const wanted = new Set(allNames(entry).map(baseTitle));
  const name = displayName(entry).replace(/\([^)]*\)/g, "").trim();
  const isMatch = (item) => wanted.has(baseTitle(item.title)) && sameArtist(item.artist.name, lookup.artist);

  // Run a strict and a loose search and keep every matching version: the
  // strict one alone sometimes only finds a live or remastered copy.
  const strict = await search(kind, `artist:"${lookup.artist}" ${kind}:"${name}"`);
  const loose = await search(kind, `${lookup.artist} ${name}`);
  const matches = [...strict, ...loose].filter(isMatch);
  if (matches.length === 0) {
    return { popularity: null };
  }

  if (kind === "track") {
    const best = matches.reduce((a, b) => (b.rank > a.rank ? b : a));
    return { popularity: best.rank, matched: best.title };
  }

  // Album search results don't include fan counts, so fetch the top few versions.
  let best = null;
  for (const album of matches.slice(0, 3)) {
    const details = await getJSON(`/album/${album.id}`);
    if (best === null || (details.fans ?? 0) > best.fans) {
      best = { fans: details.fans ?? 0, title: album.title };
    }
  }
  return { popularity: best.fans, matched: best.title };
}

async function fillCache(prompts, cache) {
  const missing = [];
  const queued = new Set();
  for (const prompt of prompts) {
    for (const tier of TIERS) {
      for (const entry of prompt.answers[tier]) {
        const name = displayName(entry);
        if (prompt.lookup?.skip?.includes(name)) continue;
        const lookup = lookupFor(prompt, name);
        if (!(lookup.key in cache) && !queued.has(lookup.key)) {
          queued.add(lookup.key);
          missing.push({ lookup, entry });
        }
      }
    }
  }
  if (missing.length === 0) return;

  const seconds = Math.ceil((missing.length * REQUEST_GAP_MS * 1.6) / 1000);
  console.log(`Looking up ${missing.length} answers on Deezer (roughly ${seconds}s)…`);

  for (let i = 0; i < missing.length; i++) {
    const { lookup, entry } = missing[i];
    cache[lookup.key] =
      lookup.type === "artist" ? await lookupArtist(entry) : await lookupTrackOrAlbum(entry, lookup);

    if ((i + 1) % 25 === 0) {
      writeCache(cache); // save progress so an interrupted run can resume
      process.stdout.write(`  ${i + 1}/${missing.length}\n`);
    }
  }
  writeCache(cache);
}

// ───────────────────────── tiering ─────────────────────────

/*
Returns { answers, rows, changed } where `answers` is the new tier layout
and `rows` describes every answer for the report.
*/
// Song and album popularity on Deezer proved too noisy to re-tier with (it
// ranked "The Man Who Sold the World" above "Smells Like Teen Spirit"), so
// those prompts keep their hand-placed tiers. Their scores are still cached:
// the live answer check uses them as tier cut-offs for unlisted answers.
const RETIER_TYPES = ["artist", "collab"];

// Puts a song/album prompt back to its hand-placed tiers, in the original order.
function restoreHandTiers(prompt, handTiers) {
  const hand = handTiers[prompt.id] ?? {};
  const entries = TIERS.flatMap((tier) => prompt.answers[tier]);
  const byName = new Map(entries.map((entry) => [displayName(entry), entry]));
  const handOrder = TIERS.flatMap((tier) => hand[tier] ?? []);
  const order = [...handOrder, ...byName.keys()].filter((name, i, all) => all.indexOf(name) === i);

  const answers = Object.fromEntries(TIERS.map((tier) => [tier, []]));
  const rows = [];
  for (const name of order) {
    const entry = byName.get(name);
    if (!entry) continue;
    const oldTier = TIERS.find((tier) => prompt.answers[tier].includes(entry));
    const newTier = handTierOf(handTiers, prompt.id, name) ?? oldTier;
    answers[newTier].push(entry);
    rows.push({ entry, name, oldTier, newTier, listeners: null, skipped: true });
  }
  const changed = TIERS.some((tier) => JSON.stringify(answers[tier]) !== JSON.stringify(prompt.answers[tier]));
  return { answers, rows, changed, tooFew: false, handOnly: true };
}

export function retier(prompt, cache, handTiers = {}) {
  if (!RETIER_TYPES.includes(prompt.lookup?.type ?? "artist") && MAX_MOVE !== Infinity) {
    return restoreHandTiers(prompt, handTiers);
  }
  const skip = new Set(prompt.lookup?.skip ?? []);
  const rows = [];

  for (const oldTier of TIERS) {
    for (const entry of prompt.answers[oldTier]) {
      const name = displayName(entry);
      const cached = skip.has(name) ? null : cache[lookupFor(prompt, name).key];
      rows.push({
        entry,
        name,
        oldTier,
        newTier: oldTier,
        listeners: cached?.popularity ?? null,
        matched: cached?.matched ?? null,
        closest: cached?.closest ?? null,
        skipped: skip.has(name),
      });
    }
  }

  const ranked = rows.filter((row) => row.listeners !== null).sort((a, b) => b.listeners - a.listeners);
  if (ranked.length < MIN_RANKED) {
    return { answers: prompt.answers, rows, changed: false, tooFew: true };
  }

  ranked.forEach((row, index) => {
    const dataRank = Math.floor((index * TIERS.length) / ranked.length);
    const handRank = TIERS.indexOf(handTierOf(handTiers, prompt.id, row.name) ?? row.oldTier);
    const limited = Math.max(handRank - MAX_MOVE, Math.min(handRank + MAX_MOVE, dataRank));
    row.dataTier = TIERS[dataRank];
    row.newTier = TIERS[limited];
  });
  // Keep each tier ordered by the data: most popular first.
  ranked.sort((a, b) => b.listeners - a.listeners);

  // Rebuild each tier: looked-up answers most-listened first, hand-placed ones after.
  const answers = {};
  for (const tier of TIERS) {
    const fromData = ranked.filter((row) => row.newTier === tier);
    const byHand = rows.filter((row) => row.listeners === null && row.oldTier === tier);
    answers[tier] = [...fromData, ...byHand].map((row) => row.entry);
  }

  const changed = rows.some((row) => row.newTier !== row.oldTier) ||
    TIERS.some((tier) => JSON.stringify(answers[tier]) !== JSON.stringify(prompt.answers[tier]));
  return { answers, rows, changed, tooFew: false };
}

// ───────────────────────── report ─────────────────────────

function formatCount(n) {
  if (n === null) return "—";
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(n);
}

function printReport(prompt, result) {
  const moves = result.rows.filter((row) => row.newTier !== row.oldTier);
  const notFound = result.rows.filter((row) => row.listeners === null && !row.skipped);
  const mismatched = result.rows.filter((row) => row.matched && baseTitle(row.matched) !== baseTitle(row.name));

  console.log(`\n■ ${prompt.text}  (${prompt.id})`);
  if (result.handOnly) {
    console.log(moves.length > 0 ? "  Song/album prompt: restoring hand-placed tiers." : "  Song/album prompt: keeps hand-placed tiers.");
  } else if (result.tooFew) {
    console.log(`  Left alone: fewer than ${MIN_RANKED} answers found on Deezer.`);
  } else if (moves.length === 0) {
    console.log("  No tier changes.");
  }
  for (const row of moves) {
    const arrow = TIERS.indexOf(row.newTier) > TIERS.indexOf(row.oldTier) ? "↓" : "↑";
    const held = row.dataTier !== row.newTier ? `  (data said ${row.dataTier})` : "";
    console.log(`  ${arrow} ${row.name.padEnd(36)} ${formatCount(row.listeners).padStart(6)}  ${row.oldTier} → ${row.newTier}${held}`);
  }
  if (notFound.length > 0) {
    const describe = (row) => (row.closest ? `${row.name} (closest: ${row.closest})` : row.name);
    console.log(`  Not found (kept by hand): ${notFound.map(describe).join(", ")}`);
  }
  if (mismatched.length > 0) {
    console.log("  Check these, Deezer matched a different name:");
    for (const row of mismatched) console.log(`    "${row.name}" → "${row.matched}"`);
  }
}

// ───────────────────────── writing prompts.js ─────────────────────────

const str = (value) => JSON.stringify(value);
const isIdentifier = (key) => /^[A-Za-z_$][\w$]*$/.test(key);

function inline(value) {
  if (Array.isArray(value)) return `[${value.map(inline).join(", ")}]`;
  if (value && typeof value === "object") {
    const parts = Object.entries(value).map(([k, v]) => `${isIdentifier(k) ? k : str(k)}: ${inline(v)}`);
    return `{ ${parts.join(", ")} }`;
  }
  return str(value);
}

function serializePrompt(prompt) {
  const lines = ["  {"];
  for (const [key, value] of Object.entries(prompt)) {
    if (key === "answers") {
      lines.push("    answers: {");
      for (const tier of TIERS) lines.push(`      ${tier}: ${inline(value[tier])},`);
      lines.push("    },");
    } else {
      lines.push(`    ${key}: ${inline(value)},`);
    }
  }
  lines.push("  },");
  return lines.join("\n");
}

function serializeDataFile(originalSource, data) {
  const header = originalSource.slice(0, originalSource.indexOf("export const GENRES"));
  const out = [header.trimEnd(), ""];
  out.push("export const GENRES = [", ...data.GENRES.map((g) => `  ${inline(g)},`), "];", "");
  out.push("export const ERAS = [", ...data.ERAS.map((e) => `  ${inline(e)},`), "];", "");
  out.push("export const PROMPTS = [");
  for (const genre of data.GENRES) {
    const prompts = data.PROMPTS.filter((prompt) => prompt.genre === genre.id);
    if (prompts.length === 0) continue;
    out.push(`  // ───────────────────────── ${genre.label} ─────────────────────────`);
    out.push(...prompts.map(serializePrompt), "");
  }
  // Prompts with an unknown genre (shouldn't happen) are kept rather than lost.
  const orphans = data.PROMPTS.filter((prompt) => !data.GENRES.some((g) => g.id === prompt.genre));
  out.push(...orphans.map(serializePrompt));
  if (out[out.length - 1] === "") out.pop();
  out.push("];", "");
  return out.join("\n");
}

// ───────────────────────── hand-placed tiers ─────────────────────────

/*
Reads data/hand-tiers.json: { promptId: { common: [names…], known: […], … } }.
Answers missing from it (e.g. newly added ones) are added with their current
tier, so whatever you type into prompts.js by hand becomes the baseline for
that answer.
*/
function handTierOf(handTiers, promptId, name) {
  const hand = handTiers[promptId] ?? {};
  return TIERS.find((tier) => hand[tier]?.includes(name)) ?? null;
}

function loadHandTiers(prompts) {
  const hand = fs.existsSync(HAND_FILE) ? JSON.parse(fs.readFileSync(HAND_FILE, "utf8")) : {};
  let added = 0;
  for (const prompt of prompts) {
    hand[prompt.id] ??= {};
    for (const tier of TIERS) {
      hand[prompt.id][tier] ??= [];
      for (const entry of prompt.answers[tier]) {
        const name = displayName(entry);
        if (!handTierOf(hand, prompt.id, name)) {
          hand[prompt.id][tier].push(name);
          added++;
        }
      }
    }
  }
  if (added > 0) {
    fs.writeFileSync(HAND_FILE, JSON.stringify(hand, null, 2) + "\n");
  }
  return hand;
}

// ───────────────────────── main ─────────────────────────

async function main() {
  const source = fs.readFileSync(DATA_FILE, "utf8");
  const data = await import(`${pathToFileURL(DATA_FILE).href}?t=${Date.now()}`);
  const prompts = ONLY ? data.PROMPTS.filter((prompt) => prompt.id === ONLY) : data.PROMPTS;
  if (prompts.length === 0) {
    console.error(`No prompt with id "${ONLY}".`);
    process.exit(1);
  }

  const cache = readCache();
  const handTiers = loadHandTiers(data.PROMPTS);
  await fillCache(prompts, cache);

  let changedCount = 0;
  const newAnswers = new Map();
  for (const prompt of prompts) {
    const result = retier(prompt, cache, handTiers);
    printReport(prompt, result);
    if (result.changed) {
      changedCount++;
      newAnswers.set(prompt.id, result.answers);
    }
  }

  console.log(`\n${changedCount} of ${prompts.length} prompts would change.`);
  if (!APPLY) {
    if (changedCount > 0) console.log("Run `npm run tiers -- --apply` to write these into data/prompts.js.");
    return;
  }

  const updated = {
    GENRES: data.GENRES,
    ERAS: data.ERAS,
    PROMPTS: data.PROMPTS.map((prompt) =>
      newAnswers.has(prompt.id) ? { ...prompt, answers: newAnswers.get(prompt.id) } : prompt
    ),
  };
  fs.writeFileSync(DATA_FILE, serializeDataFile(source, updated));
  console.log(`Updated ${path.relative(process.cwd(), DATA_FILE) || DATA_FILE}. Run \`npm run check\` next.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
