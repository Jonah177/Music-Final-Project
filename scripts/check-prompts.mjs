// Checks data/prompts.js and data/generated-prompts.js for mistakes. Run with: npm run check
import { GENRES, ERAS, PROMPTS as WRITTEN } from "../data/prompts.js";
import { GENERATED_PROMPTS } from "../data/generated-prompts.js";

const PROMPTS = [...WRITTEN, ...GENERATED_PROMPTS];

const TIERS = ["common", "known", "rare", "obscure"];
const genreIds = new Set(GENRES.map((genre) => genre.id));
const eraIds = new Set(ERAS.map((era) => era.id));
const problems = [];
const seenIds = new Set();

// Same idea as normalize() in lib/scoring.js, so near-duplicates are caught too.
const squash = (text) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[&+]/g, "and").replace(/\$/g, "s").replace(/^the /, "").replace(/[^a-z0-9]/g, "");

for (const prompt of PROMPTS) {
  const where = `"${prompt.id}"`;
  if (seenIds.has(prompt.id)) problems.push(`${where}: duplicate id`);
  seenIds.add(prompt.id);

  if (prompt.extreme !== undefined && typeof prompt.extreme !== "boolean") problems.push(`${where}: extreme must be true or false`);
  if (!genreIds.has(prompt.genre)) problems.push(`${where}: unknown genre "${prompt.genre}"`);
  if (!Array.isArray(prompt.eras) || prompt.eras.length === 0) problems.push(`${where}: needs at least one era`);
  for (const era of prompt.eras ?? []) {
    if (!eraIds.has(era)) problems.push(`${where}: unknown era "${era}"`);
  }

  if (prompt.lookup) {
    const { type = "artist", artist } = prompt.lookup;
    if (!["artist", "track", "album", "collab"].includes(type)) problems.push(`${where}: lookup.type must be artist, track, album or collab`);
    if (type !== "artist" && !artist) problems.push(`${where}: lookup.artist is required for ${type} prompts`);
  }

  const seenNames = new Map();
  for (const tier of TIERS) {
    const entries = prompt.answers?.[tier];
    if (!Array.isArray(entries) || entries.length === 0) {
      problems.push(`${where}: tier "${tier}" is empty or missing`);
      continue;
    }
    for (const entry of entries) {
      const entryKeys = new Set();
      for (const name of Array.isArray(entry) ? entry : [entry]) {
        const key = squash(name);
        if (entryKeys.has(key)) {
          problems.push(`${where}: alias "${name}" isn't needed, matching already handles it`);
          continue;
        }
        entryKeys.add(key);
        if (seenNames.has(key)) {
          problems.push(`${where}: "${name}" (${tier}) duplicates an answer in ${seenNames.get(key)}`);
        }
        seenNames.set(key, tier);
      }
    }
  }
}

const perGenre = GENRES.map((genre) => {
  const all = PROMPTS.filter((p) => p.genre === genre.id);
  return `${genre.label}: ${all.length - all.filter((p) => p.extreme).length}+${all.filter((p) => p.extreme).length}`;
});
const perEra = ERAS.map((era) => `${era.label}: ${PROMPTS.filter((p) => p.eras.includes(era.id)).length}`);
console.log(`${PROMPTS.length} prompts, ${GENERATED_PROMPTS.length} of them generated from Deezer (${PROMPTS.filter((p) => !p.extreme).length} normal, ${PROMPTS.filter((p) => p.extreme).length} extreme; per genre shown as normal+extreme)`);
console.log(`By genre  ${perGenre.join(" | ")}`);
console.log(`By era    ${perEra.join(" | ")}`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log("\nNo problems found.");
