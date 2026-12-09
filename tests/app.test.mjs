// Offline checks of filters, generic questions, the daily pick and the cache. `npm test`
import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_FILTERS, buildRound, getMatchingPrompts } from "@/lib/filters";
import { GENERIC_PROMPTS, findPrompt } from "@/lib/generic";
import { dailyNumber, dailyPrompt, shareText, todayKey } from "@/lib/daily";
import { cached, createStore } from "@/lib/cache";

test("every genre and era has song, artist, album and any-of-three generic questions", () => {
  for (const kind of ["song", "artist", "album", "any"]) {
    assert.ok(findPrompt(`generic-house-80s-${kind}`), kind);
    assert.ok(findPrompt(`generic-rock-classic-${kind}`), kind);
  }
  assert.equal(GENERIC_PROMPTS.length % 4, 0);
});

test("era filters only keep questions that fit", () => {
  const filters = { ...EMPTY_FILTERS, genres: ["hiphop"], eras: ["20s"] };
  const rounds = getMatchingPrompts(filters);
  assert.ok(rounds.length > 10);
  for (const round of rounds) {
    assert.equal(round.genre, "hiphop");
    assert.ok(round.eras.includes("20s"), round.id);
  }
  // 2Pac's question is '90s only, so it sits out a 2020s game.
  assert.equal(buildRound(findPrompt("hiphop-2pac-songs"), filters), null);
});

test("Ice Cube is a '90s/2000s question only", () => {
  assert.deepEqual(findPrompt("hiphop-icecube-songs").eras, ["90s", "00s"]);
});

test("the daily question is the same for a given date and changes day to day", () => {
  assert.equal(dailyPrompt("2026-12-09").id, dailyPrompt("2026-12-09").id);
  const week = new Set(["10", "11", "12", "13", "14", "15", "16"].map((day) => dailyPrompt(`2026-12-${day}`).id));
  assert.ok(week.size >= 5, "a week should mostly have different questions");
  assert.equal(dailyNumber("2026-12-09"), 1);
  assert.equal(dailyNumber("2026-12-10"), 2);
  assert.match(todayKey(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test("the share text doesn't give the answer away", () => {
  const text = shareText({ number: 3, question: "Name a SZA song", tierLabel: "Megafan", points: 148, seconds: 12, url: "http://x/daily" });
  assert.equal(text, "Tracklist Daily #3\nName a SZA song\nMegafan · 148 pts · 12s\nhttp://x/daily");
});

test("the cache stores values, shares pending work and forgets failures", async () => {
  const store = createStore({ ttlMs: 1000 });
  let calls = 0;
  const work = async () => {
    calls++;
    return "value";
  };
  const [a, b] = await Promise.all([cached(store, "k", work), cached(store, "k", work)]);
  assert.equal(a, "value");
  assert.equal(b, "value");
  assert.equal(await cached(store, "k", work), "value");
  assert.equal(calls, 1);

  await assert.rejects(cached(store, "bad", async () => {
    throw new Error("down");
  }));
  assert.equal(await cached(store, "bad", async () => "back"), "back");
});

test("a short ttlFor makes some values expire sooner", async () => {
  const store = createStore({ ttlMs: 60000, ttlFor: (value) => (value === "no" ? 1 : null) });
  let calls = 0;
  await cached(store, "x", async () => (calls++, "no"));
  await new Promise((resolve) => setTimeout(resolve, 5));
  await cached(store, "x", async () => (calls++, "no"));
  assert.equal(calls, 2);
});
