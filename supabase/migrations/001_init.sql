-- Hermy initial schema
-- Apply in Supabase Dashboard > SQL Editor, or with Supabase CLI after linking.

create extension if not exists pgcrypto;

create type public.friendship_status as enum ('pending', 'accepted');
create type public.goal_tone as enum ('kind', 'harsh', 'cheer');
create type public.goal_visibility as enum ('private', 'friends', 'public');
create type public.goal_status as enum ('draft', 'choosing', 'active', 'cleared', 'paused');
create type public.input_kind as enum ('text', 'image', 'voice');
create type public.task_status as enum ('todo', 'done', 'missed');
create type public.task_source as enum ('app', 'hermes');
create type public.notification_kind as enum ('mission', 'tip', 'question', 'nag', 'praise', 'reward', 'levelup', 'system');
create type public.notification_channel as enum ('app', 'slack', 'push');
create type public.reward_status as enum ('unused', 'scheduled', 'used');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^@[a-zA-Z0-9_]{2,30}$'),
  display_name text not null default '',
  avatar_emoji text not null default '🐥',
  slack_user_id text,
  push_subscription jsonb,
  created_at timestamptz not null default now()
);

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  emoji text not null default '🐥',
  category text not null default 'life',
  raw_input text not null default '',
  current_state text not null default '',
  short_term_goal text not null default '',
  summary text not null default '',
  evidence_needed text not null default '',
  daily_proof_hint text not null default '',
  reward_idea text not null default '',
  plans jsonb not null default '[]'::jsonb,
  chosen_plan jsonb,
  tone public.goal_tone not null default 'cheer',
  notify_times text[] not null default array['09:00', '21:00'],
  visibility public.goal_visibility not null default 'private',
  status public.goal_status not null default 'draft',
  level integer not null default 1 check (level > 0),
  streak integer not null default 0 check (streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_done_date date,
  missed_count integer not null default 0 check (missed_count >= 0),
  levelup_offered boolean not null default false,
  started_at timestamptz,
  cleared_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.goal_stages (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  level integer not null check (level > 0),
  short_term_goal text not null default '',
  chosen_plan jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  unique (goal_id, level)
);

create table public.inputs (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  kind public.input_kind not null,
  text text,
  storage_path text,
  created_at timestamptz not null default now(),
  check (text is not null or storage_path is not null)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  date date not null,
  day_no integer not null default 1 check (day_no > 0),
  title text not null,
  detail text not null default '',
  proof_hint text not null default '',
  tip jsonb,
  question text,
  status public.task_status not null default 'todo',
  source public.task_source not null default 'app',
  created_at timestamptz not null default now(),
  unique (goal_id, date)
);

create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  is_final boolean not null default false,
  text text not null default '',
  storage_paths text[] not null default '{}',
  passed boolean not null default false,
  score integer not null default 0 check (score between 0 and 100),
  praise text not null default '',
  feedback text not null default '',
  evidence_seen text not null default '',
  created_at timestamptz not null default now()
);

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  code text not null,
  name text not null,
  emoji text not null default '🏅',
  created_at timestamptz not null default now(),
  unique (goal_id, code)
);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  description text not null default '',
  status public.reward_status not null default 'unused',
  use_date date,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete cascade,
  kind public.notification_kind not null,
  text text not null,
  channel public.notification_channel not null default 'app',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.notify_slots (
  goal_id uuid not null references public.goals(id) on delete cascade,
  slot_key text not null check (slot_key ~ '^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$'),
  claimed_at timestamptz not null default now(),
  primary key (goal_id, slot_key)
);

create table public.cheers (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  from_user uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (goal_id, from_user)
);

create table public.diaries (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  headline text not null,
  body text not null,
  lesson text not null default '',
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index friendships_requester_idx on public.friendships(requester_id, status);
create index friendships_addressee_idx on public.friendships(addressee_id, status);
create index goals_user_status_idx on public.goals(user_id, status);
create index goals_visibility_idx on public.goals(visibility, status);
create index goal_stages_goal_idx on public.goal_stages(goal_id, level);
create index inputs_goal_idx on public.inputs(goal_id, created_at desc);
create index tasks_goal_date_idx on public.tasks(goal_id, date desc);
create index proofs_goal_created_idx on public.proofs(goal_id, created_at desc);
create index badges_user_idx on public.badges(user_id, created_at desc);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index cheers_goal_idx on public.cheers(goal_id, created_at desc);
create index diaries_goal_idx on public.diaries(goal_id, created_at desc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, handle, display_name, avatar_emoji)
  values (
    new.id,
    '@user_' || substr(replace(new.id::text, '-', ''), 1, 10),
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_emoji', '🐥')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.are_accepted_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b)
        or (f.requester_id = b and f.addressee_id = a))
  );
$$;

create or replace function public.can_view_goal(target_goal_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.goals g
    where g.id = target_goal_id
      and (g.user_id = auth.uid()
        or g.visibility = 'public'
        or (g.visibility = 'friends' and public.are_accepted_friends(auth.uid(), g.user_id)))
  );
$$;

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.goals enable row level security;
alter table public.goal_stages enable row level security;
alter table public.inputs enable row level security;
alter table public.tasks enable row level security;
alter table public.proofs enable row level security;
alter table public.badges enable row level security;
alter table public.rewards enable row level security;
alter table public.notifications enable row level security;
alter table public.notify_slots enable row level security;
alter table public.cheers enable row level security;
alter table public.diaries enable row level security;

create policy profiles_select on public.profiles for select to authenticated
using (id = auth.uid() or public.are_accepted_friends(auth.uid(), id));
create policy profiles_insert on public.profiles for insert to authenticated
with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy friendships_select on public.friendships for select to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());
create policy friendships_insert on public.friendships for insert to authenticated
with check (requester_id = auth.uid());
create policy friendships_update on public.friendships for update to authenticated
using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
create policy friendships_delete on public.friendships for delete to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());

create policy goals_select on public.goals for select to authenticated using (public.can_view_goal(id));
create policy goals_insert on public.goals for insert to authenticated with check (user_id = auth.uid());
create policy goals_update on public.goals for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy goals_delete on public.goals for delete to authenticated using (user_id = auth.uid());

create policy goal_stages_select on public.goal_stages for select to authenticated using (public.can_view_goal(goal_id));
create policy goal_stages_owner on public.goal_stages for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())) with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy inputs_select on public.inputs for select to authenticated using (public.can_view_goal(goal_id));
create policy inputs_owner on public.inputs for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())) with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy tasks_select on public.tasks for select to authenticated using (public.can_view_goal(goal_id));
create policy tasks_owner on public.tasks for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())) with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy proofs_select on public.proofs for select to authenticated using (public.can_view_goal(goal_id));
create policy proofs_owner on public.proofs for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())) with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy badges_select on public.badges for select to authenticated using (public.can_view_goal(goal_id));
create policy badges_owner on public.badges for all to authenticated using (user_id = auth.uid());
create policy rewards_select on public.rewards for select to authenticated using (public.can_view_goal(goal_id));
create policy rewards_owner on public.rewards for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy notifications_owner on public.notifications for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notify_slots_owner on public.notify_slots for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())) with check (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy cheers_select on public.cheers for select to authenticated using (public.can_view_goal(goal_id));
create policy cheers_insert on public.cheers for insert to authenticated with check (from_user = auth.uid() and public.can_view_goal(goal_id));
create policy cheers_delete on public.cheers for delete to authenticated using (from_user = auth.uid());
create policy diaries_select on public.diaries for select to authenticated using (public.can_view_goal(goal_id));
create policy diaries_owner on public.diaries for all to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid()));

insert into storage.buckets (id, name, public)
values ('proofs', 'proofs', false)
on conflict (id) do update set public = false;

create policy proof_objects_select on storage.objects for select to authenticated
using (bucket_id = 'proofs' and (owner_id = auth.uid()::text or (storage.foldername(name))[1] = auth.uid()::text));
create policy proof_objects_insert on storage.objects for insert to authenticated
with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy proof_objects_update on storage.objects for update to authenticated
using (bucket_id = 'proofs' and owner_id = auth.uid()::text)
with check (bucket_id = 'proofs' and owner_id = auth.uid()::text);
create policy proof_objects_delete on storage.objects for delete to authenticated
using (bucket_id = 'proofs' and owner_id = auth.uid()::text);
