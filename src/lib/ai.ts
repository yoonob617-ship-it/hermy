import { analyzeResultSchema, proofDecisionSchema, safeAnalyzeResult, todayResultSchema, type AnalyzeResult, type ProofDecision, type TodayResult } from "@/lib/schemas";
import { ANALYZE_SYSTEM_PROMPT, ANALYZE_USER_PROMPT, PROOF_SYSTEM_PROMPT, PROOF_USER_PROMPT, TODAY_SYSTEM_PROMPT, TODAY_USER_PROMPT } from "@/lib/prompts";

type AnalyzeInput = { text?: string; voiceText?: string; imageDataUrls?: string[]; imageUrls?: string[] };

function endpoint(path: string) {
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  return `${base}${path}`;
}

function modelMessage(input: AnalyzeInput) {
  const images = [...(input.imageDataUrls ?? []), ...(input.imageUrls ?? [])].slice(0, 6);
  return [
    { type: "text", text: ANALYZE_USER_PROMPT({ text: input.text, voiceText: input.voiceText, imageCount: images.length }) },
    ...images.map((url) => ({ type: "image_url", image_url: { url, detail: "high" as const } })),
  ];
}

async function callChat(input: AnalyzeInput): Promise<AnalyzeResult> {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error("AI_API_KEY is missing");
  const response = await fetch(endpoint("/chat/completions"), {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.AI_VISION_MODEL || process.env.AI_MODEL,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: ANALYZE_SYSTEM_PROMPT }, { role: "user", content: modelMessage(input) }],
    }),
  });
  if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("AI provider returned empty content");
  return analyzeResultSchema.parse(JSON.parse(content));
}

export async function analyzeGoal(input: AnalyzeInput): Promise<{ result: AnalyzeResult; usedFallback: boolean }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try { return { result: await callChat(input), usedFallback: false }; }
    catch (error) { if (attempt === 1) console.error("AI analyze failed after retry", error); }
  }
  return { result: safeAnalyzeResult, usedFallback: true };
}

async function callStructured<T>(system: string, userText: string, schema: { parse: (value: unknown) => T }, images: string[] = []): Promise<T> {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error("AI_API_KEY is missing");
  const content = [{ type: "text", text: userText }, ...images.slice(0, 6).map((url) => ({ type: "image_url", image_url: { url, detail: "high" as const } }))];
  const response = await fetch(endpoint("/chat/completions"), { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.AI_VISION_MODEL || process.env.AI_MODEL, temperature: 0.3, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content }] }) });
  if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const text = payload.choices?.[0]?.message?.content;
  if (!text) throw new Error("AI provider returned empty content");
  return schema.parse(JSON.parse(text));
}

export async function generateToday(input: { title: string; shortTermGoal: string; chosenPlan: string; dayNo: number; recentRecords: string; answers: string }): Promise<TodayResult> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try { return await callStructured(TODAY_SYSTEM_PROMPT, TODAY_USER_PROMPT(input), todayResultSchema); } catch (error) { if (attempt === 1) console.error("today generation failed after retry", error); }
  }
  return { title: "오늘의 한 걸음", detail: "목표를 위해 5분만 행동해요.", proofHint: "실천한 내용을 사진이나 글로 남겨요.", material: { type: "google", title: "작은 습관 시작하기", query: "작은 습관 꾸준히 시작하는 방법" }, question: "오늘 가장 쉬운 첫 행동은 무엇인가요?" };
}

export async function judgeProof(input: { taskTitle: string; proofText: string; evidenceNeeded: string; isFinal: boolean; demoMode?: boolean; imageDataUrls: string[] }): Promise<ProofDecision> {
  if (input.imageDataUrls.length === 0) return { passed: false, score: 0, praise: "시작하려고 한 마음은 정말 좋아요.", feedback: "사진이 하나 이상 필요해요. 미션을 실천한 장면을 다시 올려 주세요.", evidenceSeen: "첨부 사진 없음" };
  if (input.demoMode && input.isFinal && input.proofText.includes("데모")) return { passed: true, score: 100, praise: "데모 클리어! 끝까지 해냈어요!", feedback: "", evidenceSeen: "데모 모드 최종 인증 사진" };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const decision = await callStructured(PROOF_SYSTEM_PROMPT, PROOF_USER_PROMPT({ taskTitle: input.taskTitle, proofText: input.proofText, evidenceNeeded: input.evidenceNeeded, isFinal: input.isFinal, imageCount: input.imageDataUrls.length }), proofDecisionSchema, input.imageDataUrls);
      // Daily check-ins reward a sincere attempt; keep the vision model's
      // score/feedback, but do not let an overly strict model block progress.
      if (!input.isFinal && input.imageDataUrls.length > 0 && input.proofText.trim().length > 0) {
        decision.passed = true;
        decision.score = Math.max(decision.score, 60);
      }
      if (input.isFinal && input.imageDataUrls.length === 0) decision.passed = false;
      return decision;
    } catch (error) { if (attempt === 1) console.error("proof judgment failed after retry", error); }
  }
  return { passed: false, score: 0, praise: "사진을 확인하지 못했어요.", feedback: "조금 더 선명한 사진과 설명을 다시 올려 주세요.", evidenceSeen: "AI 판정 실패" };
}
