import { RESULT_TIERS, TIER_ORDER, rarestAnswer } from "@/lib/scoring";

function displayName(entry) {
  return Array.isArray(entry) ? entry[0] : entry;
}

/*
Every answer for a prompt, ranked from most niche to most common:
obscure tier first, and within a tier the least popular first (the data
lists each tier most-popular-first). The very first answer is the Day One
(the rarest answer). Returns [{ name, tier }].
*/
export function getRankedAnswers(prompt) {
  const pull = rarestAnswer(prompt);
  const ranked = pull ? [{ name: pull, tier: "pull" }] : [];
  for (const tier of [...TIER_ORDER].reverse()) {
    const names = prompt.answers[tier].map(displayName).reverse();
    for (const name of names) {
      if (name !== pull) ranked.push({ name, tier });
    }
  }
  return ranked;
}

/*
A short "you could have said…" list for the reveal after each round:
answers from tiers that would have scored higher than the player's, taking
one from each tier in turn (most niche tier first) so the list has variety.
Only answers that would have scored more are shown, with the Day One (the
rarest answer) first. A player who got the Day One sees other Megafan
answers instead.
*/
export function getAnswersToShow(prompt, result, limit = 5) {
  const playerRank = result.tier === "miss" ? -1 : RESULT_TIERS.indexOf(result.tier);
  const minRank = result.tier === "pull" ? TIER_ORDER.length - 1 : playerRank + 1;

  const pools = RESULT_TIERS.slice(minRank)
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
