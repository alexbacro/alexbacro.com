import { type CanonGrade, type Grade, ORD, type Stats } from "./grades.ts";
import { hashString } from "./rng.ts";

export interface CanonStand {
  id: string;
  name: string;
  jp: string;
  user: string;
  part: number;
  stats: CanonGrade[];
  img: string;
  cutout: boolean;
  wiki: string;
}

// An unrevealed ("?") canon stat can't be matched exactly, so it costs a bit
// more than one grade step; about the average gap between two random grades.
export const UNKNOWN_COST = 1.5;

export interface Edit {
  axis: number;
  from: Grade;
  to: CanonGrade;
  steps: number;
}

export interface Match {
  stand: CanonStand;
  steps: number; // total grade steps to turn the roll into this Stand
  edits: Edit[]; // only the stats that differ
}

export function compare(roll: Stats, stand: CanonStand): Match {
  const edits: Edit[] = [];
  let steps = 0;
  roll.forEach((g, axis) => {
    const c = stand.stats[axis];
    const d = c === "?" ? UNKNOWN_COST : Math.abs(ORD[g] - ORD[c]);
    if (d > 0) edits.push({ axis, from: g, to: c, steps: d });
    steps += d;
  });
  return { stand, steps, edits };
}

// All canon Stands ranked by closeness. Ties go to the Stand with fewer
// changed stats, then to a per-day hash so ties don't always favor the same Stand.
export function rankMatches(roll: Stats, pool: CanonStand[], tieSeed = ""): Match[] {
  return pool
    .map((s) => ({ m: compare(roll, s), t: hashString(tieSeed + s.id) }))
    .sort((a, b) => a.m.steps - b.m.steps || a.m.edits.length - b.m.edits.length || a.t - b.t)
    .map((x) => x.m);
}
