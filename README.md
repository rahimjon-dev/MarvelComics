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

## Production Deployment

1. **Database**: Provision a managed PostgreSQL instance (Neon, Supabase, RDS, or Railway) and run:
   ```bash
   npx prisma migrate deploy --schema=prisma/schema.prisma
   node prisma/seed.js
   ```
2. **Backend (`/server`)**: Deploy to Railway, Render, Fly.io, or a VPS behind HTTPS. Ensure `NODE_ENV=production` and `DEV_BYPASS_TELEGRAM_AUTH=false`. Persist `/server/uploads` on a volume or object storage.
3. **Frontend (`/client`)**: Build static assets with `npm run build:client` (outputs to `client/dist`) and deploy to Vercel, Cloudflare Pages, or Nginx over **HTTPS** with `VITE_API_URL` pointing to your backend `/api` URL.
4. **Telegram Bot (`/bot`)**: Set `MINI_APP_URL` to your HTTPS frontend URL, register your Mini App domain in `@BotFather`, and run `npm --prefix bot start` as a managed process (PM2 / systemd / Docker).

