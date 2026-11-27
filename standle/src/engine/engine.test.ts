import { describe, expect, it } from "vitest";
import stands from "../data/stands.json";
import { dailySeed, dayNumber, makeRoll } from "./daily.ts";
import type { Stats } from "./grades.ts";
import { compare, rankMatches, type CanonStand } from "./match.ts";
import { gradeDistribution } from "./roll.ts";
import { percentile, scoreStats } from "./score.ts";

const POOL = stands as CanonStand[];
const DIST = gradeDistribution(POOL);
const byName = (n: string) => POOL.find((s) => s.name === n)!;

describe("daily roll", () => {
  it("is deterministic per player and date, and differs across dates and players", () => {
    const a = makeRoll(dailySeed("2026-10-20", "jotaro"), DIST);
    expect(makeRoll(dailySeed("2026-10-20", "jotaro"), DIST)).toEqual(a);
    expect(makeRoll(dailySeed("2026-10-21", "jotaro"), DIST).stats).not.toEqual(a.stats);
    expect(makeRoll(dailySeed("2026-10-20", "joseph"), DIST).stats).not.toEqual(a.stats);
  });

  it("numbers days from launch", () => {
    expect(dayNumber("2026-10-20")).toBe(1);
    expect(dayNumber("2026-11-20")).toBe(32);
  });

  it("produces per-axis probability distributions", () => {
    for (const axis of DIST) expect(axis.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
});

describe("matching", () => {
  it("finds an exact canon Stand at zero steps", () => {
    const sp = byName("Crazy Diamond");
    const [best] = rankMatches(sp.stats as Stats, POOL);
    expect(best.steps).toBe(0);
    expect(best.stand.name).toBe("Crazy Diamond");
  });

  it("counts grade steps and charges unknown stats", () => {
    const kc = byName("King Crimson"); // A A E E ? ?
    const m = compare(["A", "A", "E", "E", "C", "C"], kc);
    expect(m.steps).toBe(3);
    expect(m.edits.map((e) => e.axis)).toEqual([4, 5]);
  });

  it("respects the spoiler pool", () => {
    const part3 = POOL.filter((s) => s.part === 3);
    const [best] = rankMatches(byName("Kiss").stats as Stats, part3);
    expect(best.stand.part).toBe(3);
  });
});

describe("scoring", () => {
  it("rewards straight A's", () => {
    const r = scoreStats(["A", "A", "A", "A", "A", "A"]);
    expect(r.criteria.map((c) => c.id)).toContain("perfect");
    expect(percentile(r.total, DIST)).toBeGreaterThan(0.999);
  });

  it("recognises archetypes", () => {
    const ids = (s: Stats) => scoreStats(s).criteria.map((c) => c.id);
    expect(ids(["B", "A", "D", "B", "C", "C"])).toContain("close");
    expect(ids(["E", "E", "A", "A", "E", "E"])).toContain("auto");
    expect(ids(["C", "D", "C", "D", "C", "D"])).toContain("kira");
    expect(ids(["D", "E", "C", "A", "D", "E"])).toContain("word");
  });

  it("gives every non-flat Stand a type, plus combat reads", () => {
    const r = scoreStats(["C", "A", "E", "B", "C", "A"]);
    expect(r.criteria[0]).toMatchObject({ kind: "type", title: "Duelist", points: 60 });
    expect(r.criteria.map((c) => c.id)).toContain("guard");
    expect(scoreStats(["C", "C", "C", "C", "C", "C"]).criteria.some((c) => c.kind === "type")).toBe(false);
  });
});
