create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key,
  email text not null,
  full_name text not null,
  account_type text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_books (
  user_id uuid not null,
  book int not null check (book between 1 and 6),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, book)
);

create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  english text not null,
  arabic text not null,
  sentence text not null,
  englishmeaning text not null,
  image_url text,
  day int not null check (day > 0),
  book int not null check (book between 1 and 6),
  created_at timestamptz not null default now()
);

create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  owner_id uuid not null,
  book int not null check (book between 1 and 6),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id),
  unique (user_id)
);

create table if not exists public.daily_practices (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null,
  book int not null check (book between 1 and 6),
  day int not null check (day > 0),
  score int not null check (score between 0 and 100),
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id, book, day)
);

create table if not exists public.weekly_exams (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null,
  book int not null check (book between 1 and 6),
  week int not null check (week > 0),
  score int not null check (score between 0 and 30),
  attempt_count int not null default 1 check (attempt_count between 1 and 3),
  last_submitted_at timestamptz not null default now(),
  unique (group_id, user_id, book, week)
);

alter table public.profiles enable row level security;
alter table public.user_books enable row level security;
alter table public.words enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.daily_practices enable row level security;
alter table public.weekly_exams enable row level security;

create policy "profiles self read" on public.profiles for select using (auth.uid() = id);
create policy "profiles self write" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles self update" on public.profiles for update using (auth.uid() = id);

create policy "books self read" on public.user_books for select using (auth.uid() = user_id);
create policy "books self write" on public.user_books for insert with check (auth.uid() = user_id);

create policy "words read all" on public.words for select using (true);
create policy "words admin write" on public.words for all using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
);

create policy "groups owner read" on public.study_groups for select using (
  owner_id = auth.uid() or exists (
    select 1 from public.group_members gm where gm.group_id = id and gm.user_id = auth.uid()
  )
);
create policy "groups owner write" on public.study_groups for all using (owner_id = auth.uid());

create policy "members related read" on public.group_members for select using (
  user_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid())
);
create policy "members self join" on public.group_members for insert with check (user_id = auth.uid());
create policy "members self or owner delete" on public.group_members for delete using (
  user_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid())
);

create policy "daily self or owner read" on public.daily_practices for select using (
  user_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid())
);
create policy "daily self write" on public.daily_practices for all using (user_id = auth.uid());

create policy "exam self or owner read" on public.weekly_exams for select using (
  user_id = auth.uid() or exists (select 1 from public.study_groups g where g.id = group_id and g.owner_id = auth.uid())
);
create policy "exam self write" on public.weekly_exams for all using (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('word2lord-assets', 'word2lord-assets', true)
on conflict (id) do nothing;
