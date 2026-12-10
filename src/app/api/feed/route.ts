import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
async function currentUser(request: Request) { const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return null; const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } }); const { data } = await auth.auth.getUser(token); return data.user ?? null; }
export async function GET(request: Request) {
  try {
    const user = await currentUser(request); if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const [{ data: sent }, { data: received }] = await Promise.all([admin.from("friendships").select("id, requester_id, addressee_id, status").eq("requester_id", user.id).eq("status", "accepted"), admin.from("friendships").select("id, requester_id, addressee_id, status").eq("addressee_id", user.id).eq("status", "accepted")]);
    const friends = [...(sent ?? []), ...(received ?? [])]; const friendIds = friends.map((item) => item.requester_id === user.id ? item.addressee_id : item.requester_id);
    const { data: goals, error } = await admin.from("goals").select("id, user_id, title, emoji, summary, streak, level, visibility, status, created_at").in("visibility", ["public", "friends"]).order("created_at", { ascending: false }); if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const visible = (goals ?? []).filter((goal) => goal.visibility === "public" || friendIds.includes(goal.user_id)); const ownerIds = [...new Set(visible.map((goal) => goal.user_id))]; const { data: profiles } = ownerIds.length ? await admin.from("profiles").select("id, handle, display_name, avatar_emoji").in("id", ownerIds) : { data: [] };
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const items = await Promise.all(visible.map(async (goal) => { const { data: proofs } = await admin.from("proofs").select("id, text, score, created_at, storage_paths").eq("goal_id", goal.id).eq("passed", true).order("created_at", { ascending: false }).limit(1); const recent = proofs?.[0]; const photos = await Promise.all((recent?.storage_paths ?? []).slice(0, 3).map(async (path: string) => (await admin.storage.from("proofs").createSignedUrl(path, 600)).data?.signedUrl).filter(Boolean)); return { ...goal, owner: profileMap.get(goal.user_id), recentProof: recent ? { id: recent.id, text: recent.text, score: recent.score, created_at: recent.created_at, photos } : null }; }));
    return NextResponse.json({ friends: profiles ?? [], items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "피드를 불러오지 못했어요." }, { status: 400 }); }
}
