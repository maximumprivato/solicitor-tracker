# Solicitor Apprenticeship Tracker

A tracker for Level 7 solicitor apprenticeship applications (September 2027 intake): every firm from the research file, live deadlines and status, a personal pipeline, application prep and a calendar. It works on a phone and a laptop, and your progress follows you between them once you sign in.

- **Firm data** is the research file in [`data/firms.json`](data/firms.json) (103 firms, 57 with application prep). It is checked when the app is built (`npm run validate:data`); a bad edit stops the build with a message naming the field. Nothing in the app invents firms, dates, salaries or links: anything missing shows as "Unknown".
- **Your progress** (favourites, stages, notes, drafts, to-dos, settings) is saved on the device straight away and, when you're signed in, to your own rows in Supabase.

Stack: Next.js 15 (App Router) and TypeScript on Vercel, Tailwind with shadcn-style Radix components, Supabase (auth + Postgres with Row Level Security), date-fns-tz, zod, lucide-react, framer-motion, @dnd-kit.

---

## 1. Run it on your computer (5 minutes, no accounts needed)

You need [Node.js 20 or newer](https://nodejs.org/) installed.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Without Supabase keys the app runs in **guest mode**: everything works and is saved in this browser only. The header says "Saved on this device".

---

## 2. Turn on accounts and sync (Supabase, about 15 minutes)

### 2.1 Create the Supabase project

1. Go to https://supabase.com, sign up, and click **New project**. Pick a name, a database password (save it somewhere), and the **London (eu-west-2)** region.
2. Wait for it to finish setting up.

### 2.2 Create the tables and security rules

1. In the Supabase dashboard open **SQL Editor → New query**.
2. Open [`supabase/schema.sql`](supabase/schema.sql) from this project, copy all of it, paste it in, and click **Run**. It should say "Success. No rows returned". It is safe to run again later.

This creates the three tables (`applications`, `checklist_items`, `profile`), turns on Row Level Security so each person can only read and write their own rows, enables realtime updates, and adds two small functions (the calendar feed and "delete my account").

### 2.3 Copy your keys into the app

1. In Supabase open **Project Settings → API**.
2. In this project, copy `.env.example` to a new file called `.env.local`.
3. Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`: the **Project URL**
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **anon public** key
   - `NEXT_PUBLIC_SITE_URL`: `http://localhost:3000` for now

Never put the **service_role** key in a variable starting with `NEXT_PUBLIC_`: those are sent to the browser. The app only uses the anon key in the browser; the database rules do the protecting.

### 2.4 Email sign-in (magic link)

1. Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (change it to your Vercel address after deploying)
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` and, later, `https://YOUR-APP.vercel.app/auth/callback`
2. Email sign-in is on by default (**Authentication → Providers → Email**). Supabase's built-in email sender is rate-limited to a few emails an hour, which is fine for one person. For more, add your own SMTP under **Authentication → Emails → SMTP settings**.

### 2.4b Signing in to the iPhone home-screen app

On iPhone, a link in an email opens in Safari, which keeps a separate sign-in from the app added to the home screen. So the app also has password sign-in: sign in once with an email link (in Safari or on a laptop), go to **Settings → Account**, set a password, then in the home-screen app choose **Sign in with a password**. No Supabase changes are needed (email + password is on by default).

(If you set up your own email sender under **Authentication → Emails → SMTP**, you can also add `{{ .Token }}` to the Magic Link template and type the code into the app instead.)

### 2.5 Google sign-in (optional)

The Google button is hidden until you set `NEXT_PUBLIC_ENABLE_GOOGLE=1` in Vercel (after the steps below).


1. In [Google Cloud Console](https://console.cloud.google.com/) create a project, then **APIs & Services → OAuth consent screen** (External, add your email as a test user).
2. **Credentials → Create credentials → OAuth client ID → Web application**. Under **Authorised redirect URIs** paste the callback URL shown in Supabase at **Authentication → Providers → Google** (it looks like `https://YOUR-REF.supabase.co/auth/v1/callback`).
3. Copy the Client ID and Client secret into that Supabase Google provider page and switch it on.

Restart `npm run dev`, click **Sign in to sync**, and you're in. If this device already had guest progress, you'll be asked once whether to import it into the account.

---

## 3. Put it on the internet (Vercel, about 10 minutes)

1. Put this folder in a GitHub repository (GitHub Desktop is the easiest way).
2. Go to https://vercel.com, sign in with GitHub, click **Add New → Project** and import the repository. Vercel detects Next.js; leave the build settings alone.
3. Under **Environment Variables** add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` (set it to the `https://….vercel.app` address Vercel gives you; you can edit it after the first deploy).
4. Click **Deploy**.
5. Back in Supabase **Authentication → URL Configuration**, set **Site URL** to your Vercel address and add `https://YOUR-APP.vercel.app/auth/callback` to **Redirect URLs**.

Every push to GitHub redeploys automatically. To update the firm research, replace `data/firms.json` and push: the build checks it first.

### 3.1 Email reminders (optional)

Signed-in users can tick **Settings → Reminders → Email me deadline reminders**. A Vercel Cron job (in [`vercel.json`](vercel.json), 07:00 UTC daily) calls `/api/cron/reminders`, which emails anyone with a favourite they haven't applied to that closes tomorrow or in their chosen number of days, or whose personal target date is tomorrow. To switch it on, add these **server-only** variables in Vercel:

| Variable | Where it comes from |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role (secret) |
| `RESEND_API_KEY` | https://resend.com → API Keys (free tier is plenty) |
| `REMINDER_FROM_EMAIL` | A sender on a domain you verified in Resend, e.g. `Apprentice Tracker <reminders@yourdomain.com>` |
| `CRON_SECRET` | Any long random string; Vercel sends it to the cron route automatically |

If any are missing, the route does nothing and says so.

---

## 4. Checking it works

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

Unit tests (Vitest) cover derived status, days left, the stage auto-tick rule, the grade parser, filters (including the "Chelmsford", "£32k" and "7 January 2027" acceptance checks), the calendar feed format, the agenda and backup-file validation.

```bash
npm run build
```

```bash
npm run test:e2e
```

The Playwright test (desktop and Pixel 7) stars a firm, ticks a stage, reloads and checks both stuck. It runs in guest mode so it needs no keys. The first time, you may need `npx playwright install chromium`.

**Pretend it's another day.** Set `NEXT_PUBLIC_FAKE_TODAY=2027-01-07` in `.env.local` and restart (or rebuild). With that date, Slaughter and May shows **Closed** and DLA Piper shows **Open**.

**Check each person only sees their own data (RLS).** Sign in as account A in one browser and star two firms; sign in as account B in a private window. B sees no stars. Then in Supabase **Table Editor → applications** you'll see A's rows with A's `user_id`. (The Table Editor and SQL Editor run as an admin and see everyone's rows; that's expected.)

**Check sync.** Sign in on your phone and laptop; star a firm on one, and it appears on the other within a few seconds (or when you switch back to the tab). Turn on airplane mode, tick a stage, see "Offline: will sync", turn it off: it syncs.

---

## 5. How it's built

```
data/firms.json            the research (seed data, validated at build)
supabase/schema.sql        tables, RLS policies, triggers, functions
src/app/                   pages: / (dashboard), /firms, /firms/[id], /board, /calendar, /compare, /settings
src/app/@drawer/(.)firms/  opens a firm as a side sheet over the current page
src/app/api/ics/[token]    per-user calendar subscription feed
src/app/api/cron/reminders daily reminder emails (optional)
src/components/            FilterBar, FirmTable, FirmCard, StageProgress, Countdown, firm/FirmDrawer, firm/PrepPanel, …
src/lib/                   dates, status, stages, grades, filters, ics, store (offline-first sync)
tests/unit, tests/e2e      Vitest and Playwright
```

- **Dates**: "today" is always the date in Europe/London. Dates in the data are compared as plain `YYYY-MM-DD` strings and day counts use UTC date arithmetic, so there is no midnight or clock-change off-by-one. `new Date('YYYY-MM-DD')` is never used.
- **Derived status**: a deadline before today means **Closed** (unless "No 2027 intake"); "Opening soon" whose opening date has arrived shows **Open**; otherwise the research value.
- **Saving**: every change updates the screen immediately and is written to the device. When signed in, changes are batched (about 600 ms) and sent to Supabase; if that fails or you're offline they wait in a queue on the device and are sent on reconnect. When two devices edit the same firm, the most recent change wins (a database trigger ignores older writes).
- **Security**: the browser only has the anon key. Row Level Security limits every table to `user_id = auth.uid()`. The calendar feed uses a secret per-user token and a database function that returns only that user's favourites. The service-role key is only read by the cron route on the server.

---

## 6. Choices made where the brief was open

- **Unticking a stage** also unticks every later stage (ticking still ticks earlier ones). An "Undo" appears when this clears more than one tick.
- **Deadline chips** are rolling windows: This week = next 7 days, This month = next 31 days, Next 60 days, Any.
- **"My lists"** is single-choice (Favourites only / Applied only / In progress / Not started). "In progress" means at least one stage ticked and no outcome.
- **Missing 2027 status** shows as "Unknown" and can be filtered on.
- **Partial or free-text dates** ("2027-02", "March (annual)", "Autumn 2026") are shown as written, with "approx." beside deadlines. They don't change status or countdowns and don't appear on the calendar; for sorting, "2027-02" counts as the end of February.
- **Board** has a **Shortlisted** column (starred, nothing ticked) before the seven stages, and an **Outcome** column; dropping a firm on Outcome asks which outcome. Moving a card to a stage clears any outcome. Every card also has a "Move to" menu, so the board works without dragging.
- **Filter bar** appears on Firms, Board and Calendar and keeps its settings when you switch between them. Dashboard, Compare and Settings don't filter.
- **Default view** setting chooses table or cards for the Firms page on larger screens; phones always get cards.
- **Checklist seeding**: starring a firm for the first time adds suggested to-dos from its research ("Draft: …" for each question, "Practise: …" for tests, "Book: …" for upcoming events). Firms without them get an "Add suggested to-dos" button when the list is empty.
- **Draft answers** are stored with the application (`applications.drafts`), one per question, with a live word count against any limit stated in the question.
- **Requirements traffic light**: green when predicted grades (best three, UCAS tariff) meet the stated grades or UCAS points, amber when one grade (8 points) short, red otherwise. When the text can't be read as grades it's just shown as text.
- **M&A / PE fit** on Compare counts mentions of M&A, private equity and corporate work in the firm's "why this firm" points: two or more groups = Strong, one = Some, none = Low, no research = Unknown.
- **Mobile navigation**: bottom bar with Home, Firms, Board, Calendar and More (Compare, Settings). The sidebar appears from 1024 px wide. Firms open as a full-width sheet on phones and a side sheet on larger screens; reloading or sharing the link opens the full page.
- **Schema additions** to the brief's SQL (all additive): `ON DELETE CASCADE`, `applications.drafts`, `checklist_items.updated_at`, and profile fields for nearby cities, theme, reminder opt-in and the calendar token.
- **Theme** follows the device by default; Settings can force light or dark.

---

## 7. Not yet done / known gaps

- **Not tested against a real Supabase project.** Everything account-related (magic link, Google, sync between devices, realtime, the offline queue against the server, the calendar subscription feed, delete account, reminder emails) is written and type-checked but was built without a live Supabase project or Resend account, so none of it has been run end to end. Guest mode, which uses the same store code without the server, is fully tested. Please run the checks in section 4 after setting up Supabase.
- **Lighthouse mobile performance is mostly in the 80s, not 90+.** Measured locally against `next start` with Lighthouse's simulated slow phone: accessibility 100 and best practices 100 on every page, performance about 82–92 depending on page and run (Firms was lowest at about 82–83; Calendar, Compare and firm pages reached 90–92). The main costs are the firm data (about 190 KB, shipped to every page so filters work offline) and React start-up. Ideas if it matters: split the `prep` section into per-firm files loaded on demand, and render the Firms table on the server.
- **Lighthouse dark mode** wasn't run; dark colours were checked by computing contrast ratios (all text pairs 4.5:1 or better).
- **Reminder emails** are plain text.
