import type { Stats } from "./grades.ts";
import { rollStats, type Distribution } from "./roll.ts";
import { rngFor } from "./rng.ts";
import { type Bank, type NameRef, standName } from "./names.ts";
import songbank from "../data/songbank.json" with { type: "json" };
import stands from "../data/stands.json" with { type: "json" };

const BANK = songbank as Bank & { mine?: Bank };

export const LAUNCH = "2026-10-20";

export function localDateKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dayNumber(dateKey: string): number {
  const ms = Date.parse(`${dateKey}T00:00:00Z`) - Date.parse(`${LAUNCH}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

// Generated names never reuse a canon Stand's name.
const TAKEN = new Set((stands as { name: string }[]).map((s) => s.name.replace(/ ACT\d.*| \(.*\)$/, "").toLowerCase()));
// with a personal song bank (see scripts/build_songbank.py), most names come from it
const MINE_SHARE = 0.75;

export interface Roll {
  seed: string;
  stats: Stats;
  name: string;
  ref: NameRef;
}

export function makeRoll(seed: string, dist: Distribution): Roll {
  const rng = rngFor(seed);
  const stats = rollStats(rng, dist);
  const bank: Bank = BANK.mine && rng() < MINE_SHARE ? BANK.mine : BANK;
  const { name, ref } = standName(rng, bank, TAKEN);
  return { seed, stats, name, ref };
}

// One roll per player per day: the same browser always gets the same roll for
// a date, but different players get different Stands.
export function dailySeed(dateKey: string, playerId: string): string {
  return `standle:${playerId}:${dateKey}`;
}
