import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { applyPassedProof } from "@/lib/rules";

const schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() });
function addDay(date: string) { const d = new Date(`${date}T12:00:00+09:00`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = schema.parse(await request.json()); const { id } = await context.params;
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal } = await admin.from("goals").select("id, user_id, title, streak, best_streak, last_done_date, missed_count, level, levelup_offered, daily_proof_hint").eq("id", id).eq("user_id", user.user.id).single();
    if (!goal) return NextResponse.json({ error: "목표를 찾을 수 없어요." }, { status: 404 });
    const date = body.date || (goal.last_done_date ? addDay(goal.last_done_date) : new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()));
    const applied = applyPassedProof({ streak: goal.streak, bestStreak: goal.best_streak, lastDoneDate: goal.last_done_date, missedCount: goal.missed_count, level: goal.level, levelupOffered: goal.levelup_offered }, date);
    const { data: task } = await admin.from("tasks").upsert({ goal_id: id, date, day_no: applied.state.streak, title: "데모 오늘 미션", detail: "발표용 데모 인증이에요.", proof_hint: goal.daily_proof_hint, status: "done", source: "app" }, { onConflict: "goal_id,date" }).select("id").single();
    await admin.from("proofs").insert({ goal_id: id, task_id: task?.id ?? null, is_final: false, text: "데모 모드에서 실천을 완료했어요.", storage_paths: [], passed: true, score: 100, praise: "데모 성공!", feedback: "", evidence_seen: "데모 모드 인증" });
    await admin.from("goals").update({ streak: applied.state.streak, best_streak: applied.state.bestStreak, last_done_date: applied.state.lastDoneDate, levelup_offered: applied.state.levelupOffered }).eq("id", id);
    for (const event of applied.events) {
      if (event.type === "reward") await admin.from("rewards").insert({ goal_id: id, title: "원하는 날 치팅권 🍕", description: "오늘은 목표를 잠시 쉬고 좋아하는 메뉴를 즐겨요.", status: "unused" });
      await admin.from("notifications").insert({ user_id: user.user.id, goal_id: id, kind: event.type === "reward" ? "reward" : event.type === "levelup" ? "levelup" : "praise", text: event.title, channel: "app" });
    }
    const { data: rewards } = await admin.from("rewards").select("id, title, status, use_date").eq("goal_id", id).order("created_at", { ascending: false });
    return NextResponse.json({ date, streak: applied.state.streak, events: applied.events, rewards: rewards ?? [] });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "데모 날짜 진행에 실패했어요." }, { status: 400 }); }
}
