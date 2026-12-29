export const INSTAGRAM = "https://www.instagram.com/celebrate.men/";

/*
  The brand's own accounts are the defaults. Environment variables (see .env.example) override them and hold the
  owner's details, so whoever runs the site never edits this file and `git pull` stays free of conflicts. They are read at build time:
  redeploy after changing one. An empty social link is hidden everywhere on the site.
*/
export const SOCIALS: { name: string; url: string }[] = [
  { name: "Instagram", url: INSTAGRAM },
  { name: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL || "https://www.tiktok.com/@celebratemen" },
  { name: "YouTube", url: "https://www.youtube.com/@CelebrateMen" },
  { name: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/CelebrateMenn/" },
  { name: "X", url: process.env.NEXT_PUBLIC_X_URL || "" },
  { name: "Threads", url: process.env.NEXT_PUBLIC_THREADS_URL || "" },
];
export const liveSocials = () => SOCIALS.filter((s) => s.url);

/* YouTube channels shown in the videos section. Videos themselves are added in /admin/videos. */
export const CHANNELS = [
  { id: "celebratemen", name: "Celebrate Men", url: "https://www.youtube.com/@CelebrateMen", blurb: "Life lessons for every chapter of a man's life." },
  { id: "glowtruth", name: "GlowTruth", url: "https://www.youtube.com/@GlowTruth", blurb: "Hard truths, told kindly, to help you grow." },
] as const;

/* Shown wherever products are listed. Amazon requires its partners to use the first sentence word for word. */
export const AFFILIATE_NOTE =
  "As an Amazon Associate I earn from qualifying purchases. We may also earn a small commission from other stores, at no extra cost to you.";

/* The contact email shows in the site footer, on the privacy page and in letters; the address only in letters. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@celebratemen.co.uk";
export const POSTAL_ADDRESS = process.env.NEXT_PUBLIC_POSTAL_ADDRESS || "";

export type Chapter = {
  id: "beginning" | "weight" | "reckoning";
  name: string;
  from: number;
  to: number;
  day: string;
  voice: string;
  colour: string;
  summary: string;
  themes: string[];
  lines: string[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: "beginning",
    name: "The Beginning",
    from: 18,
    to: 30,
    day: "Monday",
    voice: "a big brother",
    colour: "#efd9a7",
    summary:
      "Finding your feet. Money, purpose, love, friends, and the habits that decide the man you become.",
    themes: ["Habits", "Money", "Friendship", "First love"],
    lines: [
      "Nobody is coming to save you. Good.",
      "Your habits are your future, early.",
      "Pick friends who make you better.",
    ],
  },
  {
    id: "weight",
    name: "The Weight",
    from: 30,
    to: 45,
    day: "Wednesday",
    voice: "a peer",
    colour: "#c9a35b",
    summary:
      "Career, family and responsibility all at once. The quiet pressure most men carry, and how to carry it well.",
    themes: ["Fatherhood", "Work", "Marriage", "Burnout"],
    lines: [
      "Tired is not the same as weak.",
      "Provide, and be there too.",
      "Ask for help before you need it.",
    ],
  },
  {
    id: "reckoning",
    name: "The Reckoning",
    from: 45,
    to: 60,
    day: "Friday",
    voice: "an elder",
    colour: "#d4806a",
    summary:
      "Looking back with honesty and forward with intent. Health, legacy, regret and repair.",
    themes: ["Legacy", "Health", "Repair", "Letting go"],
    lines: [
      "It is not too late to repair it.",
      "Call him before it is too late.",
      "Your body keeps the score now.",
    ],
  },
];

export const chapterForAge = (age: number) =>
  age < 30 ? CHAPTERS[0] : age < 45 ? CHAPTERS[1] : CHAPTERS[2];

export type Reel = { chapter: 0 | 1 | 2; before: string; key: string; after: string; sendTo: string };

export const REELS: Reel[] = [
  { chapter: 0, before: "Nobody is", key: "coming", after: "to save you", sendTo: "your little brother" },
  { chapter: 1, before: "Tired is not the same as", key: "weak", after: "", sendTo: "a friend who never complains" },
  { chapter: 2, before: "Call him", key: "before", after: "it is too late", sendTo: "your dad" },
  { chapter: 0, before: "Your", key: "habits", after: "are your future", sendTo: "someone starting over" },
  { chapter: 1, before: "Provide, and", key: "be there", after: "too", sendTo: "a new father" },
  { chapter: 2, before: "It is not", key: "too late", after: "to repair", sendTo: "the man you look up to" },
];

export const REEL_STEPS = [
  { t: "0–3s", name: "The hook", text: "A line that stops the scroll, spoken and on screen from the first frame." },
  { t: "3–10s", name: "The truth", text: "The lesson, said plainly, before anything else." },
  { t: "10–22s", name: "The story", text: "A small, real moment from a man's life that proves it." },
  { t: "22–28s", name: "The turn", text: "What changes when you see it differently." },
  { t: "28–35s", name: "The line", text: "One sentence worth keeping, and a name to send it to." },
];

export const PRODUCTS = [
  { name: "Field guides", text: "A short, practical guide for each life chapter.", tag: "Free", icon: "book" },
  { name: "Gifts for him", text: "Picks for fathers, brothers and friends.", tag: "Curated", icon: "gift" },
  { name: "Milestones", text: "Birthdays, Father's Day and new chapters.", tag: "Coming soon", icon: "date" },
] as const;

/* The shop page's question: which of these would you buy? Answers are counted by id, so keep an id once it is live. */
export const SHOP_IDEAS = [
  { id: "book", name: "A book about him" },
  { id: "drawing", name: "A drawing of him" },
  { id: "shirt", name: "A shirt" },
  { id: "sculpture", name: "A sculpture" },
] as const;

export const FAQ = [
  {
    q: "Who is Celebrate Men for?",
    a: "Anyone who loves a good man and hasn't told him lately, and the men themselves. Each Reel speaks to one stage of life, from 18 to 60, so you can find the one meant for him, or for you.",
  },
  {
    q: "When do new Reels come out?",
    a: "Monday, Wednesday and Friday at 8am UK time on Instagram, one for each life chapter.",
  },
  {
    q: "Is this therapy or medical advice?",
    a: "No. These are life lessons and honest stories. If you or someone you know is struggling, please speak to a doctor or a local support line.",
  },
  {
    q: "How do I suggest a story?",
    a: "Send us a message on Instagram. Many of our Reels start with something a follower lived through.",
  },
];
