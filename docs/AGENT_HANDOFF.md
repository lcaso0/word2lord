# Word2Lord Agent Handoff

This file is for another coding agent to pick up the project quickly without rereading the abandoned app or reverse-engineering the new mobile rebuild.

## Project Identity

- Project name: `word2lord`
- Path: `/Users/jawad/Projects/sass/word2lord`
- Platform: React Native with Expo Router
- Package manager: `pnpm`
- Backend target: Supabase Auth + Database + Storage
- Current fallback mode: local persistent mock data if Supabase env vars are missing

## Product Goal

Rebuild the old Word2Lord vocabulary app as a fresh mobile-native app while preserving the original product purpose and core functionality:

- students learn 5 words per day
- students practice daily words through quizzes
- students take weekly exams after finishing a week of daily practices
- students review past days
- teachers create time-bounded groups and track members
- admins manage the vocabulary catalog
- payment is intentionally excluded for now

The rebuild must not copy the old logic/style directly. The implementation should be cleaner, more maintainable, and more native.

## Legacy App Was Already Read

The abandoned project at `/Users/jawad/Projects/sass/word2lord_abandoned` was already analyzed before this rebuild. Core behavior extracted from it:

- account types: student, teacher, admin, self/personal placeholder
- group-based learning with:
  - `name`
  - `code`
  - `book`
  - `start date`
  - `end date`
- daily words are tied to `book + day`
- daily practice stores best score for each day
- weekly exam:
  - tied to `week + book + group`
  - unlocks only after all 7 daily practices are done
  - keeps best score
  - max 3 attempts
- students can leave groups
- teachers can remove members and delete groups
- admin can create/edit/delete words
- payment existed in old app but is intentionally not implemented in the rebuild

## Current Architecture

### App routing

Main routes:

- [app/index.tsx](../app/index.tsx)
- [app/(public)/welcome.tsx](../app/(public)/welcome.tsx)
- [app/(public)/auth.tsx](../app/(public)/auth.tsx)
- [app/(app)/choose-role.tsx](../app/(app)/choose-role.tsx)
- [app/(app)/home.tsx](../app/(app)/home.tsx)

Student:

- [app/(app)/student/today.tsx](../app/(app)/student/today.tsx)
- [app/(app)/student/practice.tsx](../app/(app)/student/practice.tsx)
- [app/(app)/student/exams.tsx](../app/(app)/student/exams.tsx)
- [app/(app)/student/history.tsx](../app/(app)/student/history.tsx)
- [app/(app)/student/group.tsx](../app/(app)/student/group.tsx)

Teacher:

- [app/(app)/teacher/groups.tsx](../app/(app)/teacher/groups.tsx)
- [app/(app)/teacher/group/[id].tsx](../app/(app)/teacher/group/[id].tsx)

Admin:

- [app/(app)/admin/words.tsx](../app/(app)/admin/words.tsx)

Support:

- [app/(app)/support.tsx](../app/(app)/support.tsx)

### Shared app layer

- Providers: [src/providers/app-providers.tsx](../src/providers/app-providers.tsx)
- Theme: [src/theme/index.ts](../src/theme/index.ts)
- Shared UI primitives: [src/components/ui.tsx](../src/components/ui.tsx)
- Quiz engine: [src/components/quiz-runner.tsx](../src/components/quiz-runner.tsx)

### Domain / data layer

- Types: [src/types/domain.ts](../src/types/domain.ts)
- Repo abstraction: [src/lib/repository.ts](../src/lib/repository.ts)
- Supabase env: [src/lib/env.ts](../src/lib/env.ts)
- Supabase client: [src/lib/supabase.ts](../src/lib/supabase.ts)
- Storage wrapper: [src/lib/storage.ts](../src/lib/storage.ts)
- Date helpers: [src/utils/date.ts](../src/utils/date.ts)
- Practice/exam question generation: [src/utils/practice.ts](../src/utils/practice.ts)

### Backend schema

- SQL schema: [supabase/schema.sql](../supabase/schema.sql)

## Important Design Decision

The repository layer is dual-mode:

1. Real Supabase mode
2. Local mock mode

If env vars are missing:

- the app uses a persistent mock DB stored locally
- signup/signin are fake but persistent
- groups, words, practices, exams, and books also persist locally

This was done so UI and product iteration can continue before the real backend is ready.

## Current Functionality Status

### Implemented

- Expo app scaffold replaced the starter template
- role-based navigation
- auth screen
- choose role flow
- student dashboard routes
- teacher dashboard routes
- admin word CRUD screen
- mock database seeding and persistence
- Supabase repository path structure
- schema SQL for database + RLS + bucket creation
- safe storage wrapper to prevent hard crashes if native storage is unavailable
- explicit back header for secondary screens
- safe area handling added
- theme colors adjusted after user feedback

### Intentionally not implemented

- payment
- grammar/self-learning actual feature
- polished avatar upload flow
- CSV export from teacher side
- production-grade backend triggers and admin controls

## Recent Fixes

These happened after the first rebuild pass:

1. Route warning fix
   - root stack now lets Expo Router infer route tree
2. AsyncStorage crash fix
   - added [src/lib/storage.ts](../src/lib/storage.ts)
   - switched persistence code to guarded storage wrapper
   - aligned AsyncStorage package with Expo SDK
3. Layout overflow fix
   - added `SafeAreaProvider`
   - updated app screen safe-area padding
4. Missing return/back path fix
   - added `ScreenHeader`
   - wired it into secondary screens
5. Theme revision
   - changed light and dark palettes after user disliked dark mode

## Known Weak Spots / Technical Debt

1. Repository layer is large
   - [src/lib/repository.ts](../src/lib/repository.ts) should eventually be split into auth, words, groups, student, teacher, admin services

2. Mock and Supabase schemas are only roughly aligned
   - good enough for current testing
   - should be tightened before production work

3. No DB-side `auth.users -> profiles` trigger yet
   - profile creation currently depends on client code after signup

4. Teacher group detail screen uses destructive actions directly from tiles/buttons
   - needs confirmation UX

5. Admin words screen is functional but not polished
   - filtering/edit/delete UX is basic

6. Storage bucket exists in SQL but no full asset upload pipeline exists yet

7. Daily/weekly quiz content generation is cleaner than the old app but still simplistic
   - could be improved for better pedagogy and question balance

## What The User Explicitly Asked For

The user wants:

- the same app purpose as the abandoned project
- not the same implementation logic
- a completely new UI
- Expo + pnpm
- Supabase for auth, DB, storage
- elegant dark/light mode
- no payment for now

The user also asked for:

- a clear explanation of setting up a new Supabase project
- this handoff file so another agent can continue

## Current Verification State

Last verified:

- `pnpm typecheck` passed

No broader runtime test suite exists yet.

## Best Next Steps

If another agent continues, the highest-value next steps are:

1. Wire the app to a real Supabase project and verify real signup/signin
2. Add real seed/import pipeline for the word catalog
3. Improve teacher group detail UX:
   - confirmations
   - date editing UI
   - member analytics
4. Improve student word-study UI:
   - flashcards
   - pronunciation
   - image display
5. Add storage upload flows for:
   - admin word images
   - user avatars
6. Split repository into smaller modules
7. Add DB trigger for profile creation

## Practical Commands

Install:

```bash
pnpm install
```

Run:

```bash
pnpm start
```

Typecheck:

```bash
pnpm typecheck
```

Clear Expo cache:

```bash
pnpm start -c
```

## Files Another Agent Should Read First

Read in this order:

1. [README.md](../README.md)
2. [docs/SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
3. [src/lib/repository.ts](../src/lib/repository.ts)
4. [src/components/ui.tsx](../src/components/ui.tsx)
5. [src/components/quiz-runner.tsx](../src/components/quiz-runner.tsx)
6. [supabase/schema.sql](../supabase/schema.sql)

That is enough context to continue productively.
