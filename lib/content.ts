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
  { id: "celebratemen", name: "Celebrate Men", url: "https://www.youtube.com/@CelebrateMen", blurb: "Short stories about good men, and the people who should tell them." },
  { id: "glowtruth", name: "GlowTruth", url: "https://www.youtube.com/@GlowTruth", blurb: "Hard truths, told kindly, to help you grow." },
] as const;

/* Shown wherever products are listed. Amazon requires its partners to use the first sentence word for word. */
export const AFFILIATE_NOTE =
  "As an Amazon Associate I earn from qualifying purchases. We may also earn a small commission from other stores, at no extra cost to you.";

/* The contact email shows in the site footer, on the privacy page and in letters; the address only in letters. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@celebratemen.co.uk";
export const POSTAL_ADDRESS = process.env.NEXT_PUBLIC_POSTAL_ADDRESS || "";

/* The week's three Reels, each at 8am UK. Chapters are the ages a story is about, not the day it goes out. */
export const SLOTS = [
  { day: "Monday", name: "Tell him", text: "For the people who love him", colour: "#efd9a7" },
  { day: "Wednesday", name: "Good men", text: "Family moments, warm and positive", colour: "#c9a35b" },
  { day: "Friday", name: "For him", text: "For the man himself. Send it to him", colour: "#d4806a" },
];

export type Chapter = {
  id: "beginning" | "weight" | "reckoning";
  name: string;
  from: number;
  to: number;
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
    colour: "#efd9a7",
    summary:
      "He is finding his feet: first job, first rent, first real knocks. He won't say how hard he is trying, so tell him you can see it.",
    themes: ["Habits", "Money", "Friendship", "First love"],
    lines: [
      "He is trying harder than he lets on.",
      "Tell him you're proud. Don't wait for a reason.",
      "He'll remember who believed in him first.",
    ],
  },
  {
    id: "weight",
    name: "The Weight",
    from: 30,
    to: 45,
    colour: "#c9a35b",
    summary:
      "Career, family and responsibility all at once. He shows his love in small things, and hardly anyone thanks him for them.",
    themes: ["Fatherhood", "Work", "Marriage", "Burnout"],
    lines: [
      "He checked the door twice. That was love.",
      "He walks in tired, and he's Dad again.",
      "Thank him for one small thing today.",
    ],
  },
  {
    id: "reckoning",
    name: "The Reckoning",
    from: 45,
    to: 60,
    colour: "#d4806a",
    summary:
      "Years of lifts, early alarms and fixed boilers are behind him. Ask him about them while he can tell you.",
    themes: ["Legacy", "Health", "Repair", "Letting go"],
    lines: [
      "He never counted the lifts. So you count.",
      "Ask him what it cost. Write it down.",
      "Tell him while he can hear it.",
    ],
  },
];

export const chapterForAge = (age: number) =>
  age < 30 ? CHAPTERS[0] : age < 45 ? CHAPTERS[1] : CHAPTERS[2];

export type Reel = { chapter: 0 | 1 | 2; before: string; key: string; after: string; sendTo: string };

/* Each cover speaks to him, so sending it is how someone tells him. */
export const REELS: Reel[] = [
  { chapter: 0, before: "Nobody said it. We are", key: "proud", after: "of you", sendTo: "your little brother" },
  { chapter: 1, before: "You checked the", key: "door", after: "twice. We noticed", sendTo: "your husband" },
  { chapter: 2, before: "A thousand", key: "lifts", after: "and you never counted", sendTo: "your dad" },
  { chapter: 0, before: "You", key: "kept going", after: "when it was hard", sendTo: "a friend starting over" },
  { chapter: 1, before: "First year as a", key: "dad.", after: "Well done", sendTo: "a new father" },
  { chapter: 2, before: "You", key: "stepped in", after: "when you didn't have to", sendTo: "the man who raised you" },
];

export const REEL_STEPS = [
  { t: "0–3s", name: "The hook", text: "A line that stops the scroll, spoken and on screen from the first frame." },
  { t: "3–10s", name: "The truth", text: "What he did, said plainly, before anything else." },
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
    a: "Anyone who loves a good man and hasn't told him lately, and the men themselves. The stories follow men from 18 to 60, so you can find the one meant for him, or for you.",
  },
  {
    q: "When do new Reels come out?",
    a: "Monday, Wednesday and Friday at 8am UK time on Instagram. Monday is for the people who love him, Wednesday is about good men, and Friday is for the man himself.",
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
