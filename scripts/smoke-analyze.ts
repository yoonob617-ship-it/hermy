import { readFileSync } from "node:fs";
import { analyzeGoal } from "@/lib/ai";

const image = `data:image/jpeg;base64,${readFileSync("scripts/assets/kakao-capture-sample.jpg").toString("base64")}`;
const cases = [
  { name: "text-only", input: { text: "요즘 야식이 많고 건강을 위해 3kg 감량을 하고 싶어요." } },
  { name: "image-only", input: { imageDataUrls: [image] } },
  { name: "voice-text", input: { voiceText: "회사에서 발표할 때 너무 긴장해요. 2주 안에 자신 있게 발표하고 싶어요." } },
];
async function main() {
  for (const item of cases) {
    const started = Date.now();
    const { result, usedFallback } = await analyzeGoal(item.input);
    console.log(JSON.stringify({ case: item.name, ms: Date.now() - started, usedFallback, title: result.title, plans: result.plans.map((plan) => ({ name: plan.name, durationDays: plan.durationDays, intensity: plan.intensity, steps: plan.steps.length })) }));
    if (usedFallback) process.exitCode = 1;
  }
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
