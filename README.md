# Celebrate Men

Website and team dashboard for Celebrate Men, built with Next.js (App Router), Drizzle ORM and Postgres.

- `/` website (the letter sign-up saves to the database)
- `/login` sign in, `/setup` first-run owner account
- `/admin` dashboard: overview, content calendar, subscribers, gift store, team, my account

## Set it up with an AI agent (start here)

Paste this to your agent, for example Claude Code:

```text
Clone https://github.com/ebuka-odih/celebrate-men, read AGENTS.md, and set this site up on my Vercel account.
```

To get later updates, open your agent in the same folder and paste:

```text
Follow section C of AGENTS.md: pull the latest update, test it, and deploy it.
```

**The full agent instructions are in [AGENTS.md](AGENTS.md)**: Vercel project, database, secrets, deploy, checks, updates and fixes.

You'll need a Vercel account and to be there to sign in, agree to the free Neon database, and choose your own password.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3210. The first visit to `/admin` sends you to `/setup` to create the owner account.

Locally there's nothing to install: without `DATABASE_URL` the app uses PGlite, a full Postgres that
runs inside Node and keeps its data in `.data/`. Delete that folder to start fresh.

## Roles

| Role   | Can do |
|--------|--------|
| Owner  | Everything: team, subscriber data and export, content, store |
| Editor | Content calendar and store; can view subscribers |
| Viewer | Read only |

Owners add people from **Team**. New members get a one-time temporary password to share privately
and are asked to choose their own on first sign-in. Once email is set up, "Forgot your password?" on the sign-in page works too. Switching someone off signs them out everywhere.

## Security notes

- Passwords: scrypt with a per-user salt. Sessions: random 256-bit token in an httpOnly cookie;
  only its SHA-256 hash is stored. Sessions last 30 days.
- Sign-in is rate-limited (8 tries per 15 minutes per email and per IP), stored in the database
  so it works on serverless.
- Every server action checks the user's role on the server; middleware only does a quick cookie check.
- `/setup` works once, and in production only with `SETUP_TOKEN`.
- The CSV export escapes cells so spreadsheet apps can't run them as formulas.

## Deploying and updating

[AGENTS.md](AGENTS.md) has the full steps, written so a coding agent can follow them: first deploy to Vercel,
checks, and pulling later updates.

## Running on free tiers

| Piece | Service | Free allowance |
|---|---|---|
| Site, dashboard, API | Vercel Hobby | 100 GB bandwidth/month, serverless functions |
| Database | Neon Free (via Vercel → Storage) | 0.5 GB storage |
| Weekly letter | Resend Free | 3,000 emails/month, 100/day |
| Analytics / search | Google Analytics, Search Console | Free |
| Videos | YouTube embeds | Free |

## Videos and gift shop

- **Videos:** Dashboard → Videos → paste a YouTube or Shorts link, pick Celebrate Men or GlowTruth. The newest 6 per channel show in the homepage "Watch" section.
- **Gift shop:** Dashboard → Gift store → Add an item → paste the Amazon or Walmart product link (plus price if you want, and an image link if you have permission to show the photo; Amazon's partner rules forbid copying photos from its pages) → Publish. Edit changes it later. It appears on the homepage shop and at `/shop` within a moment, with a "Buy on Amazon/Walmart" button. Clicks are counted.
- **Shop question:** `/shop` asks "Which would you buy for him?". Totals show at the bottom of Dashboard → Gift store. The options are `SHOP_IDEAS` in `lib/content.ts`.

## Marketing setup

All of these are environment variables: Vercel → Settings → Environment Variables (then redeploy),
or `.env.local` on your computer. `.env.example` lists them all.

### Weekly letter (Resend), about 15 minutes

1. Sign up at resend.com. Domains → Add domain → add the DNS records it shows at your domain host → wait for "Verified".
2. API Keys → Create API key (Sending access). Set `RESEND_API_KEY`.
3. Set `LETTER_FROM` (e.g. `Celebrate Men <letter@yourdomain.com>`), `EMAIL_SECRET` (run `openssl rand -base64 32`)
   and `NEXT_PUBLIC_SITE_URL`.
4. Dashboard → **The letter**: write, "Send me a test", then an owner presses "Send to N".
   Every email has an unsubscribe link and Gmail's one-click unsubscribe header. If a send stops part-way,
   "Resume sending" carries on from where it stopped without emailing anyone twice.
5. Set `NEXT_PUBLIC_POSTAL_ADDRESS`; `NEXT_PUBLIC_CONTACT_EMAIL` replaces the built-in hello@celebratemen.co.uk (UK and US law want an address in marketing emails).

### Leaving popup

The homepage and shop offer the letter once when a visitor is about to leave: the mouse moves to the top of the window, or on a
phone they scroll back up fast. Closing it hides it for 30 days; signing up hides it for good. These sign-ups show as "Popup"
under Subscribers. Code: `components/site/LeavePopup.tsx`.

### Social links

Instagram, YouTube, TikTok and Facebook are set. Add X and Threads with `NEXT_PUBLIC_X_URL` and `NEXT_PUBLIC_THREADS_URL`; they stay
hidden until then. `NEXT_PUBLIC_TIKTOK_URL` and `NEXT_PUBLIC_FACEBOOK_URL` replace the built-in links.

### Google Analytics, about 5 minutes

analytics.google.com → Admin → Create property → Web stream with your domain → copy the Measurement ID
(`G-…`) into `NEXT_PUBLIC_GA_ID`. Analytics loads only after a visitor presses "Accept" in the cookie banner.

### Google Search Console, about 5 minutes

1. search.google.com/search-console → Add property → **URL prefix** → your site address.
2. Choose **HTML tag**, copy only the `content="…"` value into `GOOGLE_SITE_VERIFICATION`, redeploy, press Verify.
3. Sitemaps → submit `sitemap.xml`.

### Privacy policy

`/privacy`, linked in the footer. It's a plain-English starting point, not legal advice: read it through and
update it if you add tools that collect data.

## Database changes

Edit `db/schema.ts`, then `npm run db:generate` to write a migration into `drizzle/`.

## Claude (MCP)

Claude can run the site's day-to-day through `/api/mcp`, acting as the person who connected it.

1. Dashboard → **My account** → **Connect Claude** → name it, choose what it can do, press the button.
2. Paste the command it shows into a terminal with Claude Code installed. The token is shown once.
3. Ask Claude something like "What's planned for this week?" or "Draft Sunday's letter".

| Claude can | Role needed |
|---|---|
| See the overview, Reels, videos, store items and team names | Viewer |
| Plan, edit and delete Reels; add and remove videos; add, edit, publish and delete store items | Editor |
| Write and edit draft letters, email a test copy to you; look up subscribers | Editor |
| Unsubscribe someone | Owner |

Only in the dashboard, never through Claude: emailing or scheduling a letter to the list, the team, passwords,
exporting or deleting subscribers. A connection set to "Only look" can't change anything.

- Connections last a year. Disconnect them under My account. Resetting someone's password or switching them off ends theirs.
- Changes made this way show "(via Claude)" in the activity list.
- It needs a client that can send a token, such as Claude Code. The "custom connector" screen on claude.ai signs in with
  OAuth, which this site doesn't have.
- Code: tools in `lib/server/mcp.ts`; the rules they share with the dashboard in `lib/server/ops/`.

## Scheduled letters

Set `CRON_SECRET` (any long random string). Owners can then pick a day next to a draft, and `/api/cron` sends it that morning:
from 8:00 UTC, and on Vercel's free plan any time in that hour. Editing a scheduled letter clears its schedule. If a send
stops part-way it waits for an owner to press "Resume sending".

## Tests

`npm test` builds the site, then checks Claude's access, letters, scheduling and password reset against a throwaway
database and a fake email service. It takes about a minute and never touches `.data/`.

To run them on real Postgres, the same driver as production, give it an empty database on your computer:
`createdb cm_test`, then `TEST_DATABASE_URL=postgres://localhost/cm_test npm test`. Do this before pushing anything that touches queries.

## Not built yet

- Instagram stats and Notion calendar sync
- Signing in to Claude's web connector with OAuth
