-- Hermy privilege fix for projects where SQL Editor did not grant API roles.
-- Run this once in Supabase SQL Editor after 001_init.sql.

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.profiles, public.goals, public.goal_stages, public.inputs, public.tasks, public.proofs, public.badges, public.rewards, public.notifications, public.notify_slots, public.cheers, public.diaries to authenticated;
grant insert, update, delete on public.profiles, public.goals, public.goal_stages, public.inputs, public.tasks, public.proofs, public.badges, public.rewards, public.notifications, public.notify_slots, public.cheers, public.diaries to authenticated;
grant select, insert, update, delete on public.friendships to authenticated;
