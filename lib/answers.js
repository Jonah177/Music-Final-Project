import { TIER_ORDER } from "@/lib/scoring";

function displayName(entry) {
  return Array.isArray(entry) ? entry[0] : entry;
}

/*
Every answer for a prompt, ranked from most niche to most common:
obscure tier first, and within a tier the least popular first (the data
lists each tier most-popular-first).
Returns [{ name, tier }].
*/
export function getRankedAnswers(prompt) {
  const ranked = [];
  for (const tier of [...TIER_ORDER].reverse()) {
    const names = prompt.answers[tier].map(displayName).reverse();
    for (const name of names) {
      ranked.push({ name, tier });
    }
  }
  return ranked;
}

/*
A short "you could have said…" list for the reveal after each round:
answers from tiers that would have scored higher than the player's, taking
one from each tier in turn (most niche tier first) so the list has variety.
If the player already hit an obscure answer, show other obscure ones.
*/
export function getAnswersToShow(prompt, result, limit = 5) {
  const playerRank = result.tier === "miss" ? -1 : TIER_ORDER.indexOf(result.tier);
  const minRank = Math.min(playerRank + 1, TIER_ORDER.length - 1);

  const pools = TIER_ORDER.slice(minRank)
    .reverse()
    .map((tier) =>
      getRankedAnswers(prompt).filter(
        (answer) => answer.tier === tier && answer.name !== result.matchedName
      )
    );

  const picked = [];
  while (picked.length < limit && pools.some((pool) => pool.length > 0)) {
    for (const pool of pools) {
      if (pool.length > 0 && picked.length < limit) {
        picked.push(pool.shift());
      }
    }
  }
  return picked;
}
