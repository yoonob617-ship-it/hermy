import { analyzeResultSchema, safeAnalyzeResult, type AnalyzeResult } from "@/lib/schemas";
import { ANALYZE_SYSTEM_PROMPT, ANALYZE_USER_PROMPT } from "@/lib/prompts";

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
