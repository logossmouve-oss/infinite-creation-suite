-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Credits
create table public.credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 50,
  updated_at timestamptz not null default now()
);
alter table public.credits enable row level security;
create policy "credits_select_own" on public.credits for select using (auth.uid() = user_id);
create policy "credits_update_own" on public.credits for update using (auth.uid() = user_id);
create policy "credits_insert_own" on public.credits for insert with check (auth.uid() = user_id);

-- Generations (history / gallery)
create type public.generation_type as enum ('image', 'video', 'swap');
create type public.generation_status as enum ('pending', 'processing', 'completed', 'failed');

create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.generation_type not null,
  prompt text,
  format text,
  status public.generation_status not null default 'completed',
  result_url text,
  thumbnail_url text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.generations enable row level security;
create policy "generations_select_own" on public.generations for select using (auth.uid() = user_id);
create policy "generations_insert_own" on public.generations for insert with check (auth.uid() = user_id);
create policy "generations_update_own" on public.generations for update using (auth.uid() = user_id);
create policy "generations_delete_own" on public.generations for delete using (auth.uid() = user_id);

create index generations_user_created_idx on public.generations(user_id, created_at desc);

-- Auto-create profile + credits on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username) values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  insert into public.credits (user_id, balance) values (new.id, 50);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();