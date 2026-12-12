/*
Builds "Name a <artist> song" questions from Deezer data and writes them to
data/generated-prompts.js.

  npm run songs              rebuild everything from Deezer (a few minutes)
  npm run songs -- --report  also print every candidate's fan count

How it works:
  1. Every candidate artist below is looked up on Deezer (fan count = how
     "listened to" they are). Artists that already have a hand-written song
     question are skipped.
  2. The 10 biggest per genre get a question, plus anyone in ALWAYS. Then, era by era, more artists
     are added until every genre/era has at least ERA_TARGET song questions
     (when there are enough candidates active in that era).
  3. Each question's answers are the artist's top tracks on Deezer (their own
     songs, not features; no live/remix/instrumental versions), up to
     MAX_ANSWERS. Tiers come from Deezer's rank: the top 20% are Radio Hit,
     the next 25% Playlist Pick, the next 30% Daily Listener, the rest Megafan. The least popular of those is the Day One.
  4. Each answer is tagged with the era it first came out in, from
     MusicBrainz (scripts/lib/musicbrainz.mjs): Deezer dates albums by their
     latest reissue. The question only covers the eras the artist was
     relevant in: where enough of their most-played songs come from.
  Christmas songs are left out of the lists: in December they top every
  artist's chart. (They still count if a player names one.)

The game still judges every guess on Deezer, so songs missing from a list
count too; the list supplies tiers, eras and the end-of-game review.
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROMPTS } from "../data/prompts.js";
import { eraOfYear, saveCache, songYear } from "./lib/musicbrainz.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_FILE = path.join(ROOT, "data", "generated-prompts.js");
const REPORT = process.argv.includes("--report");

const TOP_PER_GENRE = 10;
const ERA_TARGET = 4;
const MAX_ANSWERS = 50;
const MIN_ANSWERS = 15;
const MIN_ERA_ANSWERS = 5;
const TOP_HITS = 20;
const RELEVANT_HITS = 4;
// Always get a question even outside the top 10 (still limited to their eras).
const ALWAYS = ["Ice Cube"];

// Candidates per genre: the biggest names plus era-defining ones, so every era
// has someone. Order doesn't matter: Deezer fan counts decide.
const CANDIDATES = {
  hiphop: [
    "Kanye West", "Travis Scott", "J. Cole", "Nicki Minaj", "Lil Wayne", "Jay-Z", "2Pac", "The Notorious B.I.G.",
    "50 Cent", "Snoop Dogg", "Dr. Dre", "Future", "Lil Baby", "21 Savage", "Juice WRLD", "XXXTENTACION",
    "Lil Uzi Vert", "Tyler, the Creator", "Mac Miller", "Nas", "OutKast", "Missy Elliott", "Run-DMC",
    "Beastie Boys", "Public Enemy", "LL Cool J", "Ice Cube", "N.W.A", "Wu-Tang Clan", "Cardi B",
    "Megan Thee Stallion", "Young Thug", "Gunna", "Ice Spice", "Kid Cudi", "A Tribe Called Quest", "Ludacris",
    "T.I.", "Nelly", "Busta Rhymes", "DMX", "Eric B. & Rakim", "Salt-N-Pepa", "Big Daddy Kane", "Lil Nas X",
    "Doechii", "GloRilla", "Central Cee", "Polo G", "Roddy Ricch", "Lil Durk", "Rae Sremmurd", "Migos",
  ],
  rock: [
    "Coldplay", "Linkin Park", "AC/DC", "Imagine Dragons", "Red Hot Chili Peppers", "Guns N' Roses", "Metallica",
    "The Rolling Stones", "Pink Floyd", "Foo Fighters", "Green Day", "The Killers", "Bon Jovi", "Aerosmith",
    "Oasis", "Radiohead", "U2", "The Doors", "Fleetwood Mac", "Eagles", "The Who", "Creedence Clearwater Revival",
    "Jimi Hendrix", "Black Sabbath", "Van Halen", "Def Leppard", "Pearl Jam", "The Smashing Pumpkins",
    "The Strokes", "Muse", "Paramore", "Twenty One Pilots", "My Chemical Romance", "Måneskin", "Fall Out Boy",
    "The White Stripes", "Kings of Leon", "Nickelback", "Evanescence", "Journey", "Elvis Presley", "Chuck Berry",
    "The Beach Boys", "The Kinks", "Bruce Springsteen", "Tame Impala", "Greta Van Fleet", "Talking Heads",
    "The Police", "Dire Straits", "Lynyrd Skynyrd", "KISS", "The Cure", "Blink-182", "System of a Down",
    "Bring Me The Horizon", "Sleep Token", "Royal Blood", "Wet Leg", "Turnstile",
  ],
  pop: [
    "Ariana Grande", "Ed Sheeran", "Dua Lipa", "Billie Eilish", "Justin Bieber", "Bruno Mars", "Katy Perry",
    "Rihanna", "Adele", "Harry Styles", "Olivia Rodrigo", "Miley Cyrus", "Selena Gomez", "Shawn Mendes",
    "Lana Del Rey", "Sia", "Maroon 5", "Elton John", "ABBA", "Cher", "George Michael", "Spice Girls",
    "Backstreet Boys", "*NSYNC", "Christina Aguilera", "Kelly Clarkson", "Avril Lavigne", "P!nk", "Gwen Stefani",
    "Doja Cat", "Chappell Roan", "Charli xcx", "Tate McRae", "Benson Boone", "Frank Sinatra", "Cyndi Lauper",
    "Phil Collins", "Bee Gees", "Carpenters", "Olivia Newton-John", "Tears for Fears", "Duran Duran",
    "Eurythmics", "Wham!", "Hall & Oates", "Dean Martin", "The Monkees", "Neil Diamond", "Barbra Streisand",
    "Gracie Abrams", "Teddy Swims", "Lorde", "Halsey", "One Direction", "Jonas Brothers", "Hilary Duff",
  ],
  rnb: [
    "The Weeknd", "Chris Brown", "Alicia Keys", "Frank Ocean", "Mariah Carey", "Marvin Gaye", "Stevie Wonder",
    "Aretha Franklin", "Ray Charles", "Sam Cooke", "Otis Redding", "Al Green", "Lionel Richie", "Janet Jackson",
    "Mary J. Blige", "TLC", "Boyz II Men", "Aaliyah", "Brandy", "Ne-Yo", "John Legend", "Daniel Caesar",
    "Brent Faiyaz", "Summer Walker", "H.E.R.", "Jhené Aiko", "Miguel", "Khalid", "Giveon", "Bryson Tiller",
    "Kehlani", "Victoria Monét", "Erykah Badu", "D'Angelo", "Lauryn Hill", "Luther Vandross",
    "Earth, Wind & Fire", "The Temptations", "Diana Ross", "James Brown", "Anita Baker", "Sade",
    "Destiny's Child", "6LACK", "Tinashe", "Tems", "Jorja Smith", "Ella Mai", "Muni Long", "Leon Thomas",
    "Keyshia Cole", "Ciara", "Mario", "Monica", "Toni Braxton", "Jodeci", "New Edition", "The Supremes",
    "Smokey Robinson", "Bill Withers", "Chaka Khan", "Rick James",
  ],
  country: [
    "Luke Combs", "Zach Bryan", "Chris Stapleton", "Kenny Chesney", "Carrie Underwood", "Luke Bryan",
    "Blake Shelton", "Florida Georgia Line", "Keith Urban", "Tim McGraw", "Shania Twain", "George Strait",
    "Alan Jackson", "Kenny Rogers", "Willie Nelson", "Patsy Cline", "Hank Williams", "Merle Haggard",
    "Loretta Lynn", "Reba McEntire", "Brooks & Dunn", "Toby Keith", "Jason Aldean", "Thomas Rhett", "Kane Brown",
    "Lainey Wilson", "Jelly Roll", "Kacey Musgraves", "Miranda Lambert", "Dan + Shay", "Sam Hunt", "Eric Church",
    "Chris Young", "Rascal Flatts", "Lady A", "The Chicks", "Faith Hill", "Martina McBride", "Brad Paisley",
    "Glen Campbell", "John Denver", "Waylon Jennings", "Randy Travis", "Bailey Zimmerman", "Jordan Davis",
    "Cody Johnson", "Riley Green", "HARDY", "Megan Moroney", "Conway Twitty", "Tammy Wynette", "Charley Pride",
    "Alabama", "The Oak Ridge Boys", "Vince Gill", "Clint Black", "Trisha Yearwood", "Tracy Lawrence",
    "Shaboozey", "Ella Langley", "Oliver Anthony",
  ],
  house: [
    "David Guetta", "Avicii", "Martin Garrix", "Swedish House Mafia", "Tiësto", "Kygo", "Disclosure",
    "Robin Schulz", "Alok", "FISHER", "John Summit", "Dom Dolla", "Chris Lake", "MEDUZA", "Black Coffee",
    "Peggy Gou", "Purple Disco Machine", "Duke Dumont", "Armand Van Helden", "Frankie Knuckles", "Eric Prydz",
    "deadmau5", "Axwell", "Steve Angello", "Alesso", "Hardwell", "Afrojack", "Nicky Romero", "Oliver Heldens",
    "Don Diablo", "Sigala", "Jax Jones", "MK", "Gorgon City", "CamelPhat", "Basement Jaxx", "Benny Benassi",
    "Bob Sinclar", "Faithless", "Masters At Work", "Todd Terry", "Felix Jaehn", "Lost Frequencies", "Kaskade",
    "Galantis", "Jonas Blue", "Sonny Fodera", "Mau P", "Mr. Fingers", "Marshall Jefferson", "Inner City",
    "Cassius", "Stardust", "Modjo", "Spiller", "Roger Sanchez", "Eric Morillo", "Mousse T.", "Junior Jack",
    "Fedde Le Grand", "Mason", "Deep Dish", "Sasha", "Paul Johnson", "DJ Sneak",
  ],
  latin: [
    "J Balvin", "Daddy Yankee", "Ozuna", "Maluma", "Anuel AA", "Rauw Alejandro", "Feid", "Peso Pluma",
    "Romeo Santos", "Enrique Iglesias", "Ricky Martin", "Marc Anthony", "Luis Fonsi", "Nicky Jam",
    "Wisin & Yandel", "Don Omar", "Juan Luis Guerra", "Celia Cruz", "Selena", "Vicente Fernández",
    "Juan Gabriel", "Luis Miguel", "Gloria Estefan", "Carlos Vives", "Maná", "Soda Stereo", "Café Tacvba",
    "Héctor Lavoe", "Tito Puente", "Prince Royce", "Aventura", "Becky G", "Natti Natasha", "Myke Towers",
    "Sech", "Camilo", "Rosalía", "Grupo Frontera", "Junior H", "Fuerza Regida", "Natanael Cano",
    "Christian Nodal", "Los Tigres del Norte", "Julio Iglesias", "Alejandro Sanz", "Thalía", "Paulina Rubio",
    "Gente de Zona", "Farruko", "Arcángel", "Tego Calderón", "Ivy Queen", "Jhayco", "José José", "Rocío Dúrcal",
    "Willie Colón", "Rubén Blades", "Los Ángeles Azules", "Bronco", "Los Bukis", "Ana Gabriel", "Chayanne",
    "Elvis Crespo", "Proyecto Uno", "Tainy", "Xavi", "Tito Double P",
  ],
};

const ERAS_BY_GENRE = {
  hiphop: ["80s", "90s", "00s", "10s", "20s"],
  rock: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"],
  pop: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"],
  rnb: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"],
  country: ["classic", "70s", "80s", "90s", "00s", "10s", "20s"],
  house: ["80s", "90s", "00s", "10s", "20s"],
  latin: ["70s", "80s", "90s", "00s", "10s", "20s"],
};

// ── Deezer, politely (50 requests / 5 s is the limit; other scripts may share it) ──
const API_URL = "https://api.deezer.com";
const GAP_MS = 110;
let nextSlot = 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJSON(pathAndQuery) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    nextSlot = Math.max(now, nextSlot) + GAP_MS;
    await sleep(wait);
    const response = await fetch(`${API_URL}${pathAndQuery}`).catch(() => null);
    const body = response ? await response.json().catch(() => null) : null;
    if (body && !body.error && response.ok) return body;
    if (body?.error && body.error.code !== 4) return null; // a real error, not the quota
    await sleep(1500 * attempt);
  }
  return null;
}

// ── Text helpers (same rules as lib/scoring.js and lib/deezer.js) ──
const squash = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
const cleanTitle = (title) =>
  title
    .replace(/ - .*$/, "")
    .replace(/\s*[([][^)\]]*\b(version|remaster(ed)?|edit|mix|live|feat\.?|ft\.?|with|deluxe|explicit|mono|stereo|bonus|demo|acoustic|edition|from)\b[^)\]]*[)\]]/gi, "")
    .trim();
const baseTitle = (text) => squash(text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/ - .*$/, ""));

const NOT_A_SONG = /\b(live|remix|rmx|instrumental|acapella|a cappella|karaoke|sped up|slowed|reverb|demo|interlude|intro|outro|skit|commentary|interview|megamix|medley|mashup|8d|clean)\b/i;
const HOLIDAY = /\b(christmas|xmas|navidad|noel|santa|jingle|sleigh|reindeer|snowman|mistletoe|holy night|silent night|winter wonderland|little drummer|manger|let it snow|feliz|hanukkah|new year|auld lang|deck the halls|o come all|joy to the world|first noel|hark|nochebuena|campana|blanca navidad|holly)\b/i;

// "Ed Sheeran" → "an Ed Sheeran song"; "U2" → "a U2 song"
function article(name) {
  if (/^(U2|UB40|Usher|Eurythmics|One |Uni)/i.test(name)) return "a";
  if (/^(MK|MEDUZA)$/.test(name)) return name === "MK" ? "an" : "a";
  return /^[aeiouÁÉ]/i.test(name) ? "an" : "a";
}
const slug = (name) => squash(name) || "artist";

// ── 1. Find every candidate on Deezer ──
const covered = new Set(PROMPTS.filter((p) => p.lookup?.type === "track").map((p) => squash(p.lookup.artist)));
const seen = new Set();
const pool = {}; // genre → [{ id, name, fans }]

for (const [genre, names] of Object.entries(CANDIDATES)) {
  pool[genre] = [];
  for (const wanted of names) {
    const results = (await getJSON(`/search/artist?${new URLSearchParams({ q: wanted, limit: "10" })}`))?.data ?? [];
    const exact = results.filter((artist) => squash(artist.name) === squash(wanted));
    const artist = (exact.length > 0 ? exact : results.slice(0, 1)).sort((a, b) => b.nb_fan - a.nb_fan)[0];
    if (!artist || squash(artist.name) !== squash(wanted)) {
      console.log(`  ? ${genre}: "${wanted}" not found (best: ${artist?.name ?? "nothing"})`);
      continue;
    }
    if (covered.has(squash(artist.name)) || seen.has(artist.id)) continue;
    seen.add(artist.id);
    pool[genre].push({ id: artist.id, name: artist.name, fans: artist.nb_fan });
  }
  pool[genre].sort((a, b) => b.fans - a.fans);
  console.log(`${genre}: ${pool[genre].length} candidates found`);
}

// ── 2. Build an artist's answer list from their top tracks ──
async function buildAnswers(artist) {
  const top = (await getJSON(`/artist/${artist.id}/top?limit=100`))?.data ?? [];

  const songs = new Map(); // baseTitle → { name, rank, albums }
  const aliases = new Map(); // squashed title → key in songs
  for (const track of top) {
    if (track.artist?.id !== artist.id) continue; // their own songs, not features
    if (NOT_A_SONG.test(track.title) || HOLIDAY.test(track.title) || HOLIDAY.test(track.album?.title ?? "")) continue;
    const name = cleanTitle(track.title);
    // "Three Cigarettes (In An Ashtray)" and "Three Cigarettes In An Ashtray"
    // are one song: match on the title without brackets or on the whole title.
    const key = aliases.get(squash(name)) ?? aliases.get(baseTitle(name)) ?? baseTitle(name);
    if (key.length < 2) continue;
    aliases.set(squash(name), key);
    aliases.set(baseTitle(name), key);
    const song = songs.get(key) ?? { name, rank: 0, albums: new Set() };
    if (track.rank > song.rank) {
      song.rank = track.rank;
      song.name = name;
    }
    if (track.album?.title) song.albums.add(track.album.title);
    songs.set(key, song);
  }

  const list = [...songs.values()].sort((a, b) => b.rank - a.rank).slice(0, MAX_ANSWERS);
  if (list.length < MIN_ANSWERS) return list;
  for (const song of list) {
    const year = await songYear(artist.name, song.name, [...song.albums]);
    song.era = year ? eraOfYear(year) : null;
  }
  return list;
}

function toPrompt(genre, artist, list) {
  const answers = { common: [], known: [], rare: [], obscure: [] };
  const answerEras = {};
  const popularity = {};
  list.forEach((song, index) => {
    const share = index / list.length;
    const tier = share < 0.2 ? "common" : share < 0.45 ? "known" : share < 0.75 ? "rare" : "obscure";
    answers[tier].push(song.name);
    popularity[song.name] = song.rank;
    if (song.era) answerEras[song.name] = [song.era];
  });

  /*
  The question only covers the eras the artist mattered in: an era needs
  RELEVANT_HITS of the artist's TOP_HITS most-played songs, or a quarter of
  all their dated songs, plus MIN_ERA_ANSWERS songs in total. So "Name an Ice
  Cube song" shows up in '90s and 2000s games, not the 2020s just because he
  still puts out music.
  */
  const counts = {};
  const hitCounts = {};
  for (const [index, song] of list.entries()) {
    if (!song.era) continue;
    counts[song.era] = (counts[song.era] ?? 0) + 1;
    if (index < TOP_HITS) hitCounts[song.era] = (hitCounts[song.era] ?? 0) + 1;
  }
  const dated = Object.values(counts).reduce((sum, n) => sum + n, 0);
  let eras = ERAS_BY_GENRE[genre].filter(
    (era) =>
      (counts[era] ?? 0) >= MIN_ERA_ANSWERS &&
      ((hitCounts[era] ?? 0) >= RELEVANT_HITS || (counts[era] ?? 0) >= dated * 0.25)
  );
  if (eras.length === 0) {
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    eras = best && ERAS_BY_GENRE[genre].includes(best) ? [best] : [];
  }

  return {
    id: `${genre}-${slug(artist.name)}-songs`,
    genre,
    eras,
    text: `Name ${article(artist.name)} ${artist.name} song`,
    generated: true,
    fans: artist.fans,
    lookup: { type: "track", artist: artist.name },
    answers,
    answerEras,
    popularity,
  };
}

// ── 3. Pick: top 10 per genre, then fill thin eras ──
const generated = [];
const cache = new Map();
async function promptFor(genre, artist) {
  if (!cache.has(artist.id)) {
    const list = await buildAnswers(artist);
    cache.set(artist.id, list.length >= MIN_ANSWERS ? toPrompt(genre, artist, list) : null);
    if (list.length < MIN_ANSWERS) console.log(`  - ${artist.name}: only ${list.length} usable songs, skipped`);
  }
  return cache.get(artist.id);
}

for (const [genre, artists] of Object.entries(pool)) {
  const chosen = [];
  for (const artist of artists) {
    if (chosen.length >= TOP_PER_GENRE) break;
    const prompt = await promptFor(genre, artist);
    if (prompt && prompt.eras.length > 0) chosen.push(prompt);
  }
  for (const artist of artists.filter((a) => ALWAYS.includes(a.name))) {
    if (chosen.some((p) => p.lookup.artist === artist.name)) continue;
    const prompt = await promptFor(genre, artist);
    if (prompt && prompt.eras.length > 0) chosen.push(prompt);
  }

  // Song questions per era, counting the hand-written ones too.
  const existing = PROMPTS.filter((p) => p.genre === genre && p.lookup?.type === "track" && !p.extreme);
  const perEra = (era) => [...existing, ...chosen].filter((p) => p.eras.includes(era)).length;
  for (const era of ERAS_BY_GENRE[genre]) {
    for (const artist of artists) {
      if (perEra(era) >= ERA_TARGET) break;
      if (chosen.some((p) => p.lookup.artist === artist.name)) continue;
      const prompt = await promptFor(genre, artist);
      if (prompt && prompt.eras.includes(era)) chosen.push(prompt);
    }
  }

  generated.push(...chosen);
  console.log(
    `${genre}: ${chosen.length} questions  |  ` +
      ERAS_BY_GENRE[genre].map((era) => `${era} ${perEra(era)}`).join(", ")
  );
  if (REPORT) for (const artist of artists) console.log(`    ${String(artist.fans).padStart(10)}  ${artist.name}`);
}

// ── 4. Write ──
const header = `// Generated by \`npm run songs\` (scripts/generate-song-prompts.mjs) from Deezer.
// Don't edit by hand: change the script's candidate list and re-run it.
// Each prompt also carries \`answerEras\` (song → era of its original release)
// and \`popularity\` (song → Deezer rank), used for era filters and the Day One.
`;
saveCache();
fs.writeFileSync(OUT_FILE, `${header}export const GENERATED_PROMPTS = ${JSON.stringify(generated)};\n`);
console.log(`\nWrote ${generated.length} questions to data/generated-prompts.js`);
