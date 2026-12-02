# StudyPilot AI (`v1.0.0`)

**Your Personal AI Learning Companion** — An AI-powered SaaS web application built with Next.js, TypeScript, Tailwind CSS, Supabase, and the Google Gemini API (`@google/genai`).

## Core Modules
- **Authentication:** Email/Password sign-up & login, Google OAuth, Password Recovery, and Profile Settings (`Supabase Auth` + SSR cookies).
- **Student Dashboard:** Welcome banner, study statistics, quick actions, upcoming tasks, and recent activities.
- **AI Study Planner:** Daily schedules, weekly plans, exam preparation generator, subject filtering, and task tracking.
- **AI Notes Generator:** Short notes, detailed explanations, important points, and revision summaries saved to PostgreSQL.
- **PDF Question Answering *(Premium)*:** Validated PDF uploads (`%PDF-` signature, `<= 10 MB`, `<= 50` pages), page-by-page extraction, and grounded Gemini answers with `[Page N]` citations.
- **AI Quiz Generator:** Easy/Medium/Hard MCQ generation, server-side evaluation, answer explanations, and quiz history.
- **Progress Tracking:** Focus study timer, task completion rates, quiz score trends, and weekly study analytics.

## Local Setup

1. **Install Node.js (v20+ LTS)** and dependencies:
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase, Google Gemini API, and Stripe values:
   ```bash
   cp .env.example .env.local
   ```

3. **Apply Supabase Schema & RLS:**
   Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor (or via `supabase db push`).
   Enable **Google OAuth** in Supabase Auth Providers with redirect URL `<YOUR_ORIGIN>/auth/callback`.

4. **Run Development Server & Tests:**
   ```bash
   npm run dev
   npm run typecheck
   npm run test
   npm run build
   ```

## Security Architecture
- `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` are strictly server-side (`server-only` guards).
- All 10 PostgreSQL tables and the `user-pdfs` Storage bucket enforce Row Level Security (`auth.uid() = user_id`).
- `subscriptions` and `usage_logs` are read-only to client keys and updated exclusively server-side via verified Stripe webhooks and quota guards.
- All API routes validate payloads with Zod and enforce sliding-window rate limits + monthly tier quotas.
