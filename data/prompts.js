export const GENRES = [
  { id: "hiphop", label: "Hip-Hop" },
  { id: "rock", label: "Rock" },
  { id: "pop", label: "Pop" },
  { id: "rnb", label: "R&B" },
  { id: "country", label: "Country" },
  { id: "electronic", label: "Electronic" },
];

export const PROMPTS = [
  {
    id: "hiphop-atlanta-rappers",
    genre: "hiphop",
    text: "Name a rapper from Atlanta",
    answers: {
      common: ["Future", "Gucci Mane", "Lil Baby", "Ludacris", ["T.I.", "TI"], "21 Savage", "Young Thug"],
      known: ["Gunna", "Lil Jon", "Big Boi", ["André 3000", "Andre 3000"], "Killer Mike", "2 Chainz", "Playboi Carti"],
      rare: ["Young Nudy", "JID", "Jeezy", "Lil Keed", "EarthGang"],
      obscure: ["Pastor Troy", "Kilo Ali", ["Ca$h Out", "Cash Out"], "Bankroll Fresh"],
    },
  },
  {
    id: "rock-grunge-bands",
    genre: "rock",
    text: "Name a band from the '90s Seattle grunge scene",
    answers: {
      common: ["Nirvana", "Pearl Jam", "Soundgarden", "Alice in Chains"],
      known: ["Mudhoney", "Screaming Trees", "Temple of the Dog", "Mother Love Bone", "Melvins"],
      rare: ["Green River", "The Gits", "7 Year Bitch", "Tad", "Mad Season"],
      obscure: ["Malfunkshun", "Skin Yard", "Love Battery", "Hammerbox", "The U-Men"],
    },
  },
  {
    id: "pop-michael-jackson-songs",
    genre: "pop",
    text: "Name a Michael Jackson solo song",
    answers: {
      common: ["Thriller", "Billie Jean", "Beat It", "Smooth Criminal", "Man in the Mirror", "Bad"],
      known: ["Don't Stop 'Til You Get Enough", "Rock with You", "Black or White", "The Way You Make Me Feel", "Remember the Time"],
      rare: ["Human Nature", ["P.Y.T. (Pretty Young Thing)", "PYT", "Pretty Young Thing"], "Off the Wall", "Dirty Diana", "Earth Song"],
      obscure: ["Ben", "Got to Be There", "Leave Me Alone", "Speed Demon", "Liberian Girl", "Stranger in Moscow"],
    },
  },
  {
    id: "rnb-90s-acts",
    genre: "rnb",
    text: "Name an R&B singer or group that broke out in the '90s",
    answers: {
      common: ["Usher", "Aaliyah", "Brandy", "TLC", "Boyz II Men", "Monica"],
      known: ["Toni Braxton", "Mary J. Blige", "Lauryn Hill", ["D'Angelo", "DAngelo"], "Erykah Badu", "Destiny's Child"],
      rare: ["Jodeci", "SWV", "Ginuwine", "Joe", "Tevin Campbell", "Brian McKnight"],
      obscure: ["Total", "Dru Hill", "112", "Xscape", "Shai", "Az Yet", "Changing Faces"],
    },
  },
  {
    id: "country-johnny-cash-songs",
    genre: "country",
    text: "Name a Johnny Cash song",
    answers: {
      common: ["Ring of Fire", "Folsom Prison Blues", "I Walk the Line", "Hurt"],
      known: ["A Boy Named Sue", "Man in Black", "Jackson", "Get Rhythm"],
      rare: ["One Piece at a Time", "Sunday Mornin' Comin' Down", "Big River", "Ghost Riders in the Sky"],
      obscure: ["Cocaine Blues", "I Still Miss Someone", "Five Feet High and Rising", "Hey Porter", "Delia's Gone"],
    },
  },
  {
    id: "electronic-french-artists",
    genre: "electronic",
    text: "Name a French electronic artist or group",
    answers: {
      common: ["Daft Punk", "David Guetta", "DJ Snake", "Justice"],
      known: ["Air", "M83", "Kavinsky", "Madeon", "Martin Solveig", "Bob Sinclar"],
      rare: ["Gesaffelstein", "Breakbot", "Cassius", "Mr. Oizo", "Kungs"],
      obscure: ["SebastiAn", "Stardust", "Cerrone", "Laurent Garnier", "Vitalic"],
    },
  },
];
