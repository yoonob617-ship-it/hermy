import { z } from "zod";

const stringish = z.preprocess((value) => Array.isArray(value) ? value.join(" / ") : value, z.string().min(1));

export const planSchema = z.object({
  name: z.string().min(1),
  emoji: z.string().min(1),
  tagline: z.string().min(1),
  durationDays: z.number().int().min(7).max(90),
  intensity: z.enum(["low", "medium", "high"]),
  forWhom: z.string().min(1),
  steps: z.array(z.object({ day: z.number().int().min(1), title: z.string().min(1), detail: z.string().min(1) })).min(3),
});

export const analyzeResultSchema = z.object({
  title: stringish,
  emoji: z.string().min(1),
  category: stringish,
  currentState: stringish,
  shortTermGoal: stringish,
  summary: stringish,
  evidenceNeeded: stringish,
  dailyProofHint: stringish,
  rewardIdea: stringish,
  plans: z.array(planSchema).length(3),
});

export type AnalyzeResult = z.infer<typeof analyzeResultSchema>;

export const todayResultSchema = z.object({
  title: stringish,
  detail: stringish,
  proofHint: stringish,
  material: z.object({ type: z.enum(["youtube", "google", "quote", "question"]), title: stringish, query: stringish }),
  question: stringish,
});
export type TodayResult = z.infer<typeof todayResultSchema>;

export const proofDecisionSchema = z.object({ passed: z.boolean(), score: z.number().int().min(0).max(100), praise: stringish, feedback: stringish, evidenceSeen: stringish });
export type ProofDecision = z.infer<typeof proofDecisionSchema>;

export const safeAnalyzeResult: AnalyzeResult = {
  title: "오늘의 작은 변화 시작하기",
  emoji: "🌱",
  category: "life",
  currentState: "아직 충분한 정보가 모이지 않았어요.",
  shortTermGoal: "7일 동안 하루 한 번 실천을 기록해요.",
  summary: "부담 없이 시작할 수 있는 작은 행동부터 함께 찾아볼게요.",
  evidenceNeeded: "실천한 내용을 글이나 사진으로 남겨요.",
  dailyProofHint: "오늘 한 행동을 한 줄로 기록해요.",
  rewardIdea: "좋아하는 간식이나 쉬는 시간 30분",
  plans: [
    { name: "천천히", emoji: "🐢", tagline: "하루 5분부터", durationDays: 14, intensity: "low", forWhom: "작게 꾸준히 하고 싶은 사람", steps: [{ day: 1, title: "시작하기", detail: "5분만 해봐요." }, { day: 3, title: "기록하기", detail: "한 줄로 남겨요." }, { day: 7, title: "돌아보기", detail: "잘한 점을 확인해요." }] },
    { name: "집중 모드", emoji: "🚀", tagline: "짧고 강하게", durationDays: 14, intensity: "high", forWhom: "빠른 변화를 원하는 사람", steps: [{ day: 1, title: "바로 실행", detail: "첫 행동을 오늘 해요." }, { day: 3, title: "난도 올리기", detail: "한 단계 더 해봐요." }, { day: 7, title: "중간 점검", detail: "다음 목표를 정해요." }] },
    { name: "친구와 함께", emoji: "🤝", tagline: "응원받으며 계속", durationDays: 21, intensity: "medium", forWhom: "혼자보다 함께가 좋은 사람", steps: [{ day: 1, title: "약속하기", detail: "응원할 친구를 정해요." }, { day: 3, title: "인증하기", detail: "친구에게 알려요." }, { day: 7, title: "축하하기", detail: "함께 작은 보상을 해요." }] },
  ],
};
