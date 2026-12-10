import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
const schema = z.object({ friendshipId: z.string().uuid() });
export async function POST(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const { friendshipId } = schema.parse(await request.json()); const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await admin.from("friendships").update({ status: "accepted" }).eq("id", friendshipId).eq("addressee_id", user.user.id).select("id, requester_id, addressee_id, status").single();
    if (error || !data) return NextResponse.json({ error: error?.message || "친구 요청을 찾을 수 없어요." }, { status: 404 });
    await admin.from("notifications").insert({ user_id: data.requester_id, kind: "system", text: "친구 요청을 수락했어요.", channel: "app" });
    return NextResponse.json({ friendship: data });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "친구 수락에 실패했어요." }, { status: 400 }); }
}
