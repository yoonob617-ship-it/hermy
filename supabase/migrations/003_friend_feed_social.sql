-- Social interactions for friend-only public goal feed.
create table if not exists public.goal_comments (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 500),
  created_at timestamptz not null default now()
);
create table if not exists public.goal_reactions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 8),
  created_at timestamptz not null default now(),
  unique (goal_id, user_id, emoji)
);
create index if not exists goal_comments_goal_idx on public.goal_comments(goal_id, created_at desc);
create index if not exists goal_reactions_goal_idx on public.goal_reactions(goal_id, created_at desc);
alter table public.goal_comments enable row level security;
alter table public.goal_reactions enable row level security;
create policy goal_comments_select on public.goal_comments for select to authenticated using (public.can_view_goal(goal_id));
create policy goal_comments_insert on public.goal_comments for insert to authenticated with check (user_id = auth.uid() and public.can_view_goal(goal_id));
create policy goal_comments_delete on public.goal_comments for delete to authenticated using (user_id = auth.uid());
create policy goal_reactions_select on public.goal_reactions for select to authenticated using (public.can_view_goal(goal_id));
create policy goal_reactions_insert on public.goal_reactions for insert to authenticated with check (user_id = auth.uid() and public.can_view_goal(goal_id));
create policy goal_reactions_delete on public.goal_reactions for delete to authenticated using (user_id = auth.uid());
