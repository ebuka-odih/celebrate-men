# Agent guide: set up, deploy and update Celebrate Men

You are setting this site up for its new owner, on **their** Vercel account. Next.js 15, Drizzle ORM, Postgres.
What each feature does is in [README.md](README.md).

- First time here: do **A**, then **B**.
- Site already live: do **C**.

## Rules

1. **Don't edit tracked files to configure the site.** Everything owner-specific is an environment variable
   ([.env.example](.env.example) explains each one). That keeps `git pull` free of conflicts.
2. This repository is public. Never commit secrets. `.env*` files are ignored, except `.env.example`.
3. Never use the live database for local work or tests. Leave `DATABASE_URL` out of `.env.local`.
4. Ask the owner before anything that costs money, accepts terms or deletes data.
5. The owner types their own passwords. Don't ask for them.

## What to ask the owner first

- Which Vercel account or team to use. They sign in themselves when `vercel login` opens the browser.
- OK to accept Neon's terms and create a database on its **free** plan?
- Which database region is nearest their visitors: `iad1`, `cle1`, `pdx1`, `fra1`, `lhr1`, `gru1`, `sin1` or `syd1`.

Email, domain and analytics can wait. The site works without them.

## A. Check it on this computer

Needs Node 22 or newer. No database install needed.

```bash
git clone https://github.com/ebuka-odih/celebrate-men.git
cd celebrate-men
npm ci
npm test
```

`npm test` builds the site and runs every end-to-end test on a throwaway database, in about a minute.
If it fails, stop and report the output. To look around locally: `npm run dev`, then http://localhost:3210.

## B. First deploy to Vercel

Run everything from the repository folder.

**1. Sign in and create the project**

```bash
npm i -g vercel@latest
vercel login
vercel project add celebrate-men
vercel link --yes --project celebrate-men
```

If the owner has several teams, add `--scope <team>` to every `vercel` command. If the name is taken in their account, pick another.

**2. Add the database** (after the owner agrees)

```bash
vercel integration accept-terms neon
vercel integration add neon --name celebrate-men-db --billing-plan free_v3 --meta region=iad1 --meta auth=false -e production --no-env-pull
vercel env ls production
```

- Change `iad1` to the region they chose.
- `DATABASE_URL` must be in the list before you go on. If the command can't finish, the owner can do it in the
  browser: Vercel → the project → Storage → Create → Neon → connect to **Production** only.
- Keep `-e production` and `--no-env-pull`. Without them, preview builds and local work would use the live database.
- Any other Postgres works too: add its pooled connection string as `DATABASE_URL` for production.

**3. Create the secrets**

```bash
umask 077
for k in SETUP_TOKEN EMAIL_SECRET CRON_SECRET; do echo "$k=$(openssl rand -hex 32)"; done > .env.setup
while IFS='=' read -r k v; do printf '%s' "$v" | vercel env add "$k" production --sensitive; done < .env.setup
```

Run this once. `.env.setup` is ignored by git and Vercel. Never change `EMAIL_SECRET` after letters have gone out, or their
unsubscribe links stop working.

**4. Deploy**

```bash
vercel deploy --prod --yes
```

The build updates the database first, then builds the site. The log should say `[migrate] Database is up to date.`
If it says `DATABASE_URL not set, skipping`, step 2 didn't finish: fix it and deploy again.

**5. Check it.** Use the production address, not the one-off deployment address (that one can ask for a Vercel login).

```bash
SITE=https://<production address>
for p in / /shop /privacy /login /setup /sitemap.xml; do curl -s -o /dev/null -w "$p %{http_code}\n" "$SITE$p"; done
curl -s -o /dev/null -w "mcp %{http_code}\n" -X POST "$SITE/api/mcp"
curl -s -o /dev/null -w "cron %{http_code}\n" "$SITE/api/cron"
```

Expect 200 for every page and 401 for `mcp` and `cron`. `/login` shows 307 until the owner account exists (it sends you to
`/setup`), and `/setup` shows 307 afterwards.

**6. Hand over to the owner**

1. They open `/setup`, enter the `SETUP_TOKEN` value from `.env.setup` as the "Setup code", and choose their own email and password.
   Do this straight away: it creates the only owner account.
2. They keep a copy of `.env.setup` in their password manager. Then delete the file.
3. To let Claude run the site: Dashboard → My account → Connect Claude, and paste the command it shows into a terminal.

**7. Optional settings**

Add any of these with `vercel env add NAME production`, then deploy again. They only take effect after a deploy.

| For | Variables |
|---|---|
| Emails: weekly letter, password reset | `RESEND_API_KEY`, `LETTER_FROM`, `LETTER_REPLY_TO` (README → Weekly letter) |
| Contact details in letters and the privacy page | `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_POSTAL_ADDRESS` |
| Social links (Instagram, YouTube, TikTok and Facebook are already set) | `NEXT_PUBLIC_TIKTOK_URL`, `NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_X_URL`, `NEXT_PUBLIC_THREADS_URL` |
| Custom domain | `vercel domains add <domain>`, then `NEXT_PUBLIC_SITE_URL=https://<domain>` |
| Google | `NEXT_PUBLIC_GA_ID`, `GOOGLE_SITE_VERIFICATION` |

## C. Get an update

Updates are pushed to `main`. From the same folder:

```bash
git status --short
git fetch origin
git log --oneline HEAD..origin/main
git diff HEAD origin/main -- .env.example drizzle/
git pull --ff-only
npm ci
npm test
vercel deploy --prod --yes
```

1. `git status` should print nothing. If it lists files, someone edited the code here: ask the owner before going further.
2. `git log` shows what's new. If it's empty, there's nothing to do.
3. New names in `.env.example` are new settings: add the ones the owner wants before deploying.
4. New files in `drizzle/` change the database when you deploy. Take a Neon backup first (Neon console → Branches → create a branch).
5. Deploy only if `npm test` passes. Then repeat the checks in B5.

Videos, shop items, letters, subscribers and team accounts live in the owner's database. Updates don't replace them.

**If an update breaks the site:** run `vercel ls --prod` to find the last good deployment, then `vercel rollback <its address>`.
This doesn't undo database changes. After a rollback Vercel may stop putting new deployments live by itself: once the fix is
deployed, run `vercel promote <new address>`.

**If the owner wants something changed in the code:** open an issue at https://github.com/ebuka-odih/celebrate-men/issues so it
arrives in the next update. Local code changes make later pulls conflict.

## Troubleshooting

| What you see | Fix |
|---|---|
| `npm ci` fails in `esbuild` with "Unknown system error -88" (Mac) | Run `npm ci` again. macOS sometimes refuses a program that was only just written |
| Dashboard or sign-in shows an error, homepage has no videos or shop | `DATABASE_URL` is missing for production. Do B2, then deploy |
| `/setup` asks for `SETUP_TOKEN` to be set | Do B3, then deploy |
| "Setup is already done" | An owner account exists. Sign in at `/login` |
| "Schedule" is missing on a letter | `CRON_SECRET` or the email settings are missing |
| Vercel blocks the deploy because of the commit's author | Make sure the project deploys from this public repository, not a private copy. Otherwise deploy from an export without git history: `mkdir ../cm-deploy && git archive HEAD \| tar -x -C ../cm-deploy && cp -R .vercel ../cm-deploy/ && cd ../cm-deploy && vercel deploy --prod --yes` |

## For whoever maintains this repository

- Work on `main`. Run `npm run typecheck` and `npm test` before every push.
  If queries changed, also run the tests on real Postgres (README → Tests): the local stand-in accepts things the real one rejects.
- A new setting needs an `.env.example` entry, a safe default when it's empty, and a mention in the commit message.
- Database changes: edit `db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`. Never edit an existing one.
  Changes must also work with the previous version of the code.
