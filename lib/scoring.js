export const TIER_ORDER = ["common", "known", "rare", "obscure"];

export const TIER_LABELS = {
  common: "Common",
  known: "Known",
  rare: "Rare",
  obscure: "Obscure",
  miss: "Not on the list",
};

/*
Common = 25 points
Known = 50
Rare = 75
Obscure = 100
*/

export function normalize(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ");
}

export function findMatch(prompt, answer) {
  const cleanAnswer = normalize(answer);
  if (cleanAnswer === "") {
    return null;
  }

  for (const tier of TIER_ORDER) {
    for (const entry of prompt.answers[tier]) {
      let names = entry;
      if (!Array.isArray(entry)) {
        names = [entry];
      }

      for (const name of names) {
        if (normalize(name) === cleanAnswer) {
          return { tier: tier, name: names[0] };
        }
      }
    }
  }

  return null;
}

export function calculatePoints(tier) {
  switch (tier.toLowerCase()) {
    case "common": return 25;
    case "known": return 50;
    case "rare": return 75;
    case "obscure": return 100;
  }

  return 0;
}

export function scoreAnswer(prompt, answer) {
  const match = findMatch(prompt, answer);

  const result = {
    question: prompt.text,
    answer: answer.trim(),
    matchedName: null,
    tier: "miss",
    points: 0,
  };

  if (match) {
    result.matchedName = match.name;
    result.tier = match.tier;
  }

  result.points = calculatePoints(result.tier);
  return result;
}
