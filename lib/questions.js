import { ROUND_COUNT } from "@/lib/config";
import { getMatchingPrompts } from "@/lib/filters";

// Picks up to ROUND_COUNT random prompts that match the filters, with no repeats.
export function pickRounds(filters) {
  const available = getMatchingPrompts(filters);

  // Fisher–Yates shuffle, then take the first few.
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  return available.slice(0, ROUND_COUNT);
}
