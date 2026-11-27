import { localDateKey } from "../engine/daily.ts";
import type { Stats } from "../engine/grades.ts";
import type { NameRef } from "../engine/names.ts";

const KEY = "standle:v1";

export interface DayRecord {
  stats: Stats;
  name: string;
  score: number;
  revealed: boolean;
  // the seed this day was rolled with (absent on records from before per-player rolls)
  seed?: string;
  // what the generated name is a reference to
  ref?: NameRef;
}

export interface Saved {
  // random per-browser id that makes each player's daily roll their own
  player: string;
  parts: number[];
  // spoiler filter: only match against Stands that have been animated
  animeOnly: boolean;
  days: Record<string, DayRecord>;
}

const newPlayerId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function load(): Saved {
  const fresh: Saved = { player: newPlayerId(), parts: [3, 4, 5, 6, 7, 8], animeOnly: false, days: {} };
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh;
  } catch {
    return fresh;
  }
}

export function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private mode / storage full: the game still works, it just won't remember
  }
}

export function streak(days: Record<string, DayRecord>, today: string): number {
  let n = 0;
  const d = new Date(`${today}T12:00:00`);
  while (days[localDateKey(d)]?.revealed) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
