import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!; const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!; const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const anon = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: sessionData, error: signInError } = await anon.auth.signInAnonymously(); if (signInError || !sessionData.session) throw signInError ?? new Error("anonymous sign-in failed");
  const userId = sessionData.session.user.id; const handle = `@proof${userId.replaceAll("-", "").slice(0, 12)}`;
  const { error: profileError } = await admin.from("profiles").upsert({ id: userId, handle, display_name: "Proof Demo", avatar_emoji: "🐥" }); if (profileError) throw profileError;
  const { data: goal, error: goalError } = await admin.from("goals").insert({ user_id: userId, title: "5분 스트레칭", emoji: "🧘", category: "health", raw_input: "스트레칭", current_state: "앉아 있는 시간이 길다", short_term_goal: "일주일 동안 매일 스트레칭", summary: "작은 스트레칭 루틴", evidence_needed: "스트레칭 수행 장면과 오늘 날짜가 보이는 사진", daily_proof_hint: "수행 장면을 찍어요.", reward_idea: "좋아하는 차", plans: [], chosen_plan: {}, tone: "cheer", visibility: "private", status: "active" }).select("id").single(); if (goalError || !goal) throw goalError ?? new Error("goal create failed");
  const goalId = goal.id;
  const { data: task, error: taskError } = await admin.from("tasks").insert({ goal_id: goalId, date: new Date().toISOString().slice(0, 10), day_no: 1, title: "5분 스트레칭 하기", detail: "가벼운 스트레칭을 해요.", proof_hint: "수행 장면 사진", status: "todo", source: "app" }).select("id").single(); if (taskError || !task) throw taskError ?? new Error("task create failed");
  const taskId = task.id;
  const passImage = `data:image/jpeg;base64,${readFileSync("scripts/assets/stretch-proof.jpg").toString("base64")}`;
  const wrongImage = `data:image/jpeg;base64,${readFileSync("scripts/assets/kakao-capture-sample.jpg").toString("base64")}`;
  async function submit(image: string, isFinal: boolean, text: string) { const response = await fetch(`http://localhost:3000/api/goals/${goalId}/proof`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session!.access_token}` }, body: JSON.stringify({ taskId, isFinal, text, imageDataUrls: [image], imagePaths: [] }) }); return { status: response.status, body: await response.json() }; }
  const passed = await submit(passImage, false, "5분 스트레칭을 완료했어요.");
  const failed = await submit(wrongImage, true, "최종 증거라고 생각해요.");
  console.log(JSON.stringify({ demo: "anonymous proof user", pass: { http: passed.status, passed: passed.body.decision?.passed, score: passed.body.decision?.score, events: passed.body.events?.map((event: { type: string }) => event.type) }, wrongFinal: { http: failed.status, passed: failed.body.decision?.passed, score: failed.body.decision?.score, evidenceSeen: failed.body.decision?.evidenceSeen } }));
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
