-- Per-user Slack OAuth connections. Apply in Supabase SQL Editor.
create table if not exists public.slack_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  team_id text not null,
  team_name text not null default '',
  bot_user_id text,
  channel_id text,
  channel_name text,
  access_token_encrypted text not null,
  webhook_url_encrypted text,
  connected_at timestamptz not null default now(),
  unique (user_id, team_id)
);

alter table public.slack_connections enable row level security;
create policy slack_connections_select on public.slack_connections for select to authenticated using (user_id = auth.uid());
create policy slack_connections_delete on public.slack_connections for delete to authenticated using (user_id = auth.uid());
create index if not exists slack_connections_user_idx on public.slack_connections(user_id);
