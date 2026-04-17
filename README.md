# Word2Lord Mobile

Fresh React Native rebuild of the abandoned vocabulary app.

## Stack

- Expo Router + pnpm
- Supabase for auth, database, and storage
- React Query for server state
- React Native Paper for UI
- Local demo mode when Supabase env vars are missing

## Features rebuilt

- Role selection after auth
- Student daily words
- Student daily practice with resumable progress and best-score persistence
- Weekly exams with week gating and three-attempt tracking
- Past-day review
- Group join/leave flow
- Teacher group creation and inspection
- Admin word catalog CRUD
- Free book unlocking in place of payment

## Run

1. `pnpm install`
2. Copy `.env.example` to `.env`
3. Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
4. Run `pnpm start`

If the env vars are missing, the app runs against a persistent local mock database so you can still test every flow.

## Supabase

- Schema: [supabase/schema.sql](./supabase/schema.sql)
- Recommended buckets:
  - `word2lord-assets` for word images and avatars

## Notes

- Payment is intentionally not implemented.
- Book ownership is preserved through a free unlock flow for now.
- The mock seed includes books, days, groups, and words so the UI remains usable before Supabase is connected.
