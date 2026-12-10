import { describe, expect, it } from "vitest";
import { applyPassedProof, calculateNagLevel, markYesterdayMissed } from "../src/lib/rules";

const base = { streak: 2, bestStreak: 2, lastDoneDate: "2026-12-10", missedCount: 0, level: 1, levelupOffered: false };

describe("Hermy streak rules", () => {
  it("increments when the previous day was completed", () => {
    const result = applyPassedProof(base, "2026-12-11");
    expect(result.state.streak).toBe(3);
    expect(result.state.bestStreak).toBe(3);
    expect(result.events.some((event) => event.code === "streak_3")).toBe(true);
  });

  it("does not increment twice on the same day", () => {
    const result = applyPassedProof({ ...base, streak: 3, lastDoneDate: "2026-12-11" }, "2026-12-11");
    expect(result.state.streak).toBe(3);
    expect(result.events).toHaveLength(0);
  });

  it("resets streak and counts a missed yesterday todo task", () => {
    const result = markYesterdayMissed({ ...base, streak: 5 }, { today: "2026-12-12", yesterdayTaskStatus: "todo", processed: false });
    expect(result.streak).toBe(0);
    expect(result.missedCount).toBe(1);
  });

  it("awards a reward and level-up offer at seven days", () => {
    const result = applyPassedProof({ ...base, streak: 6, bestStreak: 6, lastDoneDate: "2026-12-10" }, "2026-12-11");
    expect(result.state.streak).toBe(7);
    expect(result.events.map((event) => event.type)).toEqual(["badge", "reward", "levelup"]);
    expect(result.state.levelupOffered).toBe(true);
  });

  it("scales nag level but caps at three", () => {
    expect(calculateNagLevel(1, 0)).toBe(1);
    expect(calculateNagLevel(1, 3)).toBe(3);
    expect(calculateNagLevel(9, 9)).toBe(3);
  });
});
