/*
How to add a prompt
-------------------
- genre: one id from GENRES.
- eras: one or more ids from ERAS. Tag the eras most answers come from, so
  era filters stay meaningful (a question is kept if it covers at least one
  era the player allowed).
- lookup (optional): how `npm run tiers` looks answers up on Deezer.
    { type: "track", artist: "Queen" }   answers are songs by that artist
    { type: "album", artist: "..." }     answers are albums by that artist
    (no type)                            answers are artists (the default)
    skip: ["Joe"]                        names too ambiguous to look up; they
                                         keep the tier you gave them by hand
    artistFor: { "Song": "Other Artist" } per-answer artist override
- answers: four tiers, from most to least common. Within each tier, list the
  more popular answers first; the review screen shows them in reverse order
  (most niche first).
- An entry can be a string or an array of [display name, ...alternate names].
  You don't need aliases for capitalisation, punctuation, accents, "&" vs
  "and", a leading "The", or anything in parentheses: matching handles those.

Run `npm run check` after editing to catch duplicates and typos.
*/

export const GENRES = [
  { id: "hiphop", label: "Hip-Hop" },
  { id: "rock", label: "Rock" },
  { id: "pop", label: "Pop" },
  { id: "rnb", label: "R&B / Soul" },
  { id: "country", label: "Country" },
  { id: "electronic", label: "Electronic" },
];

export const ERAS = [
  { id: "classic", label: "Pre-'70s" },
  { id: "70s", label: "'70s" },
  { id: "80s", label: "'80s" },
  { id: "90s", label: "'90s" },
  { id: "00s", label: "2000s" },
  { id: "10s", label: "2010s" },
  { id: "20s", label: "2020s" },
];

export const PROMPTS = [
  // ───────────────────────── Hip-Hop ─────────────────────────
  {
    id: "hiphop-atlanta-rappers",
    genre: "hiphop",
    eras: ["90s", "00s", "10s"],
    text: "Name a rapper or rap group from Atlanta",
    lookup: { skip: ["Rocko", "Unk", "Brad"] },
    answers: {
      common: ["Future", "Migos", ["T.I.", "Tip"], "Ludacris", "Lil Jon", "Lil Nas X", ["Childish Gambino", "Donald Glover"], "Young Thug", "21 Savage", "Lil Baby", "2 Chainz", "B.o.B", "Gucci Mane", "OutKast", "Offset"],
      known: ["Playboi Carti", "Quavo", "Gunna", "Rich Homie Quan", "Lil Yachty", "Waka Flocka Flame", "6LACK", "Rich the Kid", "Takeoff", ["Jeezy", "Young Jeezy"], "JID", "Ying Yang Twins", "CeeLo Green", "Latto"],
      rare: ["Ken Carson", "EarthGang", "Destroy Lonely", "Young Nudy", "Yung Joc", "Big Boi", "Lil Keed", ["André 3000", "Andre"], "Trinidad James", "Pastor Troy", "Young Dro", "Killer Mike", "Dem Franchize Boyz", "Peewee Longway", "Lil Gotit"],
      obscure: ["Goodie Mob", "Ca$h Out", "Crime Mob", "Hunxho", "Young Scooter", "D4L", "Kap G", "Shawty Lo", "Bankroll Fresh", "Bone Crusher", "OJ da Juiceman", "Kilo Ali", "Archie Eversole", "Big Gipp", "Rocko", "Unk"],
    },
  },
  {
    id: "hiphop-wu-tang",
    genre: "hiphop",
    eras: ["90s"],
    text: "Name a member of the Wu-Tang Clan",
    answers: {
      common: ["Method Man", ["Raekwon", "Raekwon the Chef"], ["Ol' Dirty Bastard", "ODB"]],
      known: [["Ghostface Killah", "Ghostface"], "RZA"],
      rare: [["GZA", "The Genius"], "Inspectah Deck", "Cappadonna"],
      obscure: ["Masta Killa", "U-God"],
    },
  },
  {
    id: "hiphop-kendrick-songs",
    genre: "hiphop",
    eras: ["10s", "20s"],
    text: "Name a Kendrick Lamar song",
    lookup: { type: "track", artist: "Kendrick Lamar" },
    answers: {
      common: ["HUMBLE.", "Not Like Us", "Alright", "DNA.", "Swimming Pools (Drank)", "Money Trees"],
      known: ["King Kunta", "Bitch Don't Kill My Vibe", "LOYALTY.", "Backseat Freestyle", "luther", "squabble up", "tv off"],
      rare: ["m.A.A.d city", "Poetic Justice", "The Blacker the Berry", "i", "The Art of Peer Pressure", "FEAR.", "Sing About Me, I'm Dying of Thirst"],
      obscure: ["Rigamortis", "A.D.H.D", "Mother I Sober", "Auntie Diaries", "DUCKWORTH.", "u", "Wesley's Theory"],
    },
  },
  {
    id: "hiphop-nyc-rappers",
    genre: "hiphop",
    eras: ["80s", "90s", "00s", "10s"],
    text: "Name a rapper from New York",
    lookup: { skip: ["Ka"] },
    answers: {
      common: ["50 Cent", "Nicki Minaj", ["Jay-Z", "Hov"], "Cardi B", "A$AP Rocky", ["The Notorious B.I.G.", "Biggie", "Biggie Smalls"], "Pop Smoke", "DMX", "Busta Rhymes", "Nas", "French Montana", ["6ix9ine", "Tekashi 6ix9ine"], "Method Man", "Ja Rule", "Fat Joe", "A Boogie wit da Hoodie"],
      known: ["Prodigy", "Desiigner", "Fabolous", "LL Cool J", "Lloyd Banks", "A$AP Ferg", "MF DOOM", "Joey Bada$$", "Raekwon", "Ice Spice", "Lil' Kim", "Azealia Banks", "Jadakiss", ["Mos Def", "Yasiin Bey"], "Ghostface Killah", "KRS-One", "Fivio Foreign", "Big L", "Talib Kweli"],
      rare: ["Rakim", "Remy Ma", "Bobby Shmurda", "Action Bronson", "Young M.A", "Cam'ron", "Westside Gunn", "Jim Jones", "Q-Tip", "Dave East", ["Big Pun", "Big Punisher"], "Big Daddy Kane", "Styles P", "Slick Rick", "Benny the Butcher", "Foxy Brown", "Grandmaster Flash", "Ma$e"],
      obscure: ["Princess Nokia", "Conway the Machine", "Juelz Santana", "Kool G Rap", "Masta Ace", "Roc Marciano", "Black Rob", "Lord Finesse", "Kurtis Blow", "Kool Keith", "Noreaga", "Sheek Louch", "Melle Mel", "Doug E. Fresh", "Phife Dawg", "Grandmaster Caz", "Ka"],
    },
  },
  {
    id: "hiphop-kanye-albums",
    genre: "hiphop",
    eras: ["00s", "10s", "20s"],
    text: "Name a Kanye West album (solo or collab)",
    lookup: { type: "album", artist: "Kanye West", artistFor: { "Watch the Throne": "JAY-Z", "Kids See Ghosts": "KIDS SEE GHOSTS" } },
    answers: {
      common: ["The College Dropout", "Graduation", ["My Beautiful Dark Twisted Fantasy", "MBDTF"], "Late Registration"],
      known: ["808s & Heartbreak", "Yeezus", ["The Life of Pablo", "TLOP"], "Donda"],
      rare: ["ye", "Jesus Is King", "Watch the Throne"],
      obscure: ["Kids See Ghosts", "Vultures 1", "Vultures 2", "Donda 2"],
    },
  },
  {
    id: "hiphop-west-coast",
    genre: "hiphop",
    eras: ["80s", "90s", "00s", "10s"],
    text: "Name a West Coast (California) rapper",
    lookup: { skip: ["Blu", "Domino"] },
    answers: {
      common: ["Snoop Dogg", "Kendrick Lamar", "Dr. Dre", ["Tupac", "2Pac", "Tupac Shakur"], "Tyga", "Ice Cube", "Doja Cat", "The Game", ["Tyler, the Creator", "Tyler"], "G-Eazy", "YG", "Nate Dogg"],
      known: ["Kid Ink", "Ty Dolla $ign", "Roddy Ricch", "Eazy-E", "ScHoolboy Q", "Saweetie", "Warren G", "Blueface", "Coolio", "E-40", "Nipsey Hussle", "Too $hort"],
      rare: ["Jay Rock", "Earl Sweatshirt", "Vince Staples", "Kurupt", "DJ Quik", "Ab-Soul", "Mozzy", "Daz Dillinger", "MC Eiht", "Spice 1", "B-Real", "Suga Free", "Larry June", "Shoreline Mafia", "Ice-T"],
      obscure: ["Mac Dre", "Del the Funky Homosapien", "Murs", "Andre Nickatina", "Dom Kennedy", "Drakeo the Ruler", "Tone Lōc", "Lil B", "Keak da Sneak", "Kamaiyah", "Aceyalone", "Blu", "Domino"],
    },
  },
  {
    id: "hiphop-lil-rappers",
    genre: "hiphop",
    eras: ["00s", "10s", "20s"],
    text: "Name a rapper with \"Lil\" in their name",
    answers: {
      common: ["Lil Wayne", "Lil Jon", "Lil Nas X", "Lil Baby", "Lil Peep", "Lil Uzi Vert", "Lil Tecca", "Lil Pump", "Lil Durk"],
      known: ["Lil Tjay", "Lil Yachty", "Lil Mosey", "Lil Skies", "Lil Xan", ["Lil Bow Wow", "Bow Wow"], "Lil' Kim"],
      rare: ["Lil Twist", "Lil Tracy", ["Lil Boosie", "Boosie"], "Lil Mama", "Lil Dicky", "Lil Darkie", "Lil Loaded", "Lil Scrappy", "Lil Wyte", "Lil Rob", "Lil Keed", "Lil Flip", "Lil Keke"],
      obscure: ["Lil Gotit", "Lil Reese", "Lil Bibby", "Lil Poppa", "Lil B", "Lil Gnar", "Lil Romeo", "Lil Troy", "Lil Zane"],
    },
  },
  {
    id: "hiphop-drake-songs",
    genre: "hiphop",
    eras: ["10s", "20s"],
    text: "Name a Drake song",
    lookup: { type: "track", artist: "Drake" },
    answers: {
      common: ["Hotline Bling", "God's Plan", "One Dance", "Started from the Bottom", "In My Feelings", "Passionfruit"],
      known: ["Hold On, We're Going Home", "Nice for What", "Marvins Room", "Headlines", "Take Care", "Rich Flex"],
      rare: ["Furthest Thing", "Jimmy Cooks", "Know Yourself", "0 to 100 / The Catch Up", "Teenage Fever", "Controlla"],
      obscure: ["Paris Morton Music", "Look What You've Done", "Successful", "Days in the East", "Club Paradise", "Do Not Disturb"],
    },
  },

  // ───────────────────────── Rock ─────────────────────────
  {
    id: "rock-grunge-bands",
    genre: "rock",
    eras: ["90s"],
    text: "Name a band from the '90s Seattle grunge scene",
    lookup: { skip: ["Tad", "Brad", "Truly", "Satchel", "Seaweed", "Swallow"] },
    answers: {
      common: ["Nirvana", "Foo Fighters", "Pearl Jam", "Soundgarden", "Alice in Chains", "Temple of the Dog", "Melvins"],
      known: ["The Presidents of the United States of America", "Mudhoney", "Mad Season", "Mother Love Bone", "Candlebox", "Screaming Trees", "Sunny Day Real Estate"],
      rare: ["7 Year Bitch", "Green River", "The Gits", "Skin Yard", "Gruntruck", "Love Battery", "Malfunkshun", "Tad"],
      obscure: ["Sweet Water", "Hammerbox", "Fastbacks", "The U-Men", "My Sister's Machine", "Coffin Break", "Blood Circus", "Truly", "Brad", "Satchel", "Seaweed"],
    },
  },
  {
    id: "rock-beatles-songs",
    genre: "rock",
    eras: ["classic"],
    text: "Name a Beatles song",
    lookup: { type: "track", artist: "The Beatles" },
    answers: {
      common: ["Hey Jude", "Let It Be", "Yesterday", "Come Together", "Here Comes the Sun", "Yellow Submarine", "Help!", "I Want to Hold Your Hand"],
      known: ["Strawberry Fields Forever", "Penny Lane", "Eleanor Rigby", "A Hard Day's Night", "Twist and Shout", "Something", "Blackbird", "All You Need Is Love", "Get Back"],
      rare: ["Norwegian Wood", "In My Life", "While My Guitar Gently Weeps", "Ticket to Ride", "Day Tripper", "Lucy in the Sky with Diamonds", "Paperback Writer", "I Am the Walrus", "Dear Prudence"],
      obscure: ["Rain", "Tomorrow Never Knows", "Dig a Pony", "Hey Bulldog", "Happiness Is a Warm Gun", "Baby's in Black", "Savoy Truffle"],
    },
  },
  {
    id: "rock-uk-classic-bands",
    genre: "rock",
    eras: ["classic", "70s"],
    text: "Name a classic rock band from the UK",
    lookup: { skip: ["Yes", "Free", "Family", "Traffic", "Faces", "The Move", "Cream", "Wings", "Caravan", "Argent", "The Animals"] },
    answers: {
      common: ["Queen", "The Beatles", "The Rolling Stones", "Pink Floyd", "Led Zeppelin", "The Police", "Black Sabbath", "Dire Straits", "The Who", "Deep Purple", "Fleetwood Mac", "The Clash"],
      known: ["Supertramp", "Judas Priest", "Genesis", "Def Leppard", "The Kinks", "Sex Pistols", ["Electric Light Orchestra", "ELO"], "Jethro Tull", "King Crimson", "Status Quo", "Roxy Music", "T. Rex", "The Animals", "Wings"],
      rare: ["Emerson, Lake & Palmer", "Uriah Heep", "Ten Years After", "Bad Company", "The Moody Blues", "The Hollies", "The Yardbirds", "Slade", "The Zombies", "10cc", "Procol Harum", "Gentle Giant", "Cream", "Yes", "Free", "Faces", "Traffic"],
      obscure: ["Wishbone Ash", "Small Faces", "Hawkwind", "Van der Graaf Generator", "The Spencer Davis Group", "Humble Pie", "Mott the Hoople", "Badfinger", "The Pretty Things", "Budgie", "Atomic Rooster", "The Groundhogs", "The Move", "Family", "Caravan", "Argent"],
    },
  },
  {
    id: "rock-queen-songs",
    genre: "rock",
    eras: ["70s", "80s"],
    text: "Name a Queen song",
    lookup: { type: "track", artist: "Queen" },
    answers: {
      common: ["Bohemian Rhapsody", "We Will Rock You", "We Are the Champions", "Don't Stop Me Now", "Another One Bites the Dust", "Under Pressure"],
      known: ["Somebody to Love", "Killer Queen", "Radio Ga Ga", "I Want to Break Free", "Fat Bottomed Girls", "Bicycle Race", "Crazy Little Thing Called Love"],
      rare: ["Who Wants to Live Forever", "The Show Must Go On", "A Kind of Magic", "Innuendo", "You're My Best Friend", "Love of My Life"],
      obscure: ["'39", "Seven Seas of Rhye", "Spread Your Wings", "Tie Your Mother Down", "The Prophet's Song", "Ogre Battle"],
    },
  },
  {
    id: "rock-2000s-indie",
    genre: "rock",
    eras: ["00s"],
    text: "Name a 2000s indie rock or garage/post-punk revival band",
    lookup: { skip: ["Clinic", "The National", "Jet", "The View", "Elefant"] },
    answers: {
      common: ["Arctic Monkeys", "Kings of Leon", "The Killers", "Keane", "The Strokes", "The White Stripes", "Snow Patrol", "MGMT", "Franz Ferdinand", "The Black Keys", "The Kooks", "Arcade Fire", "Interpol", "Vampire Weekend"],
      known: ["Kaiser Chiefs", "Yeah Yeah Yeahs", "Bloc Party", "The Hives", "Editors", "Death Cab for Cutie", "The Libertines", "Modest Mouse", "The Raconteurs", "The Fratellis", "TV on the Radio", "Grizzly Bear", "The National"],
      rare: ["Babyshambles", "Klaxons", "The Shins", "Wilco", "Razorlight", "Cold War Kids", "Animal Collective", "Mando Diao", "The Vines", "The Postal Service", "Bright Eyes", "Spoon", "Of Montreal", "The Bravery", "Yeasayer", "Jet"],
      obscure: ["We Are Scientists", "Maxïmo Park", "The Walkmen", "Tokyo Police Club", "Dirty Projectors", "Ra Ra Riot", "Hot Hot Heat", "Liars", "The Futureheads", "The Rakes", "Art Brut", "The Thermals", "Les Savy Fav", "Clinic", "The View", "Elefant"],
    },
  },
  {
    id: "rock-metal-bands",
    genre: "rock",
    eras: ["70s", "80s", "90s", "00s"],
    text: "Name a heavy metal band",
    lookup: { skip: ["Death", "Sleep", "Ghost", "Exodus", "Emperor", "Obituary", "Mayhem", "Sodom", "Pentagram", "Ministry"] },
    answers: {
      common: ["Linkin Park", "Metallica", "System of a Down", "Slipknot", "Iron Maiden", "Black Sabbath", "Rammstein", ["Avenged Sevenfold", "A7X"], "Megadeth", "Pantera", "Disturbed", "Bring Me the Horizon", "Judas Priest", "Five Finger Death Punch"],
      known: ["Nightwish", "Motörhead", "Deftones", "Slayer", "Sepultura", "Dream Theater", "Tool", "Gojira", "Anthrax", "Lamb of God", "Helloween", "Arch Enemy", "Trivium", "Amon Amarth", "Children of Bodom", "Dio", "Ghost"],
      rare: ["Killswitch Engage", "Cannibal Corpse", "Machine Head", "In Flames", "Testament", "Opeth", "Manowar", "Mastodon", "Static-X", "Behemoth", "Blind Guardian", "Kreator", "Type O Negative", "White Zombie", "Meshuggah", "Korn", "Exodus", "Ministry"],
      obscure: ["Fear Factory", "Morbid Angel", "Napalm Death", "Venom", "Carcass", "Darkthrone", "Bathory", "Electric Wizard", "Celtic Frost", "Candlemass", "Neurosis", "Voivod", "Saint Vitus", "Death", "Sleep", "Mayhem", "Emperor", "Obituary", "Sodom", "Pentagram"],
    },
  },
  {
    id: "rock-nirvana-songs",
    genre: "rock",
    eras: ["90s"],
    text: "Name a Nirvana song",
    lookup: { type: "track", artist: "Nirvana" },
    answers: {
      common: ["Smells Like Teen Spirit", "Come as You Are", "Heart-Shaped Box", "Lithium", "In Bloom"],
      known: ["About a Girl", "The Man Who Sold the World", "All Apologies", "Something in the Way", "Dumb"],
      rare: ["Polly", "Breed", "Lounge Act", "Drain You", "Pennyroyal Tea", "Where Did You Sleep Last Night"],
      obscure: ["Aneurysm", "Sliver", "Negative Creep", "School", "Love Buzz", "Scentless Apprentice", "Dive", "Milk It", "Territorial Pissings"],
    },
  },
  {
    id: "rock-women-fronted",
    genre: "rock",
    eras: ["70s", "80s", "90s", "00s"],
    text: "Name a woman-fronted rock band or a woman rock singer",
    lookup: { skip: ["Metric", "Vixen", "Doro"] },
    answers: {
      common: ["Evanescence", "Paramore", "Janis Joplin", "Gwen Stefani", "Alanis Morissette", "No Doubt", "Blondie", "Hayley Williams", "The Pretty Reckless", "Yeah Yeah Yeahs", ["Joan Jett & the Blackhearts", "The Blackhearts"], "Garbage", "Amy Lee", "Patti Smith"],
      known: ["The Cranberries", "Within Temptation", "PJ Harvey", "Siouxsie and the Banshees", "Halestorm", "Lacuna Coil", "Jefferson Airplane", "Sheryl Crow", "In This Moment", "Flyleaf", "HAIM", "Heart", "Hole", "The Bangles", "Pat Benatar", "St. Vincent", "The Pretenders", "Joan Jett", "The Runaways", "Wolf Alice", "Wet Leg"],
      rare: ["Skunk Anansie", "The Breeders", "The Distillers", "L7", "Courtney Barnett", "Courtney Love", "Lita Ford", "Suzi Quatro", "Big Brother and the Holding Company", "Kittie", "Le Tigre", "Bikini Kill", "Melissa Etheridge", "Brody Dalle", "Veruca Salt", "Sleater-Kinney", "Babes in Toyland", "Shirley Manson", "Karen O", "The Go-Go's", "Debbie Harry", "Metric"],
      obscure: ["Elastica", "The Donnas", "The Slits", "Concrete Blonde", "Girlschool", "X-Ray Spex", "Liz Phair", "Grace Slick", "Throwing Muses", "Cherie Currie", "Letters to Cleo", "The Raincoats", "Chrissie Hynde", "Echobelly", "Hammerbox", "Doro", "Vixen"],
    },
  },

  // ───────────────────────── Pop ─────────────────────────
  {
    id: "pop-michael-jackson-songs",
    genre: "pop",
    eras: ["70s", "80s", "90s"],
    text: "Name a Michael Jackson solo song",
    lookup: { type: "track", artist: "Michael Jackson" },
    answers: {
      common: ["Thriller", "Billie Jean", "Beat It", "Smooth Criminal", "Man in the Mirror", "Bad"],
      known: ["Don't Stop 'Til You Get Enough", "Rock with You", "Black or White", "The Way You Make Me Feel", "Remember the Time"],
      rare: ["Human Nature", ["P.Y.T. (Pretty Young Thing)", "PYT", "Pretty Young Thing"], "Off the Wall", "Dirty Diana", "Earth Song", "They Don't Care About Us"],
      obscure: ["Ben", "Got to Be There", "Leave Me Alone", "Speed Demon", "Liberian Girl", "Stranger in Moscow"],
    },
  },
  {
    id: "pop-taylor-swift-songs",
    genre: "pop",
    eras: ["00s", "10s", "20s"],
    text: "Name a Taylor Swift song",
    lookup: { type: "track", artist: "Taylor Swift" },
    answers: {
      common: ["Shake It Off", "Love Story", "Blank Space", "Anti-Hero", "You Belong with Me", "Cruel Summer", "We Are Never Ever Getting Back Together"],
      known: ["All Too Well", "Style", "Bad Blood", "Look What You Made Me Do", "Cardigan", "Wildest Dreams", "22", "Delicate"],
      rare: ["Mine", "Enchanted", "Willow", "Fifteen", "Teardrops on My Guitar", "Getaway Car", "Lavender Haze", "Our Song", "Fortnight", "Mirrorball"],
      obscure: ["Tim McGraw", "The Last Great American Dynasty", "Dear John", "Clean", "Long Live", "Mary's Song (Oh My My My)", "Seven", "Illicit Affairs", "The Archer"],
    },
  },
  {
    id: "pop-boy-band-members",
    genre: "pop",
    eras: ["90s", "00s", "10s"],
    text: "Name a member of One Direction, *NSYNC or the Backstreet Boys",
    answers: {
      common: [["Justin Timberlake", "JT"], ["Zayn Malik", "Zayn"], ["Harry Styles", "Harry"], ["Liam Payne", "Liam"]],
      known: [["Niall Horan", "Niall"], ["Louis Tomlinson", "Louis"], "Nick Carter", "Brian Littrell"],
      rare: ["AJ McLean", "Kevin Richardson", ["JC Chasez", "JC"], ["Joey Fatone", "Joey"], ["Lance Bass", "Lance"]],
      obscure: [["Howie Dorough", "Howie D", "Howie"], "Chris Kirkpatrick"],
    },
  },
  {
    id: "pop-madonna-songs",
    genre: "pop",
    eras: ["80s", "90s"],
    text: "Name a Madonna song",
    lookup: { type: "track", artist: "Madonna" },
    answers: {
      common: ["Like a Virgin", "Material Girl", "Like a Prayer", "Vogue", "Hung Up", "La Isla Bonita"],
      known: ["Holiday", "Papa Don't Preach", "Express Yourself", "Into the Groove", "Frozen", "Music", "Lucky Star"],
      rare: ["Borderline", "Ray of Light", "Open Your Heart", "Cherish", "Justify My Love", "Take a Bow", "4 Minutes", "Crazy for You", "Live to Tell"],
      obscure: ["Burning Up", "Everybody", "Bedtime Story", "Secret", "Rescue Me", "Deeper and Deeper", "Erotica", "Human Nature"],
    },
  },
  {
    id: "pop-kid-tv-stars",
    genre: "pop",
    eras: ["90s", "00s", "10s"],
    text: "Name a singer who got their start on Disney Channel or Nickelodeon",
    answers: {
      common: ["Ariana Grande", ["Miley Cyrus", "Hannah Montana"], "Demi Lovato", "Justin Timberlake", "Selena Gomez", "Britney Spears", "Christina Aguilera", "Olivia Rodrigo", "Sabrina Carpenter", "Jonas Brothers", "Nick Jonas", "Miranda Cosgrove", "Victoria Justice"],
      known: ["Zendaya", "Dove Cameron", "Bridgit Mendler", "Joe Jonas", "R5", "Hilary Duff", "Sofia Carson", ["Elizabeth Gillies", "Liz Gillies"], "Ross Lynch", "Zac Efron", "Emily Osment", "Vanessa Hudgens"],
      rare: ["Big Time Rush", "Drake Bell", "China Anne McClain", "Kendall Schmidt", "Ashley Tisdale", "Mitchel Musso", "Bella Thorne", "Logan Henderson", ["Leon Thomas", "Leon Thomas III"], "Kevin Jonas", "Jennette McCurdy", ["Aly & AJ", "78violet"], "Laura Marano", "Corbin Bleu", "The Cheetah Girls", "Debby Ryan", "Jordan Fisher"],
      obscure: ["Lucas Grabeel", "Keke Palmer", "JoJo Siwa", "Olivia Holt", "Raven-Symoné", "Sterling Knight", "James Maslow", "Carlos PenaVega", "JC Chasez", "Adrienne Bailon", "Kiely Williams", "Sabrina Bryan", "Daniella Monet"],
    },
  },
  {
    id: "pop-lady-gaga-songs",
    genre: "pop",
    eras: ["00s", "10s", "20s"],
    text: "Name a Lady Gaga song",
    lookup: { type: "track", artist: "Lady Gaga" },
    answers: {
      common: ["Poker Face", "Bad Romance", "Just Dance", "Shallow", "Born This Way", "Telephone"],
      known: ["Paparazzi", "Alejandro", "Applause", "Rain on Me", "Million Reasons", "Die with a Smile", "Abracadabra"],
      rare: ["LoveGame", "The Edge of Glory", "Judas", "Stupid Love", "Hold My Hand", "Bloody Mary", "Always Remember Us This Way"],
      obscure: ["Eh, Eh (Nothing Else I Can Say)", "Marry the Night", "Dance in the Dark", "Do What U Want", "Perfect Illusion", "John Wayne", "Monster", "Speechless"],
    },
  },
  {
    id: "pop-kpop-groups",
    genre: "pop",
    eras: ["10s", "20s"],
    text: "Name a K-pop group",
    lookup: { skip: ["TREASURE", "WINNER", "INFINITE", "Highlight"] },
    answers: {
      common: ["BTS", "BLACKPINK", "TWICE", "Stray Kids", "ITZY", "Red Velvet", "BIGBANG", "GOT7", ["(G)I-DLE", "i-dle"], "SEVENTEEN", "aespa", "EXO", "NewJeans"],
      known: [["TXT", "Tomorrow X Together"], "ATEEZ", "MAMAMOO", "EVERGLOW", "Monsta X", "ENHYPEN", "SHINee", "2NE1", "iKON", "LE SSERAFIM", "Super Junior", ["Girls' Generation", "SNSD"], "IVE", "IZ*ONE", "DAY6", "BABYMONSTER", "ILLIT", "NMIXX", "STAYC", "EXID", "NCT", "T-ara", "THE BOYZ"],
      rare: ["WayV", "Dreamcatcher", "LOONA", "KARD", "CNBLUE", "P1Harmony", "ONEUS", "CLC", "Kep1er", "4MINUTE", "2PM", "Wonder Girls", "f(x)", "FTISLAND", "Apink", "SS501", "BTOB", "BOYNEXTDOOR", "B.A.P", "Xdinary Heroes", "Oh My Girl", "MOMOLAND", "RIIZE", "KARA", ["TVXQ", "DBSK", "Dong Bang Shin Ki"], "TREASURE", "WINNER"],
      obscure: ["SISTAR", "ZEROBASEONE", "Wanna One", "Girl's Day", "Weeekly", "CRAVITY", "fromis_9", "PURPLE KISS", "WJSN", "Brown Eyed Girls", "After School", "I.O.I", "Shinhwa", "miss A", "S.E.S.", "H.O.T.", "Sechs Kies", "Seo Taiji and Boys", "g.o.d", "Fin.K.L", "INFINITE", "Highlight"],
    },
  },
  {
    id: "pop-swedish-pop",
    genre: "pop",
    eras: ["70s", "90s", "00s", "10s"],
    text: "Name a Swedish pop artist or group",
    lookup: { skip: ["Europe", "Kent"] },
    answers: {
      common: ["Avicii", "ABBA", "Swedish House Mafia", "Zara Larsson", "Tove Lo", "Roxette", "Lykke Li", "Icona Pop", "The Cardigans"],
      known: ["Alesso", "Galantis", "Axwell", "Basshunter", "Robyn", "Ace of Base", "First Aid Kit", "Loreen", "The Knife", "José González", "Little Dragon", "Miike Snow", "Peter Bjorn and John", "Eagle-Eye Cherry", "Europe"],
      rare: ["Sebastian Ingrosso", "Steve Angello", "Dr. Alban", "The Tallest Man on Earth", "Neiked", "Seinabo Sey", "Måns Zelmerlöw", "Eric Saade", "Rednex", "Neneh Cherry", "Elliphant", "Veronica Maggio", "E-Type", "Mapei", "Secret Service", "Tove Styrke", "Agnetha Fältskog", "Darin", "Shout Out Louds", "Danny Saucedo", "Max Martin"],
      obscure: ["Army of Lovers", "A-Teens", "Benjamin Ingrosso", "Jens Lekman", "Molly Sandén", "Teddybears", "Lisa Miskovsky", "Carola", ["Anni-Frid Lyngstad", "Frida"], "Benny Andersson", "Charlotte Perrelli", "Cornelia Jakobs", "Björn Ulvaeus", "Kent"],
    },
  },

  // ───────────────────────── R&B / Soul ─────────────────────────
  {
    id: "rnb-90s-acts",
    genre: "rnb",
    eras: ["90s"],
    text: "Name an R&B singer or group that broke out in the '90s",
    lookup: { skip: ["Joe", "Total", "Lauryn Hill", "Next", "Silk", "Case", "Allure", "Immature"] },
    answers: {
      common: ["Usher", "Mariah Carey", "Destiny's Child", "Mary J. Blige", "R. Kelly", "Toni Braxton", "Missy Elliott", "Aaliyah", "Boyz II Men", "Brandy", "TLC", "Maxwell"],
      known: ["Erykah Badu", "Monica", "Ginuwine", "Brian McKnight", "Faith Evans", "Blackstreet", "Jagged Edge", "SWV", "D'Angelo", "Jodeci", "Lauryn Hill"],
      rare: ["112", "Tamia", "Dru Hill", "Mýa", "K-Ci & JoJo", "En Vogue", "Tevin Campbell", "Sisqó", "Montell Jordan", "Xscape", "Bell Biv DeVoe", "Mint Condition", "Joe"],
      obscure: ["Deborah Cox", "H-Town", "Kenny Lattimore", "Kelly Price", "Changing Faces", "702", "Shai", "Color Me Badd", "Hi-Five", "Az Yet", "Monifah", "Total", "Next", "Allure", "Case", "Silk", "Immature"],
    },
  },
  {
    id: "rnb-beyonce-songs",
    genre: "rnb",
    eras: ["00s", "10s", "20s"],
    text: "Name a Beyoncé solo song",
    lookup: { type: "track", artist: "Beyoncé" },
    answers: {
      common: ["Crazy in Love", "Single Ladies (Put a Ring on It)", "Halo", "Formation", "Irreplaceable", "Texas Hold 'Em", "Drunk in Love"],
      known: ["Love On Top", "Run the World (Girls)", "If I Were a Boy", "Sorry", "Partition", "Baby Boy", "Deja Vu", "Break My Soul", "Cuff It"],
      rare: ["Hold Up", "Countdown", "Naughty Girl", "XO", "Me, Myself and I", "Sweet Dreams", "Freedom", "Daddy Lessons", "Upgrade U"],
      obscure: ["1+1", "Party", "Video Phone", "Ring the Alarm", "Blow", "Haunted", "Pray You Catch Me", "Flaws and All", "Diva", "Green Light"],
    },
  },
  {
    id: "rnb-motown-acts",
    genre: "rnb",
    eras: ["classic", "70s"],
    text: "Name a Motown artist or group",
    lookup: { skip: ["The Originals"] },
    answers: {
      common: ["Stevie Wonder", "Marvin Gaye", ["The Jackson 5", "Jackson Five"], "Lionel Richie", "Diana Ross", "The Temptations", "The Commodores", "The Supremes", "The Four Tops"],
      known: ["Michael Jackson", "Boyz II Men", "Rick James", "Gladys Knight & the Pips", "Smokey Robinson", "Tammi Terrell", "The Spinners", "Teena Marie", "Mary Wells", "Edwin Starr", "The Marvelettes", "DeBarge"],
      rare: [["The Miracles", "Smokey Robinson & the Miracles"], "David Ruffin", "Mary Wilson", "Thelma Houston", "Rare Earth", "The Contours", "Jimmy Ruffin", "Eddie Kendricks", "The Velvelettes", ["Martha and the Vandellas", "Martha Reeves"], "Jr. Walker & the All Stars"],
      obscure: ["The Undisputed Truth", "The Elgins", "Barrett Strong", "Brenda Holloway", "Kim Weston", "Syreeta", "Charlene", "High Inergy", "Shorty Long", "Florence Ballard", "The Originals"],
    },
  },
  {
    id: "rnb-2010s-breakouts",
    genre: "rnb",
    eras: ["10s"],
    text: "Name an R&B artist who broke out in the 2010s",
    lookup: { skip: ["Syd"] },
    answers: {
      common: ["The Weeknd", "Khalid", "SZA", "Jhené Aiko", "Frank Ocean", "Bryson Tiller", "H.E.R.", "PartyNextDoor", "Ella Mai", "Kehlani", "Summer Walker"],
      known: ["Ty Dolla $ign", "Jorja Smith", "Tory Lanez", "Miguel", "Kali Uchis", "Tinashe", "Daniel Caesar", "Normani", "6LACK", "August Alsina", "Brent Faiyaz", "Giveon", "Steve Lacy", "Anderson .Paak", "Teyana Taylor"],
      rare: ["Jacquees", "Janelle Monáe", "FKA twigs", "Chloe x Halle", "Masego", "Mahalia", "Kiana Ledé", "Queen Naija", "Ari Lennox", "Leon Bridges", "Sampha", "Sevyn Streeter", "The Internet", "Blood Orange"],
      obscure: ["Sabrina Claudio", "Snoh Aalegra", "dvsn", "Lucky Daye", "Alina Baraz", "Majid Jordan", "Yebba", "Ravyn Lenae", "Kelela", "Moses Sumney", "Emotional Oranges", "Jamila Woods", "Kevin Ross", "Syd"],
    },
  },
  {
    id: "rnb-prince-songs",
    genre: "rnb",
    eras: ["80s", "90s"],
    text: "Name a Prince song",
    lookup: { type: "track", artist: "Prince" },
    answers: {
      common: ["Purple Rain", "When Doves Cry", "Kiss", "Little Red Corvette", "1999", "Let's Go Crazy"],
      known: ["Raspberry Beret", "I Wanna Be Your Lover", "Cream", "Diamonds and Pearls", "The Most Beautiful Girl in the World", "Sign o' the Times", "Batdance"],
      rare: ["Delirious", "U Got the Look", "I Would Die 4 U", "Alphabet St.", "Controversy", "Darling Nikki", "Pop Life", "Gett Off", "Nothing Compares 2 U"],
      obscure: ["Sometimes It Snows in April", "Adore", "Erotic City", "Starfish and Coffee", "If I Was Your Girlfriend", "The Beautiful Ones", "Dirty Mind", "Soft and Wet"],
    },
  },
  {
    id: "rnb-neo-soul",
    genre: "rnb",
    eras: ["90s", "00s"],
    text: "Name a neo-soul artist",
    lookup: { skip: ["Res", "Lauryn Hill", "Kem", "Joi"] },
    answers: {
      common: ["Alicia Keys", "John Legend", "Maxwell", "Erykah Badu", "Anthony Hamilton", "Jill Scott", "D'Angelo", "Musiq Soulchild", "Lauryn Hill"],
      known: ["Jaheim", "Corinne Bailey Rae", "Raphael Saadiq", "Macy Gray", "India.Arie", "Angie Stone", "Leela James", "Tony! Toni! Toné!", "Hiatus Kaiyote", "Ledisi"],
      rare: ["Chrisette Michele", "Raheem DeVaughn", "Marsha Ambrosius", "Lalah Hathaway", "Floetry", "Meshell Ndegeocello", "Dwele", "Bilal", "Goapele", "Amel Larrieux", "Calvin Richardson", "Eric Roberson", "Kem"],
      obscure: ["Georgia Anne Muldrow", "Rahsaan Patterson", "Glenn Lewis", "Kindred the Family Soul", "Van Hunt", "N'Dambi", "Jaguar Wright", "Sy Smith", "Avery*Sunshine", "Res", "Joi"],
    },
  },
  {
    id: "rnb-usher-songs",
    genre: "rnb",
    eras: ["90s", "00s", "10s"],
    text: "Name an Usher song",
    lookup: { type: "track", artist: "Usher" },
    answers: {
      common: ["Yeah!", "U Remind Me", "Burn", "OMG", "DJ Got Us Fallin' in Love", "My Boo"],
      known: ["Confessions Part II", "You Make Me Wanna...", "U Got It Bad", "Nice & Slow", "Love in This Club", "Climax", "Caught Up"],
      rare: ["Scream", "More", "Hey Daddy (Daddy's Home)", "Papers", "There Goes My Baby", "U Don't Have to Call", "Good Kisser", "Pop Ya Collar"],
      obscure: ["Think of You", "Can U Handle It?", "Superstar", "Trading Places", "Moving Mountains", "I Don't Mind", "Bad Girl", "My Way", "Call Me a Mack"],
    },
  },
  {
    id: "rnb-whitney-songs",
    genre: "rnb",
    eras: ["80s", "90s"],
    text: "Name a Whitney Houston song",
    lookup: { type: "track", artist: "Whitney Houston" },
    answers: {
      common: ["I Will Always Love You", "I Wanna Dance with Somebody (Who Loves Me)", "Greatest Love of All", "How Will I Know"],
      known: ["I Have Nothing", "Saving All My Love for You", "I'm Every Woman", "It's Not Right but It's Okay", "My Love Is Your Love", "One Moment in Time"],
      rare: ["So Emotional", "Exhale (Shoop Shoop)", "Run to You", "Where Do Broken Hearts Go", "Didn't We Almost Have It All", "Heartbreak Hotel", "Queen of the Night", "I'm Your Baby Tonight"],
      obscure: ["You Give Good Love", "All the Man That I Need", "Love Will Save the Day", "Step by Step", "Million Dollar Bill", "I Look to You"],
    },
  },

  // ───────────────────────── Country ─────────────────────────
  {
    id: "country-johnny-cash-songs",
    genre: "country",
    eras: ["classic", "70s"],
    text: "Name a Johnny Cash song",
    lookup: { type: "track", artist: "Johnny Cash" },
    answers: {
      common: ["Ring of Fire", "Folsom Prison Blues", "I Walk the Line", "Hurt"],
      known: ["A Boy Named Sue", "Man in Black", "Jackson", "Get Rhythm"],
      rare: ["One Piece at a Time", "Sunday Mornin' Comin' Down", "Big River", "Ghost Riders in the Sky"],
      obscure: ["Cocaine Blues", "I Still Miss Someone", "Five Feet High and Rising", "Hey Porter", "Delia's Gone"],
    },
  },
  {
    id: "country-dolly-songs",
    genre: "country",
    eras: ["70s", "80s"],
    text: "Name a Dolly Parton song",
    lookup: { type: "track", artist: "Dolly Parton" },
    answers: {
      common: ["Jolene", "9 to 5", "I Will Always Love You", "Islands in the Stream"],
      known: ["Coat of Many Colors", "Here You Come Again", "Two Doors Down"],
      rare: ["Love Is Like a Butterfly", "Why'd You Come in Here Lookin' Like That", "Applejack", "Light of a Clear Blue Morning", "The Bargain Store"],
      obscure: ["Dumb Blonde", "Touch Your Woman", "My Tennessee Mountain Home", "Down from Dover", "Tennessee Homesick Blues", "Yellow Roses", "Baby I'm Burnin'"],
    },
  },
  {
    id: "country-2010s-breakouts",
    genre: "country",
    eras: ["10s"],
    text: "Name a country artist who broke out in the 2010s",
    lookup: { skip: ["Midland"] },
    answers: {
      common: ["Luke Combs", "Florida Georgia Line", "Chris Stapleton", "Morgan Wallen", "Sam Hunt", "Kane Brown", "Thomas Rhett", "Zach Bryan", "Dan + Shay", "Hunter Hayes", "Maren Morris"],
      known: ["Cole Swindell", "Chase Rice", "Brett Young", "Kacey Musgraves", "Dustin Lynch", "Old Dominion", "Kelsea Ballerini", "Jon Pardi", "Cody Johnson", "Jordan Davis", "Walker Hayes", "Tyler Childers", "Kip Moore", "Carly Pearce", "Scotty McCreery", "Brett Eldredge"],
      rare: ["Cassadee Pope", "Riley Green", "Maddie & Tae", "Colter Wall", "Sturgill Simpson", "Gabby Barrett", "Danielle Bradbery", "Lauren Alaina", "Brothers Osborne", "Granger Smith", "Chris Lane", "Ashley McBryde", "Blanco Brown", "Parmalee", "Chris Janson"],
      obscure: ["Russell Dickerson", "Margo Price", "Michael Ray", "Jimmie Allen", "Lindsay Ell", "Ingrid Andress", "LANCO", "Mickey Guyton", "Brent Cobb", "Devin Dawson", "Tenille Townes", "Hailey Whitters", "Runaway June", "Midland"],
    },
  },
  {
    id: "country-garth-songs",
    genre: "country",
    eras: ["90s"],
    text: "Name a Garth Brooks song",
    lookup: { type: "track", artist: "Garth Brooks" },
    answers: {
      common: ["Friends in Low Places", "The Dance", "The Thunder Rolls", "Callin' Baton Rouge"],
      known: ["Two Piña Coladas", "Ain't Goin' Down ('Til the Sun Comes Up)", "Rodeo", "If Tomorrow Never Comes", "Shameless", "Unanswered Prayers"],
      rare: ["Much Too Young (To Feel This Damn Old)", "The River", "Standing Outside the Fire", "Papa Loved Mama", "The Beaches of Cheyenne"],
      obscure: ["Somewhere Other Than the Night", "Wild Horses", "She's Every Woman", "That Summer", "The Red Strokes", "Learning to Live Again", "More Than a Memory"],
    },
  },
  {
    id: "country-outlaw",
    genre: "country",
    eras: ["70s"],
    text: "Name an \"outlaw country\" artist from the '70s",
    answers: {
      common: ["Johnny Cash", "Willie Nelson", "Waylon Jennings", "Merle Haggard", "Kris Kristofferson", "Hank Williams Jr.", "The Highwaymen"],
      known: ["David Allan Coe", "Townes Van Zandt", "Bobby Bare", "Charlie Daniels", "Billy Joe Shaver"],
      rare: ["Johnny Paycheck", "Guy Clark", "Ray Wylie Hubbard", "Jerry Jeff Walker", "Joe Ely", "Michael Martin Murphey", "Jessi Colter", "Gary Stewart", "Mickey Newbury"],
      obscure: ["Doug Sahm", "Lee Clayton", "Sammi Smith", "Terry Allen", "Kinky Friedman", "Steve Young", "Tompall Glaser"],
    },
  },
  {
    id: "country-90s-women",
    genre: "country",
    eras: ["90s"],
    text: "Name a woman who was a country star in the '90s",
    answers: {
      common: ["Shania Twain", "Faith Hill", "Reba McEntire", "LeAnn Rimes", ["The Chicks", "Dixie Chicks"], "Martina McBride", "Alison Krauss", "Lee Ann Womack"],
      known: ["Sara Evans", "Trisha Yearwood", "Shelby Lynne", "Patty Loveless", "Tanya Tucker", "Pam Tillis", "Terri Clark", "Jo Dee Messina", "Mary Chapin Carpenter", "Lorrie Morgan"],
      rare: ["Wynonna", "Michelle Wright", "Deana Carter", "Chely Wright", "Carlene Carter", "Mindy McCready", "SHeDAISY", "Jessica Andrews", "Kathy Mattea"],
      obscure: ["Suzy Bogguss", "Holly Dunn", "Lila McCann", "Linda Davis", "Sherrié Austin", "The Wilkinsons", "Lari White", "Mila Mason", "Stephanie Bentley"],
    },
  },
  {
    id: "country-texas-artists",
    genre: "country",
    eras: ["classic", "70s", "80s", "90s", "00s", "10s"],
    text: "Name a country artist from Texas",
    answers: {
      common: ["Kenny Rogers", "Willie Nelson", "Miranda Lambert", "George Strait", "Waylon Jennings", "LeAnn Rimes", ["The Chicks", "Dixie Chicks"], "Kris Kristofferson", "Maren Morris", "Kacey Musgraves", "Clint Black"],
      known: ["Cody Johnson", "Don Williams", "Jim Reeves", "Midland", "Lee Ann Womack", "Clay Walker", "Cody Jinks", "Mark Chesnutt", "Townes Van Zandt", "Tanya Tucker", "Lyle Lovett", "Aaron Watson", "Koe Wetzel", "Tracy Byrd", "Buck Owens"],
      rare: ["Granger Smith", "Charley Crockett", "Rodney Crowell", "Randy Rogers Band", "Parker McCollum", "Gene Autry", "Kevin Fowler", "Ray Price", "Guy Clark", "Josh Abbott Band", "Wade Bowen", "Robert Earl Keen", "Hayes Carll", "Pat Green", "Billy Joe Shaver"],
      obscure: ["Sunny Sweeney", "Ernest Tubb", "Jack Ingram", "Lefty Frizzell", "Barbara Mandrell", "Joe Ely", "Cory Morrow", "Bob Wills", "Larry Gatlin", "Jimmie Dale Gilmore", "Gary P. Nunn", "Johnny Bush", "Butch Hancock"],
    },
  },
  {
    id: "country-duos-groups",
    genre: "country",
    eras: ["80s", "90s", "00s", "10s"],
    text: "Name a country duo or group",
    lookup: { skip: ["Alabama", "Exile", "Shenandoah", "Midland"] },
    answers: {
      common: [["Lady A", "Lady Antebellum"], "Florida Georgia Line", "Zac Brown Band", "Rascal Flatts", "Brooks & Dunn", "Little Big Town", "Dan + Shay", ["The Chicks", "Dixie Chicks"], "Sugarland", "Old Dominion"],
      known: ["The Band Perry", "Eli Young Band", "Lonestar", "Maddie & Tae", "Montgomery Gentry", "Big & Rich", "Old Crow Medicine Show", "The Judds", "Nitty Gritty Dirt Band", "Brothers Osborne", "Diamond Rio", "The Mavericks", "Sawyer Brown", "Alabama"],
      rare: ["The Bellamy Brothers", "Thompson Square", "Gloriana", "Love and Theft", "Joey + Rory", "The Cadillac Three", "Parmalee", "The Oak Ridge Boys", "High Valley", "The Statler Brothers", "Little Texas", "Blackhawk", "LOCASH", "LANCO", "Confederate Railroad", "The Carter Family", "Steel Magnolia", "Emerson Drive", "Asleep at the Wheel", "Midland"],
      obscure: ["The War and Treaty", "Restless Heart", "The Kentucky Headhunters", "Flatt & Scruggs", "SHeDAISY", "Trick Pony", "The Louvin Brothers", "Ricochet", "Runaway June", "Highway 101", "Sons of the Pioneers", "Sweethearts of the Rodeo", "Pirates of the Mississippi", "The Warren Brothers", "Shenandoah", "Exile"],
    },
  },

  // ───────────────────────── Electronic ─────────────────────────
  {
    id: "electronic-french-artists",
    genre: "electronic",
    eras: ["90s", "00s", "10s"],
    text: "Name a French electronic artist or group",
    lookup: { skip: ["Stardust"] },
    answers: {
      common: ["David Guetta", "DJ Snake", "Daft Punk", "Bob Sinclar", "Martin Solveig", "M83", "Justice", "Kavinsky", "Madeon"],
      known: ["Kungs", "Petit Biscuit", "Ofenbach", "The Avener", "Air", "Gesaffelstein", "Jean-Michel Jarre", "Polo & Pan", "Breakbot", "Mr. Oizo"],
      rare: ["Vitalic", "Møme", "Fakear", "Bon Entendeur", "Vladimir Cauchemar", "Synapson", "Feder", "Worakls", "Rone", "Cassius", "Yuksek", "Étienne de Crécy", "Laurent Garnier", "Carpenter Brut", "SebastiAn", "St Germain", "Agoria", "Perturbator"],
      obscure: ["Cerrone", "Brodinski", "Joachim Pastor", "Modjo", "Para One", "Thomas Bangalter", "Dimitri From Paris", "Alan Braxe", "Kiddy Smile", "Superfunk", "DJ Falcon", "Guy-Manuel de Homem-Christo", "Stardust"],
    },
  },
  {
    id: "electronic-daft-punk-songs",
    genre: "electronic",
    eras: ["90s", "00s", "10s"],
    text: "Name a Daft Punk song",
    lookup: { type: "track", artist: "Daft Punk" },
    answers: {
      common: ["Get Lucky", "One More Time", "Around the World", "Harder, Better, Faster, Stronger"],
      known: ["Digital Love", "Instant Crush", "Something About Us", "Lose Yourself to Dance", "Da Funk", "Robot Rock"],
      rare: ["Aerodynamic", "Technologic", "Giorgio by Moroder", "Voyager", "Derezzed", "Human After All", "Revolution 909"],
      obscure: ["Veridis Quo", "Face to Face", "Burnin'", "Fresh", "Contact", "Television Rules the Nation", "Teachers", "Short Circuit", "Touch"],
    },
  },
  {
    id: "electronic-edm-2010s",
    genre: "electronic",
    eras: ["10s"],
    text: "Name a DJ/producer from the 2010s EDM festival boom",
    answers: {
      common: ["David Guetta", "Calvin Harris", "Avicii", "Major Lazer", "Martin Garrix", "The Chainsmokers", "Tiësto", "Alan Walker", "Skrillex", "Marshmello", "Alesso", "Kygo", "Swedish House Mafia", "Afrojack", "Steve Aoki", "Hardwell"],
      known: ["Dimitri Vegas & Like Mike", "Zedd", "Armin van Buuren", "R3HAB", "Robin Schulz", "Galantis", "Nicky Romero", "Diplo", ["deadmau5", "Deadmouse"], "Lost Frequencies", "Felix Jaehn", "Jonas Blue", "Dillon Francis", "Knife Party"],
      rare: ["Showtek", "DVBBS", "W&W", "Blasterjaxx", "Paul van Dyk", "Dash Berlin", "Madeon", "Cash Cash", "Oliver Heldens", "Flume", ["Axwell & Ingrosso", "Axwell /\\ Ingrosso"], "Don Diablo", "Yellow Claw", "Bassjackers", "Krewella", "Above & Beyond", "Audien", "Fedde Le Grand", "Quintino", "Martin Jensen", "Vicetone", "Kaskade"],
      obscure: ["Seven Lions", "Cheat Codes", "Porter Robinson", "Laidback Luke", "ODESZA", "3LAU", "Ferry Corsten", "Illenium", "Sidney Samson", "Gryffin", "Jauz", "San Holo", "Slushii", "NGHTMRE", "Lost Kings"],
    },
  },
  {
    id: "electronic-detroit-chicago",
    genre: "electronic",
    eras: ["80s", "90s"],
    text: "Name a house or techno pioneer from Chicago or Detroit",
    lookup: { skip: ["Armando"] },
    answers: {
      common: ["Jeff Mills", "Carl Craig", "Moodymann", ["Derrick May", "Rhythim Is Rhythim"], "Frankie Knuckles", "Kevin Saunderson", ["Juan Atkins", "Model 500"]],
      known: [["Green Velvet", "Cajmere"], "Felix da Housecat", "Underground Resistance", "Robert Hood", "Theo Parrish", "Inner City", "Drexciya", "Marshall Jefferson", ["Larry Heard", "Mr. Fingers"]],
      rare: ["DJ Rush", "Octave One", "Kenny Larkin", "DJ Pierre", "Mark Farina", "Paul Johnson", "Chez Damier", "DJ Rashad", "Omar S", "Farley \"Jackmaster\" Funk", "Adonis", "Kyle Hall", "Cybotron", "DJ Funk", "Gene Farris", "Mike Dunn", "Joe Smooth", "Lil Louis", "Phuture"],
      obscure: ["DJ Deeon", "Ron Hardy", "Blake Baxter", "Steve \"Silk\" Hurley", "Derrick Carter", "Stacey Pullen", "Jamie Principle", "Claude Young", "RP Boo", "Traxman", ["Mike Banks", "Mad Mike"], "Armando"],
    },
  },
  {
    id: "electronic-90s-uk",
    genre: "electronic",
    eras: ["90s"],
    text: "Name a '90s UK electronic act (big beat, trip-hop, rave…)",
    lookup: { skip: ["Lamb", "Fluke", "Spooky", "Olive", "Optical", "Sasha", "Fabio"] },
    answers: {
      common: ["The Prodigy", "The Chemical Brothers", ["Fatboy Slim", "Norman Cook"], "Massive Attack", "Faithless", "Aphex Twin", "Portishead", "Carl Cox", "Groove Armada", "Tricky", "Underworld", "Paul Oakenfold", "Basement Jaxx"],
      known: ["Morcheeba", "Boards of Canada", "UNKLE", "Moloko", "Everything but the Girl", "John Digweed", "Pete Tong", "Leftfield", "Orbital", "Death in Vegas", "Shy FX", "Autechre", "The Orb", "Mr. Scruff", "Roni Size", "Sneaker Pimps"],
      rare: ["Plaid", "Squarepusher", "DJ Hype", "Propellerheads", "Goldie", "The Future Sound of London", "808 State", "Coldcut", "The KLF", "Judge Jules", "LTJ Bukem", "William Orbit", "Photek", "Adam F", "Luke Vibert", "µ-Ziq", "MJ Cole", "Bomb the Bass", "LFO", "Lamb", "Sasha"],
      obscure: ["The Shamen", "Dillinja", "Altern-8", "Ed Rush", "Utah Saints", "Artful Dodger", "Grooverider", "Bentley Rhythm Ace", "Baby D", "Alex Reece", "SL2", "N-Joi", "The Aloof", "Source Direct", "Lionrock", "Acen", "Fluke", "Spooky", "Fabio", "Optical", "Olive"],
    },
  },
  {
    id: "electronic-dubstep",
    genre: "electronic",
    eras: ["00s", "10s"],
    text: "Name a dubstep or bass music producer",
    lookup: { skip: ["Distance", "Kahn", "Joker", "Pinch", "Mala", "Coki", "Kompany"] },
    answers: {
      common: ["Skrillex", "Knife Party", "Borgore", "Nero", "Flux Pavilion", "Excision", "Datsik", "Rusko", "Zeds Dead"],
      known: ["Zomboy", "Kill the Noise", "Bassnectar", "Modestep", "Feed Me", "Doctor P", "Burial", "Virtual Riot", "Getter", "12th Planet", "Skream", "Slander", "Rezz"],
      rare: ["Eptic", "Dirtyphonics", "Downlink", "Barely Alive", "Caspa", "Snails", "Must Die!", "Benga", "Subtronics", "Habstrakt", "Liquid Stranger", "Kayzo", "Svdden Death", "Emalkay", "Ganja White Night", "Herobust", "Space Laces"],
      obscure: ["Funtcase", "Mt Eden", "Marauda", "Midnight Tyrannosaurus", "Trampa", "Kode9", "Kryptic Minds", "Plastician", "Digital Mystikz", "Cookie Monsta", "Loefah", "Sukh Knight", "Mala", "Coki", "Distance", "Kahn", "Pinch", "Joker", "Kompany"],
    },
  },
  {
    id: "electronic-80s-synthpop",
    genre: "electronic",
    eras: ["80s"],
    text: "Name an '80s synth-pop band",
    lookup: { skip: ["Japan", "Berlin"] },
    answers: {
      common: ["Depeche Mode", "Duran Duran", "Tears for Fears", "a-ha", "Pet Shop Boys", "New Order", "Eurythmics", ["OMD", "Orchestral Manoeuvres in the Dark"], "Erasure", "Soft Cell", "The Human League"],
      known: ["Simple Minds", "Alphaville", "Kraftwerk", "Talk Talk", "Bronski Beat", "Spandau Ballet", "Kim Wilde", "Frankie Goes to Hollywood", ["Yazoo", "Yaz"], "The Art of Noise", "Devo", "Ultravox", "Visage", "Gary Numan", "Dead or Alive", "A Flock of Seagulls"],
      rare: ["Information Society", "The Communards", "Yello", "Sparks", "Thompson Twins", "Nik Kershaw", "The Buggles", "Howard Jones", "Camouflage", "Propaganda", "Cabaret Voltaire", "Kajagoogoo", "Heaven 17", "Men Without Hats", "When in Rome", "Wang Chung", "Thomas Dolby", "Modern English", "Berlin"],
      obscure: ["China Crisis", "Blancmange", "Real Life", "Kon Kan", "Re-Flex", "Naked Eyes", "Missing Persons", "Fiction Factory", "Vince Clarke", "Telex", "Animotion", "The Associates", "Book of Love", "New Musik", "Freur", "Japan"],
    },
  },
  {
    id: "electronic-uk-modern",
    genre: "electronic",
    eras: ["10s", "20s"],
    text: "Name a UK electronic or dance act from the 2010s or 2020s",
    lookup: { skip: ["Example", "Wilkinson", "Salute", "MK", "Romy"] },
    answers: {
      common: ["Calvin Harris", "Clean Bandit", "Disclosure", "Sigma", "Rudimental", "Four Tet", "Jax Jones", "Bonobo", "Bicep"],
      known: ["Duke Dumont", "Chase & Status", "Chris Lake", "PinkPantheress", "Becky Hill", "Gorgon City", "SBTRKT", "Sub Focus", ["Fred again..", "Fred"], "Joel Corry", "Jamie xx", "Jon Hopkins", "Floating Points", "Camelphat"],
      rare: ["Shift K3Y", "Jamie Jones", "Burial", "Mura Masa", "High Contrast", "Skream", "Riton", "Hot Since 82", "Hudson Mohawke", "Eats Everything", "Patrick Topping", "Hannah Wants", "George FitzGerald", "Joy Orbison", "MK"],
      obscure: ["Nia Archives", "Rustie", "Sammy Virji", "Overmono", "Barry Can't Swim", "Objekt", "Interplanetary Criminal", "Belters Only", "TSHA", "Joy Anonymous", "Ewan McVicar", "Wookie", "Ben UFO", "Example", "Wilkinson", "Romy", "Salute"],
    },
  },
];
