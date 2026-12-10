export type GoalRuleState = {
  streak: number;
  bestStreak: number;
  lastDoneDate: string | null;
  missedCount: number;
  level: number;
  levelupOffered: boolean;
};

export type RuleEvent = { type: "badge" | "reward" | "levelup"; code?: string; title: string; emoji: string };

function dateOffset(date: string, offset: number) {
  const value = new Date(`${date}T12:00:00+09:00`);
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

export function applyPassedProof(state: GoalRuleState, today: string): { state: GoalRuleState; events: RuleEvent[] } {
  const alreadyDoneToday = state.lastDoneDate === today;
  const nextStreak = alreadyDoneToday ? state.streak : state.lastDoneDate === dateOffset(today, -1) ? state.streak + 1 : 1;
  const next = { ...state, streak: nextStreak, bestStreak: Math.max(state.bestStreak, nextStreak), lastDoneDate: today };
  const events: RuleEvent[] = [];
  if (!alreadyDoneToday && nextStreak === 1) events.push({ type: "badge", code: "first_proof", title: "첫 인증", emoji: "🌱" });
  for (const milestone of [3, 7, 14, 30]) if (!alreadyDoneToday && nextStreak === milestone) events.push({ type: "badge", code: `streak_${milestone}`, title: `${milestone}일 연속`, emoji: "🔥" });
  if (!alreadyDoneToday && nextStreak > 0 && nextStreak % 7 === 0) {
    events.push({ type: "reward", title: "7일 연속 보상", emoji: "🎁" });
    if (!state.levelupOffered) { events.push({ type: "levelup", title: "더 큰 목표로 레벨업?", emoji: "🚀" }); next.levelupOffered = true; }
  }
  return { state: next, events };
}

export function markYesterdayMissed(state: GoalRuleState, options: { today: string; yesterdayTaskStatus: "todo" | "done" | "missed"; processed: boolean }): GoalRuleState {
  if (options.processed || options.yesterdayTaskStatus !== "todo" || state.lastDoneDate === options.today) return state;
  return { ...state, streak: 0, missedCount: state.missedCount + 1 };
}

export function calculateNagLevel(consecutiveMissedDays: number, unreadNotifications: number): 1 | 2 | 3 {
  return Math.min(3, Math.max(1, consecutiveMissedDays + Math.ceil(unreadNotifications / 2))) as 1 | 2 | 3;
}

export function shouldNag(input: { missionDone: boolean; hoursSinceLastNotify: number; hoursSinceLastNag: number; nagsToday: number }): boolean {
  return !input.missionDone && input.hoursSinceLastNotify >= 3 && input.hoursSinceLastNag >= 3 && input.nagsToday < 3;
}

export function nextUnclaimedNotifySlot(notifyTimes: string[], now: string, claimedSlots: string[], today: string): string | null {
  const current = now.slice(0, 5);
  const candidates = notifyTimes.filter((time) => time <= current).sort();
  const candidate = candidates.at(-1);
  if (!candidate) return null;
  const slot = `${today} ${candidate}`;
  return claimedSlots.includes(slot) ? null : slot;
}

export function advanceDemoDay(state: GoalRuleState, demoDate: string) {
  return applyPassedProof(state, demoDate);
}

export function isCheatDay(rewards: Array<{ status: string; use_date: string | null }>, today: string) {
  return rewards.some((reward) => reward.status === "scheduled" && reward.use_date === today);
}
