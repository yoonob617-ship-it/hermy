import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
async function currentUser(request: Request) { const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return null; const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { headers: { Authorization: `Bearer ${token}` } } }); const { data } = await auth.auth.getUser(token); return data.user ?? null; }
export async function GET(request: Request) {
  try {
    const user = await currentUser(request); if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
    const [{ data: sent }, { data: received }] = await Promise.all([admin.from("friendships").select("requester_id, addressee_id").eq("requester_id", user.id).eq("status", "accepted"), admin.from("friendships").select("requester_id, addressee_id").eq("addressee_id", user.id).eq("status", "accepted")]);
    const friends = [...(sent ?? []), ...(received ?? [])]; const friendIds = friends.map((item) => item.requester_id === user.id ? item.addressee_id : item.requester_id);
    if (!friendIds.length) return NextResponse.json({ friends: [], items: [] });
    const { data: goals, error } = await admin.from("goals").select("id, user_id, title, emoji, summary, streak, level, visibility, status, created_at").eq("visibility", "public").in("user_id", friendIds).order("created_at", { ascending: false }).limit(50); if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const visible = goals ?? []; const goalIds = visible.map((goal) => goal.id); const ownerIds = [...new Set(visible.map((goal) => goal.user_id))];
    const [{ data: profiles }, { data: proofs }, { data: comments }, { data: reactions }] = await Promise.all([
      admin.from("profiles").select("id, handle, display_name, avatar_emoji").in("id", ownerIds),
      goalIds.length ? admin.from("proofs").select("id, goal_id, text, score, created_at, storage_paths").in("goal_id", goalIds).eq("passed", true).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      goalIds.length ? admin.from("goal_comments").select("id, goal_id, user_id, text, created_at, profiles(handle, display_name, avatar_emoji)").in("goal_id", goalIds).order("created_at", { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
      goalIds.length ? admin.from("goal_reactions").select("goal_id, emoji, user_id").in("goal_id", goalIds) : Promise.resolve({ data: [] }),
    ]);
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile])); const proofMap = new Map<string, NonNullable<typeof proofs>[number]>(); for (const proof of proofs ?? []) if (!proofMap.has(proof.goal_id)) proofMap.set(proof.goal_id, proof);
    const items = await Promise.all(visible.map(async (goal) => { const recent = proofMap.get(goal.id); const photos = await Promise.all((recent?.storage_paths ?? []).slice(0, 3).map(async (path: string) => (await admin.storage.from("proofs").createSignedUrl(path, 600)).data?.signedUrl).filter(Boolean)); const goalReactions = (reactions ?? []).filter((reaction) => reaction.goal_id === goal.id); return { ...goal, owner: profileMap.get(goal.user_id), recentProof: recent ? { id: recent.id, text: recent.text, score: recent.score, created_at: recent.created_at, photos } : null, comments: (comments ?? []).filter((comment) => comment.goal_id === goal.id).slice(-5), reactions: goalReactions.reduce<Record<string, number>>((counts, reaction) => { counts[reaction.emoji] = (counts[reaction.emoji] ?? 0) + 1; return counts; }, {}), myReactions: goalReactions.filter((reaction) => reaction.user_id === user.id).map((reaction) => reaction.emoji) }; }));
    return NextResponse.json({ friends: profiles ?? [], items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "피드를 불러오지 못했어요." }, { status: 400 }); }
}
