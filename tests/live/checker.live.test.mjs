/*
The answer checker against the real Deezer and MusicBrainz APIs: answers that
must count and answers that must not. Needs the internet; takes a minute or
two (MusicBrainz allows one request a second). `npm run test:live`
*/
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswerOnDeezer } from "@/lib/deezer";
import { findPrompt } from "@/lib/generic";

// [prompt id, answer, round eras or null, expected: "ok" | "era" | "no"]
const CASES = [
  // Songs by an artist, with era filters
  ["hiphop-eminem-songs", "Houdini", ["20s"], "ok"],
  ["hiphop-eminem-songs", "Till I Collapse", ["20s"], "era"],
  ["hiphop-eminem-songs", "Lose Yourself", null, "ok"],
  ["hiphop-eminem-songs", "Bohemian Rhapsody", null, "no"],
  ["hiphop-icecube-songs", "It Was A Good Day", ["90s"], "ok"],
  ["hiphop-icecube-songs", "It Was A Good Day", ["00s"], "era"],
  ["hiphop-kendrick-songs", "HUMBLE.", null, "ok"],
  ["hiphop-kendrick-songs", "humbel", null, "ok"],
  // Generic: classics dated by original release, not Deezer's reissue date
  ["generic-rock-classic-song", "Hey Jude", null, "ok"],
  ["generic-rock-classic-song", "Paint It Black", null, "ok"],
  ["generic-rock-classic-artist", "The Beatles", null, "ok"],
  ["generic-rock-classic-album", "Abbey Road", null, "ok"],
  ["generic-rock-classic-artist", "Nirvana", null, "era"],
  ["generic-hiphop-20s-song", "Not Like Us", null, "ok"],
  ["generic-hiphop-20s-song", "Lose Yourself", null, "era"],
  ["generic-hiphop-90s-artist", "Drake", null, "era"],
  ["generic-hiphop-90s-album", "Illmatic", null, "ok"],
  ["generic-hiphop-90s-album", "DAMN.", null, "era"],
  ["generic-hiphop-90s-any", "The Chronic", null, "ok"],
  ["generic-house-80s-artist", "Frankie Knuckles", null, "ok"],
  ["generic-pop-80s-artist", "Madonna", null, "ok"],
];

const verdict = (result) => (result.found ? (result.outOfEra ? "era" : "ok") : "no");

for (const [id, answer, eras, expected] of CASES) {
  test(`${id}: "${answer}"${eras ? ` (${eras.join(",")})` : ""} → ${expected}`, { timeout: 30000 }, async () => {
    const prompt = findPrompt(id);
    assert.ok(prompt, `no prompt ${id}`);
    const result = await checkAnswerOnDeezer(prompt, answer, eras);
    assert.equal(verdict(result), expected, JSON.stringify(result));
  });
}
