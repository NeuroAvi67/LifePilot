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

## GitHub Pages Deployment

1. Enable **Pages > Build and deployment > GitHub Actions** in your repository settings.
2. Push to `main`. The workflow at `.github/workflows/deploy.yml` runs unit tests, type-checks, builds `dist/`, and deploys automatically.
3. If deploying under a repository subpath (e.g., `/lifepilot/`), set `base: '/lifepilot/'` inside `vite.config.ts`.
