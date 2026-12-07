# Smart Multi-Temple Prasadam Booking Portal — Setup & Deployment Guide

## 1. Supabase Database & Storage Setup
1. Create a new Supabase project.
2. Open the **SQL Editor** in Supabase and run the migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_rpcs.sql`
3. This creates all 14 tables, indexes, RLS policies, atomic booking/verification/rescheduling RPCs, and the `temple-media` storage bucket.

## 2. Configure Gmail SMTP in Supabase Auth (for 6-Digit Email OTP)
1. In your Google Account, enable **2-Step Verification** and generate an **App Password** for Mail.
2. In Supabase Dashboard → **Authentication → Providers → Email**:
   - Enable **Confirm email**.
   - Under **Email Templates → Confirm signup** and **Email Templates → Reset Password**, include `{{ .Token }}` so Supabase sends the 6-digit OTP code.
3. In Supabase Dashboard → **Project Settings → Authentication → SMTP Settings**:
   - Enable **Custom SMTP**.
   - Host: `smtp.gmail.com`, Port: `465` (or `587`), Username: your Gmail address, Password: your Gmail App Password.

## 3. Create the Initial Main Admin Account
1. Register a user in Supabase Auth (or via `/register`), then promote that user in the Supabase SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'main_admin'
   WHERE email = 'your-admin-email@example.com';
   ```
2. Sign in at `/login` — you will be routed to `/admin`, where you can create temples and provision Temple Admin accounts.

## 4. Environment Variables (`.env.local` & Vercel)
Copy `.env.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL`
- `QR_SIGNING_SECRET`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `CRON_SECRET`

## 5. Vercel Deployment
1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add all environment variables from `.env.example` in Vercel Project Settings.
3. `vercel.json` configures the `/api/cron/process-missed-slots` cron job daily (`0 0 * * *`) to stay compatible with Vercel's Hobby plan. (On Vercel Pro, you can change the schedule back to `*/15 * * * *`, or trigger the endpoint every 15 minutes from an external scheduler with `Authorization: Bearer <CRON_SECRET>`.)
