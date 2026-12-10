import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { analyzeGoal } from "@/lib/ai";

const requestSchema = z.object({
  text: z.string().max(12000).optional().default(""),
  voiceText: z.string().max(12000).optional().default(""),
  imageDataUrls: z.array(z.string().startsWith("data:image/")).max(6).optional().default([]),
  imageUrls: z.array(z.string().url()).max(6).optional().default([]),
  imagePaths: z.array(z.string()).max(6).optional().default([]),
});

export async function POST(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = requestSchema.parse(await request.json());
    if (!body.text && !body.voiceText && body.imageDataUrls.length === 0 && body.imageUrls.length === 0) return NextResponse.json({ error: "고민을 한 가지 이상 입력해 주세요." }, { status: 400 });
    const authClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const analyzed = await analyzeGoal(body);
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal, error: insertError } = await admin.from("goals").insert({
      user_id: userData.user.id, title: analyzed.result.title, emoji: analyzed.result.emoji, category: analyzed.result.category,
      raw_input: [body.text, body.voiceText].filter(Boolean).join("\n"), current_state: analyzed.result.currentState, short_term_goal: analyzed.result.shortTermGoal,
      summary: analyzed.result.summary, evidence_needed: analyzed.result.evidenceNeeded, daily_proof_hint: analyzed.result.dailyProofHint,
      reward_idea: analyzed.result.rewardIdea, plans: analyzed.result.plans, status: "choosing",
    }).select("id").single();
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });
    if (body.text || body.voiceText) await admin.from("inputs").insert({ goal_id: goal.id, kind: "text", text: [body.text, body.voiceText].filter(Boolean).join("\n") });
    if (body.imagePaths.length) await admin.from("inputs").insert(body.imagePaths.map((storage_path) => ({ goal_id: goal.id, kind: "image", storage_path })));
    return NextResponse.json({ goalId: goal.id, ...analyzed });
  } catch (error) {
    const message = error instanceof z.ZodError ? "입력 형식을 확인해 주세요." : error instanceof Error ? error.message : "분석에 실패했어요.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
