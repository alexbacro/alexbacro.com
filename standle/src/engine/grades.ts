export type Grade = "A" | "B" | "C" | "D" | "E" | "None" | "∞";
export type CanonGrade = Grade | "?";
export type Stats = [Grade, Grade, Grade, Grade, Grade, Grade];

export interface StatAxis {
  key: string;
  en: string;
  jp: string;
}

// Order matches the official stat wheel, clockwise from the top.
export const AXES: StatAxis[] = [
  { key: "power", en: "Destructive Power", jp: "破壊力" },
  { key: "speed", en: "Speed", jp: "スピード" },
  { key: "range", en: "Range", jp: "射程距離" },
  { key: "durability", en: "Durability", jp: "持続力" },
  { key: "precision", en: "Precision", jp: "精密動作性" },
  { key: "potential", en: "Potential", jp: "成長性" },
];

export const LETTERS: Grade[] = ["A", "B", "C", "D", "E"];
export const BIZARRE: Grade[] = ["None", "∞"];

// Ordinal position on the wheel: None sits below E, ∞ sits beyond A.
export const ORD: Record<Grade, number> = { None: 0, E: 1, D: 2, C: 3, B: 4, A: 5, "∞": 6 };

export function gradeLabel(g: CanonGrade): string {
  return g === "None" ? "—" : g;
}
