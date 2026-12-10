import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 }); const { data: user } = await createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } }).auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const { id } = await context.params; const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } }); const { data: goal } = await admin.from("goals").select("id, user_id, title, visibility").eq("id", id).single(); if (!goal || goal.user_id === user.user.id || goal.visibility === "private") return NextResponse.json({ error: "응원할 수 없는 목표예요." }, { status: 403 });
    const { data: cheer, error } = await admin.from("cheers").upsert({ goal_id: id, from_user: user.user.id }, { onConflict: "goal_id,from_user" }).select("id, goal_id, from_user").single(); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); await admin.from("notifications").insert({ user_id: goal.user_id, goal_id: id, kind: "praise", text: `${goal.title} 목표에 👏 응원이 도착했어요.`, channel: "app" }); return NextResponse.json({ cheer, notified: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "응원에 실패했어요." }, { status: 400 }); }
}
