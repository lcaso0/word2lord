# Supabase Setup For Word2Lord

This project already runs without Supabase by falling back to a local mock database. Use this guide when you want to connect it to a real Supabase backend.

Official references used:

- Supabase Expo React Native quickstart: https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
- Supabase React Native Auth quickstart: https://supabase.com/docs/guides/auth/quickstarts/react-native

## What This App Expects

The app currently expects:

- Supabase Auth for sign up / sign in
- Postgres tables and RLS policies from [supabase/schema.sql](../supabase/schema.sql)
- One public storage bucket called `word2lord-assets`
- Two Expo public env vars:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

The client is initialized in [src/lib/supabase.ts](../src/lib/supabase.ts) and env loading is in [src/lib/env.ts](../src/lib/env.ts).

## 1. Create a New Supabase Project

1. Go to `https://supabase.com/dashboard` or `https://database.new`.
2. Create a new project.
3. Choose your organization, region, project name, and database password.
4. Wait until the project finishes provisioning.

## 2. Get the Project URL and Client Key

In Supabase Dashboard:

1. Open your project.
2. Go to `Settings -> API`.
3. Copy:
   - `Project URL`
   - `anon` key or the new `publishable` key

For this app, put the client-safe key in:

```env
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

Notes:

- The app currently uses `EXPO_PUBLIC_SUPABASE_ANON_KEY` in [.env.example](../.env.example).
- Supabase docs now also mention a `publishable` key. If you want to switch naming, update [src/lib/env.ts](../src/lib/env.ts) as well.

## 3. Add Local Env Vars

From the repo root:

1. Copy [.env.example](../.env.example) to `.env`
2. Fill in:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-client-safe-key
```

Then restart Expo:

```bash
pnpm start -c
```

## 4. Create the Database Schema

In Supabase Dashboard:

1. Open `SQL Editor`
2. Create a new query
3. Paste the contents of [supabase/schema.sql](../supabase/schema.sql)
4. Run it

This creates:

- `profiles`
- `user_books`
- `words`
- `study_groups`
- `group_members`
- `daily_practices`
- `weekly_exams`

It also:

- enables Row Level Security
- creates the initial RLS policies
- creates the `word2lord-assets` storage bucket if it does not exist

## 5. Configure Auth

In Supabase Dashboard:

1. Go to `Authentication -> Providers`
2. Enable `Email`
3. Decide whether email confirmation should be required

Recommended for development:

- disable email confirmation at first, so sign-up works faster while building

If you leave confirmation enabled:

- `signUp()` will create the account, but the user may need to verify email before a full session is available

Current auth code:

- [src/lib/repository.ts](../src/lib/repository.ts)
- [app/(public)/auth.tsx](../app/(public)/auth.tsx)

## 6. Create the Storage Bucket

The SQL file already tries to create this bucket:

- `word2lord-assets`

Still verify it exists:

1. Go to `Storage`
2. Check that `word2lord-assets` exists
3. Keep it public for now, since the current app structure assumes public asset URLs

This bucket is intended for:

- word images
- profile avatars later

## 7. Seed Initial Data

The app needs words in the `words` table before student/teacher flows feel real.

Minimum seed recommendation:

- 5 words per day
- multiple days per book
- ideally all 6 books

Expected columns:

- `english`
- `arabic`
- `sentence`
- `englishmeaning`
- `image_url`
- `day`
- `book`

Example insert:

```sql
insert into public.words (english, arabic, sentence, englishmeaning, image_url, day, book)
values
  ('healthy', 'صحي', 'Her good diet had kept her healthy.', 'having good health and not likely to become ill', null, 1, 3),
  ('heart', 'قلب', 'The heart pumps blood through the body.', 'the organ in the chest that sends blood around the body', null, 1, 3);
```

Until you seed real data, the app will work more convincingly in mock mode than in a half-empty Supabase project.

## 8. Recommended First Test

After env vars and schema are ready:

1. Restart the app with `pnpm start -c`
2. Create a normal user
3. Choose `student`
4. Confirm that a `profiles` row exists
5. Confirm sign in persists
6. Create another user
7. Choose `teacher`
8. Create a group
9. Unlock a book as the student
10. Join the teacher’s group with the group code

If that works, the basic backend path is alive.

## 9. Important Current Limitation

Right now the app does not auto-create `profiles` rows from database-side auth triggers. Instead, the app writes the profile row after signup from client code.

That means:

- if you create users directly in the Supabase dashboard, they may not automatically appear in `profiles`
- if you want robust behavior, add a DB trigger later to mirror `auth.users -> public.profiles`

Suggested future improvement:

- add a trigger function on `auth.users`
- set defaults for `full_name`, `account_type`, `avatar_url`, `is_admin`

## 10. Why The App Still Works Without Supabase

This project intentionally has a fallback mode.

If env vars are missing:

- no Supabase client is used
- [src/lib/repository.ts](../src/lib/repository.ts) switches to a local persistent mock DB
- auth, groups, words, exams, and practices all run locally

That is useful for:

- UI work
- navigation work
- quick testing
- design iteration

## 11. Common Problems

### Problem: “It still behaves like demo mode”

Check:

- `.env` exists
- the env variable names match exactly
- Expo was restarted with cache clear: `pnpm start -c`

### Problem: Sign up works but profile-dependent screens break

Check:

- the `profiles` table exists
- sign-up client successfully inserted a row into `profiles`

### Problem: Teacher or student can’t read/write rows

Check:

- the schema SQL ran fully
- RLS policies exist
- `auth.uid()` matches the inserted `user_id` / `owner_id`

### Problem: Images do not load

Check:

- `word2lord-assets` exists
- uploaded files are public or public URLs are being used

## 12. Suggested Next Backend Improvements

1. Add `auth.users -> profiles` trigger
2. Add storage upload helpers for avatars and word images
3. Add stronger admin policy separation
4. Seed real vocabulary data from the abandoned project or a cleaned source
5. Add server-side validation or Supabase Edge Functions for sensitive writes
