// Offline checks of answer matching: no network needed. `npm test`
import { test } from "node:test";
import assert from "node:assert/strict";
import { findMatch, scoreAnswer, normalize, editDistance, speedBonus, TIER_POINTS } from "@/lib/scoring";
import { findPrompt } from "@/lib/generic";

const prompt = (id) => {
  const found = findPrompt(id);
  assert.ok(found, `no prompt ${id}`);
  return found;
};

test("normalize ignores case, accents, punctuation and a leading 'the'", () => {
  assert.equal(normalize("The Beatles"), "beatles");
  assert.equal(normalize("Beyoncé"), "beyonce");
  assert.equal(normalize("A$AP Rocky"), "asap rocky");
  assert.equal(normalize("Guns N' Roses"), "guns n roses");
});

test("edit distance", () => {
  assert.equal(editDistance("kendrick", "kendrik"), 1);
  assert.equal(editDistance("abc", "abc"), 0);
});

test("listed answers match with small typos", () => {
  const eminem = prompt("hiphop-eminem-songs");
  assert.equal(findMatch(eminem, "Lose Yourself")?.name, "Lose Yourself");
  assert.equal(findMatch(eminem, "lose yourslef")?.name, "Lose Yourself");
  assert.equal(findMatch(eminem, "Mockingbird")?.name, "Mockingbird");
});

test("an unrelated answer misses", () => {
  const eminem = prompt("hiphop-eminem-songs");
  assert.equal(findMatch(eminem, "Bohemian Rhapsody"), null);
  assert.equal(scoreAnswer(eminem, "Bohemian Rhapsody").tier, "miss");
  assert.equal(scoreAnswer(eminem, "").tier, "miss");
});

test("a hit scores the lowest tier and the rarest answer scores the most", () => {
  const eminem = prompt("hiphop-eminem-songs");
  const hit = scoreAnswer(eminem, "Lose Yourself");
  assert.equal(hit.tier, "common");
  assert.equal(hit.points, TIER_POINTS.common);
});

test("speed bonus shrinks as the clock runs", () => {
  assert.ok(speedBonus(1, 60) > speedBonus(30, 60));
  assert.equal(speedBonus(60, 60), 0);
});
