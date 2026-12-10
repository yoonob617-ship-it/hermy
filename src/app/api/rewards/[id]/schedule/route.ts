import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const body = schema.parse(await request.json()); const { id } = await context.params;
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: reward } = await admin.from("rewards").select("id, goal_id, title, description, status").eq("id", id).single();
    if (!reward) return NextResponse.json({ error: "보상을 찾을 수 없어요." }, { status: 404 });
    const { data: goal } = await admin.from("goals").select("id").eq("id", reward.goal_id).eq("user_id", user.user.id).single(); if (!goal) return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
    const { data: updated, error } = await admin.from("rewards").update({ status: "scheduled", use_date: body.date }).eq("id", id).select("id, title, description, status, use_date").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ reward: updated });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "보상 날짜 지정에 실패했어요." }, { status: 400 }); }
}
