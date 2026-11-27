import { BIZARRE, type CanonGrade, type Grade, LETTERS, type Stats } from "./grades.ts";
import { pickWeighted, type Rng } from "./rng.ts";

export const ALL_GRADES: Grade[] = [...LETTERS, ...BIZARRE];

export interface RollConfig {
  // 0 = every letter equally likely, 1 = letters as often as they appear in canon
  canonWeight: number;
  // chance per stat to roll None/∞ instead of a letter
  bizarreChance: number;
}

export const DEFAULT_ROLL: RollConfig = { canonWeight: 1, bizarreChance: 0.02 };

// Per-axis probability of each grade in ALL_GRADES order.
export type Distribution = number[][];

export function gradeDistribution(canon: { stats: CanonGrade[] }[], cfg: RollConfig = DEFAULT_ROLL): Distribution {
  return [0, 1, 2, 3, 4, 5].map((axis) => {
    const count = (g: Grade) => canon.filter((s) => s.stats[axis] === g).length;
    // +1 smoothing keeps every letter possible even if canon never uses it
    const letterCounts = LETTERS.map((g) => count(g) + 1);
    const letterTotal = letterCounts.reduce((a, b) => a + b, 0);
    const letters = letterCounts.map((c) => cfg.canonWeight * (c / letterTotal) + (1 - cfg.canonWeight) / LETTERS.length);
    const bizCounts = BIZARRE.map((g) => count(g) + 1);
    const bizTotal = bizCounts.reduce((a, b) => a + b, 0);
    return [
      ...letters.map((p) => p * (1 - cfg.bizarreChance)),
      ...bizCounts.map((c) => (c / bizTotal) * cfg.bizarreChance),
    ];
  });
}

export function rollStats(rng: Rng, dist: Distribution): Stats {
  return dist.map((probs) => pickWeighted(rng, ALL_GRADES, probs)) as Stats;
}
