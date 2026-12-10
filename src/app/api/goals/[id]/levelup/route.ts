import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { analyzeGoal } from "@/lib/ai";

const schema = z.object({ accept: z.boolean() });
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const { accept } = schema.parse(await request.json()); const { id } = await context.params;
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal } = await admin.from("goals").select("id, user_id, title, raw_input, short_term_goal, plans, chosen_plan, level, levelup_offered").eq("id", id).eq("user_id", user.user.id).single();
    if (!goal) return NextResponse.json({ error: "목표를 찾을 수 없어요." }, { status: 404 });
    if (!accept) return NextResponse.json({ accepted: false, goal });
    await admin.from("goal_stages").insert({ goal_id: id, level: goal.level, short_term_goal: goal.short_term_goal, chosen_plan: goal.chosen_plan, started_at: new Date().toISOString(), ended_at: new Date().toISOString() });
    const analysis = await analyzeGoal({ text: `${goal.raw_input}\n현재 레벨 ${goal.level}을 완료했어요. 다음 단계로 더 장기적이고 도전적인 목표와 플랜을 만들어 주세요.` });
    const result = analysis.result;
    const { data: updated, error } = await admin.from("goals").update({ title: result.title, emoji: result.emoji, category: result.category, current_state: result.currentState, short_term_goal: result.shortTermGoal, summary: result.summary, evidence_needed: result.evidenceNeeded, daily_proof_hint: result.dailyProofHint, reward_idea: result.rewardIdea, plans: result.plans, chosen_plan: {}, level: goal.level + 1, levelup_offered: false, status: "choosing" }).eq("id", id).select("id, title, emoji, level, plans, short_term_goal, summary").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ accepted: true, goal: updated, result, usedFallback: analysis.usedFallback });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "레벨업에 실패했어요." }, { status: 400 }); }
}
