import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const schema = z.object({ planIndex: z.number().int().min(0).max(2), tone: z.enum(["kind", "harsh", "cheer"]), notifyTimes: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1).max(6), visibility: z.enum(["private", "friends", "public"]) });
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = schema.parse(await request.json());
    const { id } = await context.params;
    const authClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData } = await authClient.auth.getUser(token);
    if (!userData.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: goal, error: goalError } = await admin.from("goals").select("id, user_id, plans, daily_proof_hint").eq("id", id).eq("user_id", userData.user.id).single();
    if (goalError || !goal) return NextResponse.json({ error: "목표를 찾을 수 없어요." }, { status: 404 });
    const plan = goal.plans?.[body.planIndex] ?? goal.plans?.[0] ?? { name: "천천히" };
    const { error: updateError } = await admin.from("goals").update({ chosen_plan: plan, tone: body.tone, notify_times: body.notifyTimes, visibility: body.visibility, status: "active", started_at: new Date().toISOString() }).eq("id", id);
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
    const today = new Date().toISOString().slice(0, 10);
    const { data: task, error: taskError } = await admin.from("tasks").upsert({ goal_id: id, date: today, day_no: 1, title: "오늘의 첫 한 걸음", detail: "목표를 위해 5분만 행동하고 인증을 남겨요.", proof_hint: goal.daily_proof_hint, status: "todo", source: "app" }, { onConflict: "goal_id,date" }).select().single();
    if (taskError) return NextResponse.json({ error: taskError.message }, { status: 500 });
    return NextResponse.json({ goalId: id, task });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "시작에 실패했어요." }, { status: 400 }); }
}
