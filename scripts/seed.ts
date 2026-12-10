import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_PASSWORD;
if (!url || !serviceKey || !password) throw new Error("NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_PASSWORD are required");

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const users = [
  { email: "obi@hermy.demo", handle: "@obi", display_name: "오비", avatar_emoji: "🐥" },
  { email: "friend@hermy.demo", handle: "@friend", display_name: "프렌드", avatar_emoji: "🌿" },
];

async function getOrCreateUser(email: string) {
  const { data: listed, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  const existing = listed.users.find((user) => user.email === email);
  if (existing) return existing;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error(`Unable to create ${email}`);
  return data.user;
}

async function main() {
  const created = await Promise.all(users.map((user) => getOrCreateUser(user.email)));
  for (const [index, user] of created.entries()) {
    const profile = users[index];
    const { error } = await admin.from("profiles").upsert({ id: user.id, handle: profile.handle, display_name: profile.display_name, avatar_emoji: profile.avatar_emoji });
    if (error) throw error;
  }
  const obi = created[0];
  const friend = created[1];
  const { data: existing } = await admin.from("goals").select("id").eq("user_id", obi.id).eq("title", "식단 -3kg").maybeSingle();
  let activeGoalId = existing?.id;
  if (!activeGoalId) {
    const { data, error } = await admin.from("goals").insert({
      user_id: obi.id, title: "식단 -3kg", emoji: "🥗", category: "health", raw_input: "건강하게 3kg 감량하고 싶어", current_state: "야식이 잦고 기록이 없다", short_term_goal: "2주 동안 저녁 식단을 10회 기록하기", summary: "무리한 제한 대신 기록으로 식습관을 바꿔요.", evidence_needed: "식사 기록과 시작·종료 체중", daily_proof_hint: "오늘 먹은 한 끼를 사진이나 한 줄로 남겨요.", reward_idea: "원하는 날 메뉴 1개 치팅권", plans: [{ title: "🐢 천천히", detail: "하루 한 끼 기록" }, { title: "🚀 빡세게", detail: "하루 세 끼 기록" }, { title: "🤝 친구와 함께", detail: "친구에게 저녁 인증" }], chosen_plan: { title: "🐢 천천히" }, tone: "cheer", visibility: "private", status: "active", level: 1, streak: 6, best_streak: 6, missed_count: 0, started_at: new Date().toISOString() }).select("id").single();
    if (error || !data) throw error ?? new Error("Unable to create active goal");
    activeGoalId = data.id;
  }
  await admin.from("tasks").upsert({ goal_id: activeGoalId, date: new Date().toISOString().slice(0, 10), day_no: 7, title: "오늘의 식사 한 끼 기록", detail: "가장 편한 한 끼를 사진 또는 텍스트로 남겨요.", proof_hint: "음식 사진 또는 메뉴 한 줄", status: "todo", source: "app" }, { onConflict: "goal_id,date" });
  const { data: cleared, error: clearedError } = await admin.from("goals").insert({ user_id: obi.id, title: "미뤄둔 연락 보내기", emoji: "💌", category: "relationships", raw_input: "고마운 사람에게 연락하고 싶어", current_state: "미루고 있다", short_term_goal: "7일 안에 연락 보내기", summary: "작은 용기가 관계를 다시 움직였어요.", evidence_needed: "보낸 메시지", daily_proof_hint: "짧은 안부부터 시작해요.", reward_idea: "좋아하는 카페 가기", plans: [], chosen_plan: {}, tone: "kind", visibility: "public", status: "cleared", level: 1, streak: 7, best_streak: 7, started_at: new Date(Date.now() - 86400000 * 10).toISOString(), cleared_at: new Date(Date.now() - 86400000 * 3).toISOString() }).select("id").single();
  if (clearedError) throw clearedError;
  if (cleared) await admin.from("diaries").insert({ goal_id: cleared.id, headline: "나는 미루던 말을 건넸다", body: "작은 메시지 하나가 마음의 문을 열었다.", lesson: "완벽한 문장보다 먼저 건네는 용기가 중요했다.", stats: { streak: 7, level: 1 } });
  console.log(`Seed complete: ${users.length} demo users, active goal for @obi, cleared goal with diary. Friend user id: ${friend.id}`);
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
