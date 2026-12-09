import { ERAS, PROMPTS } from "@/data/prompts";
import { GENERATED_PROMPTS } from "@/data/generated-prompts";

/*
Generic filler questions for every genre and era that makes sense:
"Name a hip-hop song / artist / album from the 2020s" and "Name a hip-hop
artist, album or song from the 2020s" (any of the three counts).

They have no answer list. Any answer Deezer confirms counts:
  songs   → a track whose album Deezer files under the genre, first released
            in that era (earliest version found, so a 2002 song on a 2022
            compilation doesn't count as the 2020s)
  artists → someone with a release in that genre during that era
  albums  → an album (not a compilation) in the genre, first released in that era
The tier comes from fixed popularity cut-offs (see lib/deezer.js), set from
where the hand-tiered answers fall on Deezer.

A game uses at most MAX_GENERIC_PER_GAME of them, unless there aren't enough
specific questions to fill it (see lib/questions.js).
*/

export const MAX_GENERIC_PER_GAME = 2;

// Deezer genre ids per game genre (from https://api.deezer.com/genre).
const GENERIC_GENRES = {
  hiphop: { deezer: [116], eras: ["80s", "90s", "00s", "10s", "20s"], name: "hip-hop" },
  rock: { deezer: [152, 85, 464], eras: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"], name: "rock" },
  pop: { deezer: [132], eras: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"], name: "pop" },
  rnb: { deezer: [165, 169], eras: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"], name: "R&B" },
  country: { deezer: [84], eras: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"], name: "country" },
  // Deezer has no "house" genre, only Dance and Electro, so these accept any dance music.
  house: { deezer: [113, 106], eras: ["80s", "90s", "00s", "10s", "20s"], name: "house or dance" },
  latin: { deezer: [197, 122, 67, 65, 71], eras: ["70s", "80s", "90s", "00s", "10s", "20s"], name: "Latin" },
};

// "20s" → "the 2020s", "classic" → "before 1970"
function eraText(eraId) {
  if (eraId === "classic") return "before 1970";
  return `the ${ERAS.find((era) => era.id === eraId).label}`;
}

const EMPTY_ANSWERS = { common: [], known: [], rare: [], obscure: [] };

export const GENERIC_PROMPTS = Object.entries(GENERIC_GENRES).flatMap(([genre, config]) =>
  config.eras.flatMap((era) => {
    const when = era === "classic" ? "from before 1970" : `from ${eraText(era)}`;
    const base = { genre, eras: [era], eraPhrase: eraText(era), answers: EMPTY_ANSWERS };
    return [
      {
        ...base,
        id: `generic-${genre}-${era}-song`,
        text: `Name a ${config.name} song ${when}`,
        generic: { noun: `${config.name} song`, when },
        lookup: { type: "genericSong", genreIds: config.deezer, era },
      },
      {
        ...base,
        id: `generic-${genre}-${era}-artist`,
        text: `Name a ${config.name} artist ${when}`,
        generic: { noun: `${config.name} artist`, when },
        lookup: { type: "genericArtist", genreIds: config.deezer, era },
      },
      {
        ...base,
        id: `generic-${genre}-${era}-album`,
        text: `Name a ${config.name} album ${when}`,
        generic: { noun: `${config.name} album`, when },
        lookup: { type: "genericAlbum", genreIds: config.deezer, era },
      },
      {
        ...base,
        id: `generic-${genre}-${era}-any`,
        text: `Name a ${config.name} artist, album or song ${when}`,
        generic: { noun: `${config.name} artist, album or song`, when },
        lookup: { type: "genericAny", genreIds: config.deezer, era },
      },
    ];
  })
);

// Every prompt the game knows: written, generated from Deezer (data/generated-prompts.js) and generic.
export function findPrompt(id) {
  return [...PROMPTS, ...GENERATED_PROMPTS, ...GENERIC_PROMPTS].find((prompt) => prompt.id === id);
}
