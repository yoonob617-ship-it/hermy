import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { generateToday } from "@/lib/ai";
import { z } from "zod";

const schema = z.object({ dayNo: z.number().int().min(1).optional() });
function searchUrl(type: string, query: string) { const encoded = encodeURIComponent(query); return type === "youtube" ? `https://www.youtube.com/results?search_query=${encoded}` : `https://www.google.com/search?q=${encoded}`; }
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = schema.parse(await request.json()); const { id } = await context.params;
    const authClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData } = await authClient.auth.getUser(token); if (!userData.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal, error: goalError } = await admin.from("goals").select("id, user_id, title, short_term_goal, chosen_plan, plans, status").eq("id", id).eq("user_id", userData.user.id).single();
    if (goalError || !goal) return NextResponse.json({ error: "목표를 찾을 수 없어요." }, { status: 404 });
    const today = new Date().toISOString().slice(0, 10); const { data: existing } = await admin.from("tasks").select("id, title, detail, proof_hint, tip, question, date").eq("goal_id", id).eq("date", today).maybeSingle();
    if (existing?.tip && existing.question) return NextResponse.json({ task: existing, material: existing.tip, materialUrl: existing.tip?.query ? searchUrl(existing.tip.type, existing.tip.query) : null, reused: true });
    const plan = goal.chosen_plan?.name || goal.plans?.[0]?.name || "천천히";
    const generated = await generateToday({ title: goal.title, shortTermGoal: goal.short_term_goal, chosenPlan: plan, dayNo: body.dayNo || 1, recentRecords: "", answers: "" });
    const taskQuery = existing ? admin.from("tasks").update({ title: generated.title, detail: generated.detail, proof_hint: generated.proofHint, tip: generated.material, question: generated.question }).eq("id", existing.id) : admin.from("tasks").insert({ goal_id: id, date: today, day_no: body.dayNo || 1, title: generated.title, detail: generated.detail, proof_hint: generated.proofHint, tip: generated.material, question: generated.question, status: "todo", source: "app" });
    const { data: task, error: taskError } = await taskQuery.select("id, title, detail, proof_hint, tip, question, date").single();
    if (taskError) return NextResponse.json({ error: taskError.message }, { status: 500 });
    await admin.from("notifications").insert({ user_id: userData.user.id, goal_id: id, kind: "mission", text: generated.title, channel: "app" });
    return NextResponse.json({ task, material: generated.material, materialUrl: searchUrl(generated.material.type, generated.material.query), reused: false });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "오늘 미션 생성에 실패했어요." }, { status: 400 }); }
}
