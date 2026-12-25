# MARVEL COMICS — Telegram Mini App & AI Comic Creator

A full-stack digital comic-book platform built for **Telegram Mini Apps**, featuring a multilingual Telegram Bot onboarding flow (Uzbek, Russian, English), a cinematic dark-mode Marvel-inspired discovery & reading experience, an **AI Comic Creator Studio**, personal library management, and a protected **Admin Command Center**.

---

## Architecture & Project Structure

```text
MarvelComic/
├── client/                  # React + Vite + Tailwind CSS + Telegram WebApps SDK
│   ├── src/
│   │   ├── components/      # BottomNav, HeaderBar, ComicCard, AiComicViewer, Skeletons
│   │   ├── context/         # AppContext (Telegram auth, i18n translations, toasts)
│   │   ├── lib/             # Telegram SDK wrapper & API fetch client
│   │   └── pages/           # Home, Explore, Library, AI Creator, Profile, Detail, Reader, Admin
├── server/                  # Node.js + Express + Prisma ORM + Multer + Rate Limiter
│   ├── src/
│   │   ├── config/          # Environment variables loader
│   │   ├── lib/             # Prisma client singleton
│   │   ├── middleware/      # Telegram HMAC-SHA256 initData validation, Admin guard, Uploads
│   │   ├── routes/          # auth, dashboard, comics, library, ai, admin
│   │   └── services/        # AI Comic generator (OpenAI/Gemini) & Marvel API client
│   └── uploads/             # Seeded comic SVG art, admin uploads & AI-generated panels
├── bot/                     # Telegraf Telegram Bot (multilingual onboarding & WebApp launcher)
│   ├── src/                 # Bot entry & onboarding state machine
│   └── tests/               # Onboarding flow unit tests
├── prisma/
│   ├── schema.prisma        # PostgreSQL schema (User, Comic, ComicPage, Character, Category, etc.)
│   ├── artworkGenerator.js  # Generates crisp local comic covers, character portraits & pages
│   └── seed.js              # Seeds 15 categories, 16 characters, and 18 multi-page comics
├── shared/                  # Shared constants, i18n (en/ru/uz), Telegram initData HMAC verifier
├── .env.example             # Environment variable template
└── package.json             # Root scripts
```

---

## Key Features

1. **Zero-Login Telegram Bot Onboarding (`/bot`)**
   - `/start` greets the user and asks for language: 🇺🇿 Uzbek, 🇷🇺 Russian, or 🇬🇧 English.
   - Prompts for the user's preferred name (or uses their Telegram profile name).
   - Saves `telegramId`, `language`, and `displayName` in PostgreSQL.
   - Presents the **"Open Marvel Comics"** Web App button to launch the Mini App.
2. **Backend Telegram `initData` Verification (`/shared/telegramAuth.js`, `/server/src/middleware/auth.js`)**
   - Validates `x-telegram-init-data` using HMAC-SHA256 (`WebAppData` + `TELEGRAM_BOT_TOKEN`) and checks `auth_date` freshness.
   - Never trusts user IDs supplied directly by the frontend.
3. **Main Dashboard & Comics Library (`/client/src/pages/HomePage.jsx`, `ExplorePage.jsx`)**
   - Hero spotlight, Search bar, Continue Reading, Featured, Popular, Trending Superheroes, Recently Added, Recommended, and My Favorites carousels.
   - 15 categories (Spider-Man, Iron Man, Avengers, X-Men, Thor, Captain America, Hulk, Doctor Strange, Deadpool, Fantastic Four, Guardians of the Galaxy, Venom, Black Panther, Daredevil, Other Marvel Characters).
   - Filters for Character, Release Year, Series, and Sorting (Popularity, Newest, A–Z).
4. **Immersive Comic Reader (`/client/src/pages/ReaderPage.jsx`)**
   - Full-screen distraction-free layout with horizontal page-flip AND vertical scroll modes.
   - Next/Previous controls, swipe gestures, keyboard arrows, zoom (`100%`–`175%`), page scrubber, bookmarks, and database-persisted reading progress.
5. **AI Comic Creator Studio (`/client/src/pages/CreatorPage.jsx`, `/server/src/services/aiService.js`)**
   - Describe any comic idea and configure title, pages (1–6), panels per page (2–4), 5 art styles, story language (`en`, `ru`, `uz`), characters, and genre.
   - Connects to configured **OpenAI** (`OPENAI_API_KEY`) or **Google Gemini / Imagen** (`GEMINI_API_KEY`) APIs to generate structured storylines, character bios, dialogue, narration, and panel artwork.
   - Clearly displays fan-created original content disclaimers and never presents AI creations as official Marvel publications.
6. **Protected Admin Dashboard (`/client/src/pages/AdminPage.jsx`, `/server/src/routes/admin.js`)**
   - Restricted to users whose `telegramId` is in `ADMIN_TELEGRAM_IDS` (or role `ADMIN`).
   - Add/edit/delete comics, upload covers & comic pages, manage categories & characters, manage user roles, and moderate AI-generated comics.

---

## Installation & Local Setup

### Prerequisites
- **Node.js** `>= 20`
- **PostgreSQL** `>= 15`
- **Telegram Bot Token** from `@BotFather`
- **AI Provider Key** (`OPENAI_API_KEY` or `GEMINI_API_KEY`) for the AI Comic Creator

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` with your PostgreSQL `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `MINI_APP_URL` (HTTPS URL via ngrok/Cloudflare Tunnel for Telegram testing), `ADMIN_TELEGRAM_IDS`, and your `OPENAI_API_KEY` / `GEMINI_API_KEY`.

For local browser previewing outside Telegram WebView (development only), you may set:
```env
NODE_ENV=development
DEV_BYPASS_TELEGRAM_AUTH=true
DEV_TELEGRAM_USER_ID=123456789
```

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
npm --prefix bot install
```

### 3. Generate Prisma Client, Push Schema & Seed Database
```bash
npx prisma generate --schema=prisma/schema.prisma
npx prisma db push --schema=prisma/schema.prisma
node prisma/seed.js
```
This creates all database tables and generates local SVG cover art, character portraits, and comic pages under `server/uploads/seed/`.

### 4. Run in Development
Open three terminals:
```bash
# Terminal 1: Express API server (http://localhost:4000)
npm run dev:server

# Terminal 2: React + Vite Mini App (http://localhost:5173)
npm run dev:client

# Terminal 3: Telegram Bot
npm run dev:bot
```

---

## Running Tests
```bash
npm run test:shared
npm run test:bot
```

---

## Telegram Mini App & Deployment (Vercel)

The site at **https://marvelcomics-dusky.vercel.app/** is both the website and the
Telegram Mini App. One Vercel project serves:

| Path | What | Source |
| --- | --- | --- |
| `/`, `/explore`, `/comics/:slug`, `/read/:slug`, ... | Mini App (static React build) | `client/` |
| `/uploads/seed/*` | Seed comic artwork | `client/public/uploads/seed` |
| `/api/*` | Express API (Vercel Function) | `api/index.js` → `server/` |
| `POST /api/telegram/webhook` | Telegram bot updates | `bot/src/bot.js` |

Build settings come from `vercel.json` (Root Directory `./`, Application Preset **Other**).

### Environment variables (Vercel → Settings → Environment Variables)

| Name | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL URL (added automatically by the Vercel **Neon** integration; use the pooled URL) |
| `TELEGRAM_BOT_TOKEN` | yes | Token from @BotFather. Server-side only: used to validate `initData` and to run the bot. Never put it in `VITE_*` variables or commit it. |
| `MINI_APP_URL` | yes | `https://marvelcomics-dusky.vercel.app/` |
| `FILE_STORAGE` | no | `database` (default on Vercel: uploads and AI images in the `StoredFile` table, because Vercel's filesystem is not persistent) or `disk` |
| `AI_TEXT_PROVIDER` / `AI_IMAGE_PROVIDER` = `gateway` | no | Use Vercel AI Gateway for the AI Creator without OpenAI/Gemini keys. On Vercel it authenticates with the function's OIDC token (outside Vercel set `AI_GATEWAY_API_KEY`). Models: `AI_GATEWAY_TEXT_MODEL` (default `google/gemini-2.5-flash`), `AI_GATEWAY_IMAGE_MODEL` (default `bfl/flux-3-image-klein`). The free monthly credit requires a card on the Vercel account. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | no | Store AI-generated images in Supabase Storage (public bucket `SUPABASE_STORAGE_BUCKET`, default `ai-images`, created automatically). Use the secret key, not the publishable key. `GET /api/health` shows the active backend as `aiImageStorage`. |
| `ADMIN_TELEGRAM_IDS` | no | Comma-separated Telegram user IDs that get the Admin panel |
| `OPENAI_API_KEY` / `GEMINI_API_KEY`, `AI_TEXT_PROVIDER`, `AI_IMAGE_PROVIDER` | no | Enables the AI Comic Creator |

After changing variables, redeploy the latest deployment.

### BotFather setup (once)

> **Rotate an exposed token:** @BotFather → `/revoke` → choose the bot. Put the new token only in
> `.env` and in Vercel's `TELEGRAM_BOT_TOKEN`, then run `node bot/scripts/setup-telegram.js --webhook` again.

1. `/newbot` (already done: **@MarvelComics0_bot**) and keep the token secret.
2. `/mybots` → the bot → **Bot Settings** → **Configure Mini App** → **Enable Mini App** →
   URL `https://marvelcomics-dusky.vercel.app/` (optional; lets users open it from the bot profile).
3. Menu button, commands and webhook are set by the script below, not by hand.

### Deploy

1. Push to `main` → Vercel builds and deploys.
2. Create the database tables with migrations (never `db push --force-reset` on production) and
   seed the comics once:
   ```bash
   DATABASE_URL="<neon url>" npx prisma migrate deploy --schema=prisma/schema.prisma
   DATABASE_URL="<neon url>" node prisma/seed.js
   ```
   `migrate deploy` only applies new migrations from `prisma/migrations` and keeps existing data.
   A database created earlier with `db push` is baselined once with
   `npx prisma migrate resolve --applied 0_init --schema=prisma/schema.prisma`.
3. Point Telegram at the deployed bot and configure the menu button + commands
   (reads `TELEGRAM_BOT_TOKEN` and `MINI_APP_URL` from `.env`):
   ```bash
   node bot/scripts/setup-telegram.js --webhook
   ```
   For local development use `npm run dev:bot` instead (it switches the bot back to long polling).

### How the Mini App works inside Telegram

- `client/index.html` loads `telegram-web-app.js`; `client/src/lib/telegram.js` calls
  `WebApp.ready()`, `expand()`, disables vertical swipes (reader scrolling), paints Telegram's
  header/background/bottom bar in the app colours and follows `themeChanged`.
- Telegram **BackButton** is shown on every inner page (comic details, reader, admin) and hidden on
  the five bottom-nav tabs (`client/src/App.jsx`).
- Safe areas: `--app-safe-*` CSS variables combine device insets with Telegram's
  `--tg-safe-area-inset-*` / `--tg-content-safe-area-inset-*` (`client/src/index.css`).
- Haptic feedback on navigation, favourites, reading and AI generation.
- Authentication: every API request sends `Telegram.WebApp.initData` in `x-telegram-init-data`;
  the server validates its HMAC-SHA256 signature with the bot token and its age
  (`shared/telegramAuth.js`, `server/src/middleware/auth.js`). There are no login or sign-up pages.

### Bot flow

`/start` saves the user's Telegram ID and continues from where they stopped: welcome + language
(🇺🇿 / 🇷🇺 / 🇬🇧) → name → **🦸 Open Marvel Comics** (`web_app` button with `MINI_APP_URL`).
Returning users get the button directly. `/app`, `/language`, `/help` are also available, and the
persistent menu button opens the Mini App. (Telegram removes emoji from the menu button text, so it
shows "Marvel Comics".)
