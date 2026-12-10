/**
 * Every editable detail of the invitation lives here.
 * Change a value, redeploy, and the whole site follows.
 */

export type Memory = {
  /** Path under /public, e.g. "/photos/first-day.jpg". */
  src: string;
  /** Short handwritten caption. */
  caption: string;
  /** Optional date annotation, written however you like ("Summer 2019"). */
  date?: string;
  /** Show a tiny ladybug on this photo. */
  ladybug?: boolean;
  /** Background-removed PNG/WebP of the same photo, shown as a floating sticker. */
  cutout?: string;
};

export const birthdayConfig = {
  birthdayGirl: "Hasini Selvakumar",
  firstName: "Hasini",
  age: 13,
  theme: "Hasini's 13th Birthday",
  eventType: "Birthday Sleepover",

  startDate: "2026-12-18",
  startTime: "17:00",
  endDate: "2026-12-19",
  /** Departure time on the morning of endDate, e.g. "10:00". null = not decided yet. */
  endTime: null as string | null,
  timezone: "America/Phoenix",
  /** Phoenix does not observe daylight saving, so its offset never changes. */
  utcOffset: "-07:00",

  venue: "7693 W Crabapple Dr",
  city: "Peoria",
  state: "Arizona",

  heroImage: "/images/sunflower-reference.jpg",
  sunflowerModel: "/models/sunflower.glb", // not used: the sunflower is built procedurally in src/three/sunflower.ts
  ladybugModel: "/models/ladybug.glb", // not used: built procedurally in src/three/ladybug.ts

  headline: "Hasini is turning 13!",
  supporting: "A little sunflower magic, a night full of memories.",
  editorial: "One night. A million memories. Thirteen looks good on you.",

  rsvp: {
    /** Guests may say how many people are coming with them. */
    allowPlusOnes: true,
    maxAttendees: 4,
    endpoint: "/api/rsvp",
  },

  /** Photos for the memory journal. Put the files in /public/photos and list them here.
   *  cutout: optional background-removed version in /public/cutouts, shown as a floating sticker. */
  memories: [
    { src: "/photos/peace.jpg", cutout: "/cutouts/peace.webp", caption: "Peace signs, always", ladybug: true },
    { src: "/photos/lei.jpg", cutout: "/cutouts/lei.webp", caption: "Lei'd back", date: "July 3, 2026" },
    { src: "/photos/coast.jpg", cutout: "/cutouts/coast.webp", caption: "Ocean breeze", date: "July 4, 2026", ladybug: true },
    { src: "/photos/palms.jpg", cutout: "/cutouts/palms.webp", caption: "Shrug, but make it tropical", date: "July 4, 2026" },
  ] as Memory[],

  /** Messages revealed when a sunflower is tapped in the garden. */
  gardenMessages: [
    "Thirteen looks good on you.",
    "Stay curious, stay kind, stay you.",
    "May this year be as bright as you are.",
    "Here's to midnight snacks and morning giggles.",
    "Keep growing toward the sun.",
  ],

  sleepover: {
    gift: "Your presence is the present. (But snacks are always welcome.)",
    pillow: "Warning: pillow fights may break out after 10 PM.",
    sunflower: "Wishing Hasini a year full of sunshine and good friends.",
  },

  /** Shown after tapping the ladybug five times. */
  secretMessage:
    "You found the secret ladybug! Psst… whisper “sunflower” to Hasini at the party.",
};

export type BirthdayConfig = typeof birthdayConfig;
