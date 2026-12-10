"use client";
/* eslint-disable @next/next/no-img-element */

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { AnalyzeResult } from "@/lib/schemas";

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
  const [creating, setCreating] = useState(false);
  const greeting = useMemo(() => goals.length ? `${profile.display_name}님, 오늘도 한 걸음이면 충분해요.` : `${profile.display_name}님, 첫 고민을 맡겨 주세요.`, [goals.length, profile.display_name]);
  if (creating) return <NewGoal onBack={() => setCreating(false)} onStarted={async () => { await onRefresh(); setCreating(false); }} />;
  return <main className="app-shell"><header className="topbar"><div><p className="eyebrow">오늘의 헤르미</p><h1>{greeting}</h1></div><button className="avatar">{profile.avatar_emoji}</button></header><section className="coach-bubble">✨ 완벽하게 하려 하지 말고, <strong>오늘 하나만</strong> 해봐요.</section><section className="section-heading"><h2>내 목표</h2><button className="text-button" onClick={onRefresh}>새로고침</button></section>{goals.length === 0 ? <div className="empty-card"><div className="empty-icon">🌱</div><h2>아직 시작한 목표가 없어요</h2><p>고민을 적으면 헤르미가 현실적인 플랜 3개를 만들어 드릴게요.</p><button className="primary" onClick={() => setCreating(true)}>+ 첫 고민 말하기</button></div> : <div className="goal-list">{goals.map((goal) => <article className="goal-card" key={goal.id}><div className="goal-icon">{goal.emoji}</div><div className="goal-content"><div className="goal-meta"><span>LEVEL {goal.level}</span><span>🔥 {goal.streak}일</span></div><h2>{goal.title}</h2><p>{goal.summary || "오늘의 미션을 준비 중이에요."}</p><div className="progress"><span style={{ width: `${Math.min(100, goal.streak * 10)}%` }} /></div></div></article>)}</div>}<nav className="bottom-nav"><span className="active">⌂<small>홈</small></span><span>♧<small>친구</small></span><span>♢<small>알림함</small></span><span>🏆<small>트로피</small></span><button onClick={onSignOut}>⚙<small>설정</small></button></nav></main>;
}

function NewGoal({ onBack, onStarted }: { onBack: () => void; onStarted: () => void }) {
  const [text, setText] = useState(""); const [voiceText, setVoiceText] = useState(""); const [images, setImages] = useState<string[]>([]);
  const [stage, setStage] = useState<"input" | "thinking" | "result" | "starting">("input"); const [result, setResult] = useState<{ goalId: string; result: AnalyzeResult; usedFallback: boolean } | null>(null); const [selectedPlan, setSelectedPlan] = useState(0); const [tone, setTone] = useState<"kind" | "harsh" | "cheer">("cheer"); const [visibility, setVisibility] = useState<"private" | "friends" | "public">("private"); const [notifyTimes, setNotifyTimes] = useState(["09:00", "21:00"]); const [error, setError] = useState(""); const [recording, setRecording] = useState(false);
  async function compressImage(file: File) {
    const image = await createImageBitmap(file); const scale = Math.min(1, 1600 / Math.max(image.width, image.height)); const canvas = document.createElement("canvas"); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale); const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("이미지 처리에 실패했어요."); ctx.drawImage(image, 0, 0, canvas.width, canvas.height); return canvas.toDataURL("image/jpeg", .82);
  }
  async function onFiles(event: React.ChangeEvent<HTMLInputElement>) { const files = Array.from(event.target.files ?? []).slice(0, 6); try { setImages(await Promise.all(files.map(compressImage))); } catch { setError("사진을 읽지 못했어요. 다른 사진을 선택해 주세요."); } }
  async function uploadImages(dataUrls: string[]) { const { data: session } = await supabase.auth.getSession(); if (!session.session) return []; const paths: string[] = []; for (const [index, dataUrl] of dataUrls.entries()) { const blob = await (await fetch(dataUrl)).blob(); const path = `${session.session.user.id}/${crypto.randomUUID()}-${index}.jpg`; const { error: uploadError } = await supabase.storage.from("proofs").upload(path, blob, { contentType: "image/jpeg", upsert: false }); if (!uploadError) paths.push(path); } return paths; }
  async function analyze() { if (!text.trim() && !voiceText.trim() && images.length === 0) { setError("텍스트, 음성, 사진 중 하나를 넣어 주세요."); return; } setStage("thinking"); setError(""); const uploadedPaths = await uploadImages(images); await new Promise((resolve) => setTimeout(resolve, 900)); const { data: session } = await supabase.auth.getSession(); const response = await fetch("/api/goals/analyze", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.session?.access_token ?? ""}` }, body: JSON.stringify({ text, voiceText, imageDataUrls: images, imagePaths: uploadedPaths }) }); const payload = await response.json(); if (!response.ok) { setError(payload.error || "분석에 실패했어요."); setStage("input"); return; } setResult(payload as { goalId: string; result: AnalyzeResult; usedFallback: boolean }); setStage("result"); }
  async function start() { if (!result?.goalId) return; setStage("starting"); const { data: session } = await supabase.auth.getSession(); const response = await fetch(`/api/goals/${result.goalId}/start`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.session?.access_token ?? ""}` }, body: JSON.stringify({ planIndex: selectedPlan, tone, notifyTimes, visibility }) }); const payload = await response.json(); if (!response.ok) { setError(payload.error || "목표를 시작하지 못했어요."); setStage("result"); return; } onStarted(); }
  function toggleRecording() { if (recording) return; if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { const Speech = (window as Window & { webkitSpeechRecognition?: new () => { start: () => void; onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void } }).webkitSpeechRecognition; if (Speech) { const recognition = new Speech(); recognition.onresult = (event) => setVoiceText(Array.from(event.results).map((r) => r[0].transcript).join(" ")); recognition.onend = () => setRecording(false); setRecording(true); recognition.start(); } else setError("음성 인식을 지원하지 않아요. 키보드의 마이크 버튼을 사용해 주세요."); return; } void navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => { const recorder = new MediaRecorder(stream); const chunks: Blob[] = []; recorder.ondataavailable = (event) => chunks.push(event.data); recorder.onstop = async () => { stream.getTracks().forEach((track) => track.stop()); try { const form = new FormData(); form.append("file", new Blob(chunks, { type: recorder.mimeType || "audio/webm" }), "hermy-recording.webm"); const response = await fetch("/api/stt", { method: "POST", body: form }); const payload = await response.json(); if (response.ok) setVoiceText(payload.text); else setError("음성 변환에 실패했어요. 키보드 마이크를 사용해 주세요."); } catch { setError("음성 변환에 실패했어요. 키보드 마이크를 사용해 주세요."); } setRecording(false); }; recorder.start(); setRecording(true); setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 30000); }).catch(() => setError("마이크 권한이 없어 키보드 마이크 버튼을 사용해 주세요.")); }
  if (stage === "thinking" || stage === "starting") return <main className="app-shell"><button className="text-button" onClick={onBack}>← 돌아가기</button><div className="thinking"><div className="winged-mascot">🐥</div><h1>{stage === "thinking" ? "고민을 정리하는 중…" : "오늘의 시작을 준비하는 중…"}</h1><p>{stage === "thinking" ? "입력한 이야기에서 핵심을 찾고 있어요." : "선택한 플랜으로 첫 미션을 만들고 있어요."}</p><div className="thinking-dots">● ● ●</div></div></main>;
  if (stage === "result" && result) return <main className="app-shell"><button className="text-button" onClick={onBack}>← 다시 입력</button><p className="eyebrow">헤르미의 정리</p><h1>{result.result.emoji} {result.result.title}</h1><section className="summary-card"><strong>현재 상태</strong><p>{result.result.currentState}</p><strong>단기 목표</strong><p>{result.result.shortTermGoal}</p><strong>공감 요약</strong><p>{result.result.summary}</p><strong>인증 힌트</strong><p>{result.result.dailyProofHint}</p></section><h2>나에게 맞는 플랜을 골라요</h2><div className="plan-scroller">{result.result.plans.map((plan: { name: string; emoji: string; tagline: string; durationDays: number; intensity: string; forWhom: string; steps: Array<{ title: string; detail: string }> }, index: number) => <button className={`plan-card ${selectedPlan === index ? "selected" : ""}`} key={plan.name} onClick={() => setSelectedPlan(index)}><div className="plan-head"><span>{plan.emoji}</span><strong>{plan.name}</strong></div><p>{plan.tagline}</p><small>{plan.durationDays}일 · 강도 {plan.intensity}</small><small>추천: {plan.forWhom}</small><ol>{plan.steps.slice(0, 3).map((step) => <li key={step.title}>{step.title}</li>)}</ol></button>)}</div><section className="settings-card"><h2>시작 설정</h2><label>알림 시간<input value={notifyTimes.join(", ")} onChange={(e) => setNotifyTimes(e.target.value.split(",").map((v) => v.trim()).filter(Boolean))} /></label><div className="tone-row"><button className={tone === "kind" ? "selected" : ""} onClick={() => setTone("kind")}>다정한<br /><small>“한 걸음이면 충분해요.”</small></button><button className={tone === "harsh" ? "selected" : ""} onClick={() => setTone("harsh")}>강력한<br /><small>“변명 말고 지금 해요.”</small></button><button className={tone === "cheer" ? "selected" : ""} onClick={() => setTone("cheer")}>응원<br /><small>“딱 1분만 해볼까요?”</small></button></div><label>공개 범위<select value={visibility} onChange={(e) => setVisibility(e.target.value as typeof visibility)}><option value="private">비공개</option><option value="friends">친구 공개</option><option value="public">전체 공개</option></select></label></section>{error && <p className="error">{error}</p>}<button className="primary full" onClick={start}>이 플랜으로 시작하기 →</button></main>;
  return <main className="app-shell"><button className="text-button" onClick={onBack}>← 홈으로</button><div className="new-goal-head"><p className="eyebrow">새 고민</p><h1>무슨 일이<br /><span>마음에 걸려요?</span></h1><p>글, 사진, 음성 중 편한 방법으로 알려 주세요.</p></div><textarea className="story-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="예: 요즘 야식이 많고, 건강을 위해 3kg 감량하고 싶어요." /><div className="input-actions"><label className="upload-button">📷 사진 추가<input type="file" accept="image/*" multiple onChange={onFiles} /></label><button className={recording ? "record-button recording" : "record-button"} onClick={toggleRecording}>{recording ? "⏹ 녹음 중…" : "🎤 음성 녹음"}</button></div>{images.length > 0 && <div className="image-strip">{images.map((image) => <img key={image} src={image} alt="첨부 미리보기" />)}</div>}{voiceText && <div className="voice-note">🎙️ {voiceText}</div>}{error && <p className="error">{error}</p>}<button className="primary full" onClick={analyze}>헤르미에게 맡기기 ✨</button></main>;
}