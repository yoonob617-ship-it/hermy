"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

type Profile = { id: string; handle: string; display_name: string; avatar_emoji: string };
type Goal = { id: string; title: string; emoji: string; summary: string; streak: number; level: number; status: string };
const supabase = createClient();

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function loadProfileAndGoals(userId: string) {
    const [{ data: profileData, error: profileError }, { data: goalData, error: goalError }] = await Promise.all([
      supabase.from("profiles").select("id, handle, display_name, avatar_emoji").eq("id", userId).single(),
      supabase.from("goals").select("id, title, emoji, summary, streak, level, status").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    if (profileError && profileError.code !== "PGRST116") setError(profileError.message);
    if (goalError) setError(goalError.message);
    setProfile(profileData); setGoals(goalData ?? []);
  }
  async function loadSession() {
    setLoading(true); setError("");
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) setError(sessionError.message);
    const currentUser = data.session?.user ?? null; setUser(currentUser);
    if (currentUser) await loadProfileAndGoals(currentUser.id);
    setLoading(false);
  }
  useEffect(() => {
    void loadSession();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) void loadProfileAndGoals(session.user.id); else { setProfile(null); setGoals([]); }
    });
    return () => data.subscription.unsubscribe();
    // The session loader is stable for this single-page bootstrap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (loading) return <main className="shell"><div className="loading-card">헤르미가 준비 중이에요… 🐥</div></main>;
  if (!user) return <LoginPanel message={message} error={error} onMessage={setMessage} onError={setError} />;
  if (!profile || profile.handle.startsWith("@user_")) return <Onboarding user={user} onComplete={loadSession} error={error} />;
  return <Dashboard profile={profile} goals={goals} onRefresh={() => loadProfileAndGoals(user.id)} onSignOut={() => supabase.auth.signOut()} />;
}

function LoginPanel({ message, error, onMessage, onError }: { message: string; error: string; onMessage: (value: string) => void; onError: (value: string) => void }) {
  const [email, setEmail] = useState(""); const [busy, setBusy] = useState(false);
  async function magicLink(event: FormEvent) {
    event.preventDefault(); setBusy(true); onError(""); onMessage("");
    const { error: signInError } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    if (signInError) onError(signInError.message); else onMessage("메일함의 로그인 링크를 눌러 주세요."); setBusy(false);
  }
  async function anonymousLogin() {
    setBusy(true); onError(""); const { error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) onError(`데모 로그인을 켜야 해요: ${signInError.message}`); setBusy(false);
  }
  return <main className="shell"><section className="hero-card"><div className="mascot">🐥</div><p className="eyebrow">HERMY · 끝까지 따라가는 코치</p><h1>고민을 말하면,<br /><span>오늘 할 일</span>로 바꿔줄게요.</h1><p className="lead">작게 시작하고, 매일 인증하고, 결국 클리어하는 AI 코치 헤르미입니다.</p><form onSubmit={magicLink} className="stack"><label>이메일 매직링크<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><button className="primary" disabled={busy}>{busy ? "보내는 중…" : "로그인 링크 받기"}</button></form><div className="divider"><span>또는</span></div><button className="secondary" disabled={busy} onClick={anonymousLogin}>🎈 데모로 둘러보기</button>{message && <p className="success">{message}</p>}{error && <p className="error">{error}</p>}</section></main>;
}

function Onboarding({ user, onComplete, error: initialError }: { user: User; onComplete: () => void; error: string }) {
  const [handle, setHandle] = useState("@obi"); const [name, setName] = useState(""); const [emoji, setEmoji] = useState("🐥"); const [error, setError] = useState(initialError); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); const normalized = handle.startsWith("@") ? handle : `@${handle}`;
    const { error: updateError } = await supabase.from("profiles").update({ handle: normalized, display_name: name.trim(), avatar_emoji: emoji }).eq("id", user.id);
    if (updateError) setError(updateError.message); else onComplete(); setBusy(false);
  }
  return <main className="shell"><section className="hero-card onboarding"><div className="mascot">{emoji}</div><p className="eyebrow">처음 만났네요!</p><h1>헤르미에게<br /><span>이름표</span>를 달아주세요.</h1><form onSubmit={submit} className="stack"><label>아이디<input required pattern="@?[a-zA-Z0-9_]{2,30}" value={handle} onChange={(e) => setHandle(e.target.value)} /></label><label>이름<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="오비" /></label><label>나를 표현하는 이모지<input required maxLength={2} value={emoji} onChange={(e) => setEmoji(e.target.value)} /></label><button className="primary" disabled={busy}>{busy ? "저장 중…" : "첫 고민 말하기 →"}</button></form>{error && <p className="error">{error}</p>}</section></main>;
}

function Dashboard({ profile, goals, onRefresh, onSignOut }: { profile: Profile; goals: Goal[]; onRefresh: () => void; onSignOut: () => void }) {
  const greeting = useMemo(() => goals.length ? `${profile.display_name}님, 오늘도 한 걸음이면 충분해요.` : `${profile.display_name}님, 첫 고민을 맡겨 주세요.`, [goals.length, profile.display_name]);
  return <main className="app-shell"><header className="topbar"><div><p className="eyebrow">오늘의 헤르미</p><h1>{greeting}</h1></div><button className="avatar">{profile.avatar_emoji}</button></header><section className="coach-bubble">✨ 완벽하게 하려 하지 말고, <strong>오늘 하나만</strong> 해봐요.</section><section className="section-heading"><h2>내 목표</h2><button className="text-button" onClick={onRefresh}>새로고침</button></section>{goals.length === 0 ? <div className="empty-card"><div className="empty-icon">🌱</div><h2>아직 시작한 목표가 없어요</h2><p>고민을 적으면 헤르미가 현실적인 플랜 3개를 만들어 드릴게요.</p><button className="primary">+ 첫 고민 말하기</button></div> : <div className="goal-list">{goals.map((goal) => <article className="goal-card" key={goal.id}><div className="goal-icon">{goal.emoji}</div><div className="goal-content"><div className="goal-meta"><span>LEVEL {goal.level}</span><span>🔥 {goal.streak}일</span></div><h2>{goal.title}</h2><p>{goal.summary || "오늘의 미션을 준비 중이에요."}</p><div className="progress"><span style={{ width: `${Math.min(100, goal.streak * 10)}%` }} /></div></div></article>)}</div>}<nav className="bottom-nav"><span className="active">⌂<small>홈</small></span><span>♧<small>친구</small></span><span>♢<small>알림함</small></span><span>🏆<small>트로피</small></span><button onClick={onSignOut}>⚙<small>설정</small></button></nav></main>;
}