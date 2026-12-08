# MusicMinds

A music trivia game where the rarer your (correct) answer, the more it's worth.
Inspired by krillion.io, but music only.

CSCI 331 Final Project by Jonah Day and Erik Halverson.

## Running it

```bash
npm install     # first time only
npm run dev     # then open http://localhost:3000
```

Keep the project outside iCloud-synced folders (Desktop/Documents if iCloud
Drive sync is on). Syncing `node_modules` breaks Node with errors like
`ERR_INVALID_PACKAGE_CONFIG`.

Other scripts:

- `npm run tiers`: re-sorts answer tiers using Deezer popularity data (see below).
- `npm run eras`: tags every answer with its eras from Deezer release dates (see below). Run it after adding answers.
- `npm run check`: checks the question bank for duplicates, typos in genre/era ids and empty tiers.
- `npm run build` / `npm start`: production build.

## How a game works

1. On the home page, pick genres and eras. Tap a chip once to **include only**
   those, twice to **exclude** them, three times to reset. Your choice is remembered.
2. A game is 10 random prompts that match (fewer if not enough match), 60 seconds each.
3. Wrong guesses don't end the round: the game says why it didn't count ("not on the
   list", or "on the list but not from the '90s") and the clock keeps running until
   you get a correct answer or time runs out.
4. A correct answer scores its tier (Common 25, Known 50, Rare 75, Obscure 100) **plus a
   speed bonus** of up to 50 points: the full 50 within the first 3 seconds, shrinking
   to 0 at 60 seconds. So an Obscure answer after 40s (118) beats an instant Common
   one (75), and an instant Obscure answer beats a slow one.
5. Small typos are forgiven (see below), and the reveal tells you when an answer was corrected.
6. For "name a song/album by…" prompts, an answer that isn't on our list is checked
   live on Deezer. If that artist really has a song/album by that name, it counts,
   ranked by how popular it is (see "Live answer checking").
7. At the end you can open each question to see how long you took, what you guessed,
   and every answer ranked from most niche to most common.

Best scores are saved in the browser (localStorage), per filter combination.

## Era filters apply to answers too

Prompts are tagged with the eras they cover, and so is every answer
(`data/answer-eras.json`, built from Deezer release dates by `npm run eras`):

- **Artists:** every decade they released an album, EP or single in. Deezer often
  lacks an artist's earliest indie releases, so if their first Deezer release is in a
  decade's first half (Ludacris: 2003), they also count for the decade before.
- **Songs and albums:** the decade of their original release.

When the filters only cover part of a prompt (say "'90s only" on "Name a rapper from
New York", which spans the '80s to 2010s), the prompt becomes "Name a rapper from New
York (active in the '90s)" and only accepts answers from those eras. A Boogie wit da
Hoodie (first release 2016) won't count there. Prompts with fewer than 6 answers left
after narrowing are skipped. Answers with no era data (ambiguous names in
`lookup.skip`) are accepted under any filter.

To correct an answer's eras by hand, add it to `data/era-overrides.json` and run
`npm run eras`:

```json
{ "hiphop-nyc-rappers": { "Some Rapper": ["90s", "00s"] } }
```

## Project layout

| Path | What it does |
| --- | --- |
| `app/page.js` | Home page: hero, tier legend, filter picker |
| `app/play/page.js` | Reads filters from the URL and starts a `Game` |
| `components/FilterPicker.js` | Include/exclude chips for genres and eras |
| `components/Game.js` | Game state machine: ready → answering → reveal → done |
| `components/VinylTimer.js` | The spinning-record countdown |
| `components/RoundReveal.js` | Result after each round, plus "you could have gone deeper with…" |
| `components/Summary.js` | Final score and the answer review |
| `data/prompts.js` | Genres, eras and every prompt with its tiered answers |
| `lib/config.js` | Game name, round count, seconds per round |
| `lib/filters.js` | Filter rules, URL parsing, labels |
| `lib/scoring.js` | Normalising, fuzzy matching and points |
| `lib/answers.js` | Ranked answer lists for the reveal and review |
| `lib/questions.js` | Picks random prompts for a game |
| `lib/deezer.js` | Live answer checking on Deezer (server-side) |
| `app/api/check-answer/route.js` | API route the game calls for live checks |
| `lib/storage.js` | Best scores and last-used filters in localStorage |
| `scripts/check-prompts.mjs` | Data checker behind `npm run check` |
| `scripts/popularity-tiers.mjs` | Deezer-based tiering behind `npm run tiers` |
| `data/popularity.json` | Cached Deezer popularity data (created by `npm run tiers`) |
| `data/answer-eras.json` | Which eras each answer belongs to (built by `npm run eras`) |
| `data/era-overrides.json` | Hand corrections for answer eras |
| `scripts/answer-eras.mjs` | Era tagging behind `npm run eras` |
| `data/hand-tiers.json` | The tiers people placed by hand (the baseline for `npm run tiers`) |

## Answer matching

Answers are normalised before comparing: case, punctuation, accents, `&`/`+`
vs "and", `$` vs "s", spaces and a leading "The" are all ignored, and anything
in parentheses is optional ("Single Ladies" matches "Single Ladies (Put a Ring
on It)").

After that, a few typos are allowed depending on the length of the correct
answer: none for 4 letters or fewer, 1 up to 7, 2 up to 11, 3 beyond. If a typo
is equally close to two answers, the more common one wins, so a misspelling
never earns more than you could have meant.

## Adding questions

Add an object to `PROMPTS` in `data/prompts.js` (the comment at the top of the
file explains each field), then run `npm run check`, `npm run eras` and
(optionally) `npm run tiers -- --apply`.

## Live answer checking

Category prompts ("Name a rapper from Atlanta") only accept what's on their
list, because no free API knows where an artist is from or what scene they
belong to. Those lists are long (30 to 85 answers each) to make up for it.

Song and album prompts (`lookup: { type: "track" | "album", artist }`) go
further. When an answer isn't listed, the game calls `/api/check-answer`,
which searches Deezer for that title by that artist (typos are forgiven the
same way as on the list). If it exists, the answer counts. Its tier comes from
comparing its Deezer popularity with the listed answers' scores in
`data/popularity.json`: the top quarter is Common and the bottom quarter
Obscure. This needs an internet connection. If Deezer can't be reached, the
answer just counts as "Not on the list", and the reveal says the check failed.

## Tiers from real popularity data (Deezer)

Tiers were first placed by hand. `npm run tiers` replaces those guesses with
popularity data from Deezer's free public API. No account or API key is needed.

```bash
npm run tiers                              # look everything up, print suggested changes
npm run tiers -- --only rock-queen-songs   # just one prompt
npm run tiers -- --apply                   # write the changes into data/prompts.js
npm run check                              # then sanity-check the data
```

What counts as "popular": Deezer fan counts for artists. Only artist prompts
are re-tiered: Deezer's song and album scores turned out too noisy (it ranks
"The Man Who Sold the World" above "Smells Like Teen Spirit"), so song and
album prompts keep their hand-placed tiers. Their scores are still looked up
and cached, because the live answer check uses them.

By default an answer can only move one tier from where it was placed by hand
(remembered in `data/hand-tiers.json`, so re-running never drifts). Use
`--full` to let the data decide completely.

How it decides: for each prompt, the answers Deezer recognises are ranked by
popularity and split into quarters (most popular = Common, least popular =
Obscure). Within each tier, answers are ordered by that data, so the review
screen's "most niche first" order follows it too.

- Answers Deezer can't find keep their hand-placed tier, and the report lists
  them (with Deezer's closest guess, if it had one).
- Artists only count as found on an exact name match, because a "close"
  artist is usually a different artist.
- Names that are too ambiguous to look up (like "Joe" or "Death") go in the
  prompt's `lookup.skip` list and keep their hand-placed tier.
- Results are cached in `data/popularity.json`, so later runs only look up new
  answers. Use `--refresh` to start over.
