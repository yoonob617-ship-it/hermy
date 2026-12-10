import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { judgeProof } from "@/lib/ai";
import { applyPassedProof, type GoalRuleState } from "@/lib/rules";
import { buildSuccessDiary } from "@/lib/diary";

const schema = z.object({ taskId: z.string().uuid().nullable().optional(), isFinal: z.boolean().default(false), demoMode: z.boolean().default(false), text: z.string().max(8000).default(""), imageDataUrls: z.array(z.string().startsWith("data:image/")).max(6).default([]), imagePaths: z.array(z.string()).max(6).default([]) });
function koreaToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()); }
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = schema.parse(await request.json()); const { id } = await context.params;
    const authClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData } = await authClient.auth.getUser(token); if (!userData.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal, error: goalError } = await admin.from("goals").select("id, user_id, title, raw_input, short_term_goal, evidence_needed, streak, best_streak, last_done_date, missed_count, level, levelup_offered, status").eq("id", id).eq("user_id", userData.user.id).single();
    if (goalError || !goal) return NextResponse.json({ error: "목표를 찾을 수 없어요." }, { status: 404 });
    let taskTitle = goal.title;
    if (body.taskId) { const { data: task } = await admin.from("tasks").select("title").eq("id", body.taskId).eq("goal_id", id).maybeSingle(); if (task) taskTitle = task.title; }
    const decision = await judgeProof({ taskTitle, proofText: body.text, evidenceNeeded: goal.evidence_needed, isFinal: body.isFinal, demoMode: body.demoMode, imageDataUrls: body.imageDataUrls });
    const { data: proof, error: proofError } = await admin.from("proofs").insert({ goal_id: id, task_id: body.taskId || null, is_final: body.isFinal, text: body.text, storage_paths: body.imagePaths, passed: decision.passed, score: decision.score, praise: decision.praise, feedback: decision.feedback, evidence_seen: decision.evidenceSeen }).select("id, passed, score, praise, feedback, evidence_seen").single();
    if (proofError) return NextResponse.json({ error: proofError.message }, { status: 500 });
    const events: Array<{ type: string; title: string; emoji: string }> = [];
    if (decision.passed) {
      if (body.taskId) await admin.from("tasks").update({ status: "done" }).eq("id", body.taskId).eq("goal_id", id);
      const previous: GoalRuleState = { streak: goal.streak, bestStreak: goal.best_streak, lastDoneDate: goal.last_done_date, missedCount: goal.missed_count, level: goal.level, levelupOffered: goal.levelup_offered };
      const applied = applyPassedProof(previous, koreaToday());
      const update: Record<string, unknown> = { streak: applied.state.streak, best_streak: applied.state.bestStreak, last_done_date: applied.state.lastDoneDate, missed_count: applied.state.missedCount, levelup_offered: applied.state.levelupOffered };
      if (body.isFinal) {
        update.status = "cleared"; update.cleared_at = new Date().toISOString();
        const { count } = await admin.from("proofs").select("id", { count: "exact", head: true }).eq("goal_id", id).eq("passed", true);
        const diary = buildSuccessDiary({ title: goal.title, rawInput: goal.raw_input, shortTermGoal: goal.short_term_goal, streak: applied.state.streak, proofCount: count ?? 1 });
        const { data: existingDiary } = await admin.from("diaries").select("id").eq("goal_id", id).maybeSingle();
        if (existingDiary) await admin.from("diaries").update({ headline: diary.headline, body: diary.body, lesson: diary.lesson, stats: diary.stats }).eq("id", existingDiary.id);
        else await admin.from("diaries").insert({ goal_id: id, headline: diary.headline, body: diary.body, lesson: diary.lesson, stats: diary.stats });
        await admin.from("badges").upsert({ user_id: userData.user.id, goal_id: id, code: "cleared", name: "클리어", emoji: "🏆" }, { onConflict: "goal_id,code" });
        events.push({ type: "badge", title: "클리어 트로피", emoji: "🏆" });
      }
      await admin.from("goals").update(update).eq("id", id);
      for (const event of applied.events) {
        events.push({ type: event.type, title: event.title, emoji: event.emoji });
        if (event.type === "badge") await admin.from("badges").upsert({ user_id: userData.user.id, goal_id: id, code: event.code, name: event.title, emoji: event.emoji }, { onConflict: "goal_id,code" });
        if (event.type === "reward") await admin.from("rewards").insert({ goal_id: id, title: event.title, description: "7일 연속 달성 보상 아이디어를 정해 보세요.", status: "unused" });
        await admin.from("notifications").insert({ user_id: userData.user.id, goal_id: id, kind: event.type === "badge" ? "praise" : event.type === "reward" ? "reward" : "levelup", text: event.title, channel: "app" });
      }
    }
    return NextResponse.json({ proof, decision, events });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "인증 처리에 실패했어요." }, { status: 400 }); }
}
