import { PROMPTS } from "@/data/prompts";
import { ROUND_COUNT } from "@/lib/config";

export function getPromptsForGenres(genreIds) {
  return PROMPTS.filter((prompt) => genreIds.includes(prompt.genre));
}

export function pickRounds(genreIds) {
  const available = getPromptsForGenres(genreIds);
  const picked = [];

  while (picked.length < ROUND_COUNT && available.length > 0) {
    const randomIndex = Math.floor(Math.random() * available.length);
    picked.push(available[randomIndex]);
    available.splice(randomIndex, 1);
  }

  return picked;
}
