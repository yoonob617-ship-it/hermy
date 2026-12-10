import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
function adminClient() { return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } }); }
function authorized(request: Request) { return Boolean(process.env.HERMES_TOKEN && request.headers.get("x-hermes-token") === process.env.HERMES_TOKEN); }
function koreaNow() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()); }
function koreaToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()); }
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const admin = adminClient(); const today = koreaToday(); const now = koreaNow(); const { data: goals, error } = await admin.from("goals").select("id, title, short_term_goal, chosen_plan, tone, notify_times, streak, level, levelup_offered, status, user_id, profiles(handle, slack_user_id)").eq("status", "active"); if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const due: Array<Record<string, unknown>> = [];
  for (const goal of goals ?? []) {
    const profile = Array.isArray(goal.profiles) ? goal.profiles[0] : goal.profiles; const { data: task } = await admin.from("tasks").select("id, title, detail, proof_hint, status, date").eq("goal_id", goal.id).eq("date", today).maybeSingle(); const { data: history } = await admin.from("tasks").select("date, title, status").eq("goal_id", goal.id).order("date", { ascending: false }).limit(5); const { count: unreadCount } = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", goal.user_id).is("read_at", null);
    const times = (goal.notify_times ?? []).filter((time: string) => time <= now).sort(); const latest = times.at(-1); const slot = latest ? `${today} ${latest}` : null; let checkin = false; if (slot) { const { data: claimed } = await admin.from("notify_slots").select("goal_id").eq("goal_id", goal.id).eq("slot_key", slot).maybeSingle(); if (!claimed) { const { error: claimError } = await admin.from("notify_slots").insert({ goal_id: goal.id, slot_key: slot }); checkin = !claimError || claimError.code === "23514"; } }
    const base = { goalId: goal.id, userHandle: profile?.handle ?? null, title: goal.title, shortTermGoal: goal.short_term_goal, chosenPlan: goal.chosen_plan, dayNo: goal.streak + 1, todayTask: task ?? null, recentHistory: history ?? [], tone: goal.tone, nagLevel: Math.min(3, Math.max(1, Math.ceil((unreadCount ?? 0) / 2))), unreadCount: unreadCount ?? 0, slackUserId: profile?.slack_user_id ?? null };
    if (checkin) due.push({ ...base, kind: "checkin" });
    const lastNotify = latest ? Date.parse(`${today}T${latest}:00+09:00`) : 0; const { data: nags } = await admin.from("notifications").select("created_at").eq("goal_id", goal.id).eq("kind", "nag").gte("created_at", `${today}T00:00:00+09:00`); const lastNag = nags?.map((item) => Date.parse(item.created_at)).sort().at(-1) ?? 0; if (task && task.status !== "done" && lastNotify && Date.now() - lastNotify >= 3 * 60 * 60 * 1000 && Date.now() - lastNag >= 3 * 60 * 60 * 1000 && (nags?.length ?? 0) < 3) due.push({ ...base, kind: "nag" });
    if (goal.levelup_offered) due.push({ ...base, kind: "levelup" });
  }
  return NextResponse.json({ items: due, today, now });
}
