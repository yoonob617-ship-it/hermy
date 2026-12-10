import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const schema = z.object({ handle: z.string().regex(/^@[a-zA-Z0-9_]{2,30}$/) });
export async function POST(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const { handle } = schema.parse(await request.json());
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: user } = await auth.auth.getUser(token); if (!user.user) return NextResponse.json({ error: "로그인이 만료됐어요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: target } = await admin.from("profiles").select("id, handle, display_name, avatar_emoji").eq("handle", handle).single();
    if (!target) return NextResponse.json({ error: "해당 아이디를 찾을 수 없어요." }, { status: 404 });
    if (target.id === user.user.id) return NextResponse.json({ error: "자기 자신은 친구로 추가할 수 없어요." }, { status: 400 });
    const { data: friendship, error } = await admin.from("friendships").upsert({ requester_id: user.user.id, addressee_id: target.id, status: "pending" }, { onConflict: "requester_id,addressee_id" }).select("id, requester_id, addressee_id, status").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await admin.from("notifications").insert({ user_id: target.id, kind: "system", text: `${handle}님에게 친구 요청이 왔어요.`, channel: "app" });
    return NextResponse.json({ friendship, target });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "친구 요청에 실패했어요." }, { status: 400 }); }
}
