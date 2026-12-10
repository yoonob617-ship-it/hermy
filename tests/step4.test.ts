import { describe, expect, it } from "vitest";
import { advanceDemoDay, isCheatDay } from "../src/lib/rules";

describe("Hermy demo and reward rules", () => {
  it("advances one demo day and awards the seven-day milestone", () => {
    const result = advanceDemoDay({ streak: 6, bestStreak: 6, lastDoneDate: "2026-12-17", missedCount: 0, level: 1, levelupOffered: false }, "2026-12-18");
    expect(result.state.streak).toBe(7);
    expect(result.events.map((event) => event.type)).toEqual(["badge", "reward", "levelup"]);
  });

  it("recognizes a scheduled reward day", () => {
    expect(isCheatDay([{ status: "scheduled", use_date: "2026-12-18" }], "2026-12-18")).toBe(true);
    expect(isCheatDay([{ status: "scheduled", use_date: "2026-12-19" }], "2026-12-18")).toBe(false);
  });
});
