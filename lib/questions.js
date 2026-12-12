import { ROUND_COUNT } from "@/lib/config";
import { getMatchingPrompts } from "@/lib/filters";
import { MAX_GENERIC_PER_GAME } from "@/lib/generic";

function shuffle(list) {
  // Fisher–Yates
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/*
Picks up to ROUND_COUNT random prompts that match the filters, with no repeats.
Generic filler questions ("Name a hip-hop song from the 2020s") take at most
MAX_GENERIC_PER_GAME slots, or more only when there aren't enough written
questions to fill the game.
*/
export function pickRounds(filters) {
  const available = getMatchingPrompts(filters);
  const written = shuffle(available.filter((prompt) => !prompt.generic));
  const generic = shuffle(available.filter((prompt) => prompt.generic));

  const genericCount = Math.min(generic.length, Math.max(MAX_GENERIC_PER_GAME, ROUND_COUNT - written.length));
  const writtenCount = Math.min(written.length, ROUND_COUNT - genericCount);
  return shuffle([...written.slice(0, writtenCount), ...generic.slice(0, genericCount)]);
}
