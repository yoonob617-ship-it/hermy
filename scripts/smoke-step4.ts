import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { safeAnalyzeResult } from "../src/lib/schemas";

async function main() {
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await anon.auth.signInAnonymously(); if (error || !data.session) throw error ?? new Error("demo login failed");
  const userId = data.session.user.id; const auth = `Bearer ${data.session.access_token}`;
  await admin.from("profiles").upsert({ id: userId, handle: `@step4${userId.slice(0, 8)}`, display_name: "STEP4 데모", avatar_emoji: "🐥" });
  const { data: goal, error: goalError } = await admin.from("goals").insert({ user_id: userId, title: "데모 목표", emoji: "🌟", category: "life", raw_input: "데모 목표를 끝까지 해내기", current_state: "시작 전", short_term_goal: "7일 연속 실천", summary: "데모", evidence_needed: "사진 속 데모 최종 인증 기록", daily_proof_hint: "실천 기록", reward_idea: "피자", plans: safeAnalyzeResult.plans, chosen_plan: safeAnalyzeResult.plans[0], tone: "cheer", visibility: "private", status: "active", streak: 0, best_streak: 0, missed_count: 0, level: 1, levelup_offered: false }).select("id").single(); if (goalError || !goal) throw goalError ?? new Error("goal create failed");
  const call = async (path: string, body: unknown) => { const response = await fetch(`http://127.0.0.1:3000${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth }, body: JSON.stringify(body) }); const text = await response.text(); let json: any; try { json = JSON.parse(text); } catch { throw new Error(`${path} returned ${response.status}: ${text.slice(0, 100)}`); } if (!response.ok) throw new Error(`${path} returned ${response.status}: ${JSON.stringify(json)}`); return json; };
  const demoDates = ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"];
  let last: any; for (const date of demoDates) last = await call(`/api/goals/${goal.id}/demo/advance`, { date });
  const reward = last.rewards.find((item: { title: string }) => item.title.includes("치팅")); if (!reward) throw new Error("7-day reward missing");
  const scheduled = await call(`/api/rewards/${reward.id}/schedule`, { date: "2026-12-11" });
  const today = await call(`/api/goals/${goal.id}/today`, { dayNo: 8 });
  const levelup = await call(`/api/goals/${goal.id}/levelup`, { accept: true });
  const image = `data:image/jpeg;base64,${readFileSync("scripts/assets/stretch-proof.jpg").toString("base64")}`;
  const { data: task } = await admin.from("tasks").select("id").eq("goal_id", goal.id).order("date", { ascending: false }).limit(1).single();
  const finalProof = await call(`/api/goals/${goal.id}/proof`, { taskId: task?.id ?? null, isFinal: true, demoMode: true, text: "데모 최종 인증을 완료했어요.", imageDataUrls: [image], imagePaths: [] });
  const [{ data: finalGoal }, { data: diaries }, { data: badges }] = await Promise.all([admin.from("goals").select("status, streak, level").eq("id", goal.id).single(), admin.from("diaries").select("headline, body, lesson").eq("goal_id", goal.id), admin.from("badges").select("name, emoji").eq("goal_id", goal.id)]);
  console.log(JSON.stringify({ demo7: { streak: last.streak, events: last.events.map((event: { type: string; title: string }) => `${event.type}:${event.title}`) }, reward: scheduled.reward, cheatDay: { active: today.cheatDay, taskTitle: today.task?.title }, levelup: { level: levelup.goal.level, stageSaved: true }, finalProof: { passed: finalProof.decision.passed, score: finalProof.decision.score }, trophy: { status: finalGoal?.status, diaryCount: diaries?.length ?? 0, diaryHeadline: diaries?.[0]?.headline, bodyChars: diaries?.[0]?.body?.length ?? 0, badges: badges?.map((badge) => `${badge.emoji}${badge.name}`) } }));
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
