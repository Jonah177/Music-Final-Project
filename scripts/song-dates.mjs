/*
Re-dates the answers of the hand-written song prompts ("Name a Queen song")
in data/answer-eras.json using MusicBrainz, which knows when a song first
came out. (`npm run eras` tags them from Deezer first, but Deezer dates albums
by their latest reissue: every Beatles song would be "the 2010s".)

Run by `npm run eras` after scripts/answer-eras.mjs. Generated prompts are
dated by `npm run songs` instead.
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROMPTS } from "../data/prompts.js";
import { eraOfYear, saveCache, songYear } from "./lib/musicbrainz.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ERAS_FILE = path.join(ROOT, "data", "answer-eras.json");
const eras = JSON.parse(fs.readFileSync(ERAS_FILE, "utf8"));

const prompts = PROMPTS.filter((prompt) => prompt.lookup?.type === "track");
let dated = 0;
let unknown = 0;
for (const prompt of prompts) {
  const tags = {};
  for (const tier of ["common", "known", "rare", "obscure"]) {
    for (const entry of prompt.answers[tier]) {
      const name = Array.isArray(entry) ? entry[0] : entry;
      const artist = prompt.lookup.artistFor?.[name] ?? prompt.lookup.artist;
      const year = await songYear(artist, name);
      if (year) {
        tags[name] = [eraOfYear(year)];
        dated++;
      } else {
        unknown++;
      }
    }
  }
  eras[prompt.id] = tags;
  const counts = {};
  for (const [era] of Object.values(tags)) counts[era] = (counts[era] ?? 0) + 1;
  console.log(`${prompt.id.padEnd(32)} ${JSON.stringify(counts)}`);
}
saveCache();
fs.writeFileSync(ERAS_FILE, JSON.stringify(eras, null, 2) + "\n");
console.log(`\n${dated} songs dated, ${unknown} unknown to MusicBrainz (those fit any era).`);
