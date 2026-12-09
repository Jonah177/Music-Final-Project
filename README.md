# Tracklist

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
- `npm run eras`: tags every answer with its eras from Deezer release dates, and rebuilds the popularity file that picks each Day One (see below). Run `npm run tiers -- --apply` and then this after adding answers.
- `npm run check`: checks the question bank for duplicates, typos in genre/era ids and empty tiers.
- `npm test`: offline tests (answer matching, filters, the daily pick, the cache). Takes a second.
- `npm run test:live`: the answer checker against the real Deezer and MusicBrainz APIs, with answers that must and must not count (`tests/live/`). Needs the internet; a minute or two.
- `npm run build` / `npm start`: production build.

## Daily challenge, skip and song clips

- **Daily challenge** (`/daily`, `lib/daily.js`): one question a day, the same
  for everyone, picked from the date in the browser (no server or accounts).
  One try: it's saved as soon as the question shows, so a reload doesn't give
  a second go. Players compare with the "Share result" line, which doesn't give
  the answer away.
- **Skip** ends a round with no points and shows what would have counted.
- **Song clips**: the reveal plays Deezer's 30-second preview of the answer
  (a song from the album, or by the artist, for album and artist answers),
  via `/api/preview`. Preview links expire after ~30 minutes, so they're never cached.

## Server cache

`lib/cache.js` keeps Deezer responses and whole answer checks in memory for a
day, so the same guess from a room full of players costs one Deezer lookup
(Deezer allows 50 requests per 5 seconds). A rejected answer is only kept for
10 minutes, in case a lookup failed partway. The cache empties when the server
restarts, and each server instance has its own.

## How a game works

1. On the home page, pick a mode, then genres and eras. Picked genres and eras are
   played and the rest are left out; picking none plays them all. Your choice is remembered.
   - **Normal** plays the regular question pool.
   - **Extreme** plays only questions narrowed to a nationality or a specific
     scene/location ("Name a Swedish pop artist", "Name a rapper from Memphis",
     "Name a house DJ from Chicago or Detroit"), and **every point counts double**
     (answer points and speed bonus). These prompts have `extreme: true` in
     `data/prompts.js`. Latin questions don't count as foreign just for being Latin,
     but a narrower qualifier ("from Colombia", "from Spain") makes them Extreme.
2. A game is 10 random prompts that match (fewer if not enough match), 60 seconds each.
3. Wrong guesses don't end the round: the game says why it didn't count ("Deezer
   doesn't have a Drake song called…", "…is real, but it came out in 2002") and the
   clock keeps running until you get a correct answer or time runs out.
4. A correct answer scores its tier **plus a speed bonus** of up to 50 points:

   | Tier | Points | What it is |
   | --- | --- | --- |
   | Radio Hit | 25 | the most common answers (`common` in prompts.js) |
   | Playlist Pick | 50 | `known` |
   | Daily Listener | 75 | `rare` |
   | Megafan | 100 | `obscure` |
   | Day One | 150 | the single rarest answer to the question |

   The speed bonus is the full 50 within the first 3 seconds, then halves every
   8 seconds: 25 at 11s, about 13 at 19s, 5 at 30s, and 0 when time runs out. So
   speed matters most early on: an instant Playlist Pick (100) beats a Daily
   Listener after 30s (80), but a Megafan beats an instant Radio Hit at any time.
   The Day One is the least popular answer on Deezer within the question's
   most niche tier (`data/answer-popularity.json`). In an era-narrowed round it's
   the rarest answer that's still allowed. It's never an answer Deezer has no data
   for, unless nothing in that tier has data.
5. Small typos are forgiven (see below), and the reveal tells you when an answer was corrected.
6. For "name a song/album by…" and "name an artist ___ has a song with" prompts,
   every guess is checked live on Deezer, which decides whether it exists and when
   it came out (see "Live answer checking").
7. At the end you can open each question to see how long you took, what you guessed,
   and every answer ranked from most niche to most common.

Best scores are saved in the browser (localStorage), per mode and filter combination.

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
| `components/FilterPicker.js` | On/off chips for genres and eras |
| `components/Game.js` | Game state machine: ready → answering → reveal → done |
| `components/VinylTimer.js` | The spinning-record countdown |
| `components/RoundReveal.js` | Result after each round, plus "a better pull could've been…" |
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
| `data/answer-popularity.json` | Each answer's Deezer popularity, for picking each Day One answer (built by `npm run eras`) |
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

Category prompts ("Name a rapper from Atlanta") only accept answers from their
list, because no free API knows where an artist is from or what scene they
belong to. Those lists are long (30 to 85 answers each) to make up for it.

Song and album prompts (`lookup: { type: "track" | "album", artist }`) are
judged by Deezer. Every guess goes to `/api/check-answer`, which searches
Deezer for that title by that artist (typos are forgiven the same way as
everywhere else). If it exists, it counts, and in an era-filtered round its
**Deezer release year** decides whether it fits (the earliest of the versions
found, so a 2022 compilation doesn't make a 2002 song count as the 2020s).
The tier comes from the answer list when the song is on it; otherwise from
comparing its Deezer popularity with the listed answers' scores in
`data/popularity.json` (top quarter Radio Hit, bottom quarter Megafan).
The list is also the fallback: if Deezer can't be reached, or its search misses
a song that's on the list, the list (and its era tags) decides.

Collaborator prompts (`lookup: { type: "collab", artist }`, e.g. "Name an artist
Drake has a song with") work the same way: a name counts if Deezer has a track
whose credits list both artists, and an unlisted one is tiered by the
collaborator's fan count. Their lists were seeded from the credits on each artist's top 100
Deezer tracks. Era filters don't narrow these rounds, since when a collaborator
was active says nothing about when the song came out.

Generic prompts ("Name a hip-hop song / artist / album from the 2020s", and
"Name a hip-hop artist, album or song from the 2020s", where any of the three
counts) are built for every genre and era in `lib/generic.js` and have no
answer list at all. A song or album counts if Deezer files it under the genre
and it first came out in the era; an artist counts if they have a release in
the genre during the era. Deezer dates old catalogues by their reissues (Hey
Jude says 2015), so when Deezer's year is later than the era, the original
date comes from MusicBrainz (`lib/musicbrainz.js`: `data/song-years.json`
first, then a live lookup). Tiers come from fixed Deezer popularity cut-offs
(set from where the hand-tiered answers sit), and anything below the last one
is a Day One. A game uses at most two of them, unless there
aren't enough written questions to fill it: thin genre/era picks (like '80s
house) are topped up with them. Deezer has no "house" genre, so the house
versions accept any dance/electronic music.

Category prompts (nationality, city, scene, crew members) can't be checked this way: Deezer
doesn't know where artists are from, so those lists are hand-written. A prompt
with no era data yet (added since `npm run eras` last ran) sits out
era-filtered games instead of accepting every answer.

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
popularity and split into quarters (most popular = `common`/Radio Hit, least
popular = `obscure`/Megafan). Within each tier, answers are ordered by that data, so the review
screen's "most niche first" order follows it too.

- Answers Deezer can't find keep their hand-placed tier, and the report lists
  them (with Deezer's closest guess, if it had one).
- Artists only count as found on an exact name match, because a "close"
  artist is usually a different artist.
- Names that are too ambiguous to look up (like "Joe" or "Death") go in the
  prompt's `lookup.skip` list and keep their hand-placed tier.
- Results are cached in `data/popularity.json`, so later runs only look up new
  answers. Use `--refresh` to start over.
