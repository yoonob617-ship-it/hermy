import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export async function DELETE(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); const { friendshipId } = await request.json(); if (!token || !friendshipId) return NextResponse.json({ error: "요청 정보가 부족해요." }, { status: 400 });
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } }); const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } }); const { error } = await admin.from("friendships").delete().eq("id", friendshipId).or(`requester_id.eq.${user.user.id},addressee_id.eq.${user.user.id}`); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ deleted: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "친구 삭제에 실패했어요." }, { status: 400 }); }
}
