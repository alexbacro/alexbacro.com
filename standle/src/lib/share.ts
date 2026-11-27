import { gradeLabel, type Stats } from "../engine/grades.ts";
import { rankFor } from "../engine/score.ts";
import { standingText } from "./rankText.ts";

const SHORT = ["破壊", "速度", "射程", "持続", "精密", "成長"];

// "Part 3", "Parts 3–7", "Parts 3, 5, 7"
export function partRange(parts: number[]): string {
  const contiguous = parts.every((p, i) => i === 0 || p === parts[i - 1] + 1);
  return parts.length === 1 ? `Part ${parts[0]}`
    : contiguous ? `Parts ${parts[0]}–${parts[parts.length - 1]}` : `Parts ${parts.join(", ")}`;
}

// Spoiler-safe: shows the roll and score, never the canon Stand's name.
export function shareText(o: { day: number; name: string; stats: Stats; score: number; pct: number; steps: number; parts: number[]; animeOnly?: boolean }) {
  const range = partRange(o.parts);
  const pool = o.animeOnly ? `${range}, anime only` : range;
  return [
    `STANDLE #${o.day} 『${o.name}』`,
    o.stats.map((g, i) => `${SHORT[i]}${gradeLabel(g)}`).join(" "),
    `ゴゴゴ ${o.score} pts · ${rankFor(o.pct).title} (${standingText(o.pct).toLowerCase()})`,
    o.steps === 0 ? `🎯 STAND PERFECT: exact canon match (${pool})` : `🏹 ${o.steps} step${o.steps === 1 ? "" : "s"} from a canon Stand (${pool})`,
    location.origin + location.pathname,
  ].join("\n");
}
