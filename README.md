# All-In — Daily Retro Pixel Trivia Betting Game

A fast, dark-mode-only daily 10-question trivia betting web game built with **Vite + React + TypeScript + Tailwind CSS**, bundled **Departure Mono** pixel typography, procedural **Web Audio API** sound design, and an unattended monthly question pipeline.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm run test
npm run build
npm run preview
```

## Automated Monthly Daily Questions (Zero Tokens, Zero Upkeep)

- `public/daily/YYYY-MM.json` holds each month's daily 10-question gauntlets (6 months pre-generated out of the box).
- `scripts/generateMonthlySchedule.mjs` pulls vetted questions from The Trivia API v2, enforces a **150-day (5-month) hard cooldown**, and caps recycled questions at **1–2 per daily**.
- `.github/workflows/monthly-questions.yml` runs automatically on the 1st of every month to generate upcoming months, validate rules with `npm run test`, and commit updates.

## Deploying (Free Static Hosting)

Push this folder to a GitHub repository and connect it to **Vercel**, **Cloudflare Pages**, or **Netlify**:
- **Build command:** `npm run build`
- **Output directory:** `dist`
