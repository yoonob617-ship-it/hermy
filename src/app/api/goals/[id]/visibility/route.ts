import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
const schema = z.object({ visibility: z.enum(["private", "friends", "public"]) });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 }); const { visibility } = schema.parse(await request.json()); const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } }); const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 }); const { id } = await context.params; const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } }); const { data, error } = await admin.from("goals").update({ visibility }).eq("id", id).eq("user_id", user.user.id).select("id, visibility").single(); if (error || !data) return NextResponse.json({ error: error?.message || "목표를 찾을 수 없어요." }, { status: 404 }); return NextResponse.json({ goal: data });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "공개 범위 변경에 실패했어요." }, { status: 400 }); }
}
