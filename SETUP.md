# LIFEPILOT Setup & Deployment Guide

## Local Development

```bash
npm install
npx --yes tsx --test src/utils/decisionMath.test.ts
npm run dev
```

By default, LIFEPILOT runs cleanly with browser `localStorage` persistence and includes editable sample scenarios so every workflow works out of the box without credentials.

## Optional AI Breakdown Endpoint

- Server-side Express route: `POST /api/ai/analyze` in `server.ts`.
- Requires `GEMINI_API_KEY` in the server environment (never exposed to the client).
- When running as a static site (e.g., GitHub Pages) or without `GEMINI_API_KEY`, the UI clearly distinguishes deterministic local analysis from optional AI suggestions.

## Supabase Database & Auth Setup

1. Create a Supabase project and copy your project URL and **public anon key**.
2. Run `supabase/migrations/20261218000000_lifepilot_schema.sql` inside the Supabase SQL Editor (or via `supabase db push`).
   - Provisions 10 normalized tables (`users`, `problems`, `problem_constraints`, `solutions`, `decision_criteria`, `decision_scores`, `action_plans`, `milestones`, `tasks`, `outcomes`) with UUID primary keys, foreign keys, indexes, and strict per-user Row Level Security.
3. Optional Edge Function: deploy `supabase/functions/analyze-problem/index.ts` via `supabase functions deploy analyze-problem`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env` (never add a service-role key to frontend env vars).

## GitHub Pages Deployment (`NeuroAvi67/LifePilot`)

- Repository: `https://github.com/NeuroAvi67/LifePilot`
- Live URL (once deployed): `https://neuroavi67.github.io/LifePilot/`

### Steps

1. Push this project to `https://github.com/NeuroAvi67/LifePilot` on the `main` branch.
   ```bash
   git init
   git add .
   git commit -m "Deploy LIFEPILOT"
   git branch -M main
   git remote add origin https://github.com/NeuroAvi67/LifePilot.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The workflow at `.github/workflows/deploy.yml` runs automatically on every push to `main`, builds with `VITE_BASE_PATH=/LifePilot/`, adds `.nojekyll` and `404.html`, and publishes to `https://neuroavi67.github.io/LifePilot/`.
4. No environment variables or secrets are required for GitHub Pages deployment (the app runs fully with local browser storage).
5. To test the exact GitHub Pages build locally before pushing, run:
   ```bash
   npm run build:pages
   ```
