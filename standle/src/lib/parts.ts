export interface PartInfo {
  part: number;
  title: string;
  short: string;
  // eyecatch backdrop colors: deep, bright
  colors: [string, string];
}

export const PARTS: PartInfo[] = [
  { part: 3, title: "Stardust Crusaders", short: "SC", colors: ["#2a0757", "#d0179b"] },
  { part: 4, title: "Diamond is Unbreakable", short: "DU", colors: ["#062f45", "#ff5fa2"] },
  { part: 5, title: "Golden Wind", short: "GW", colors: ["#3d1a00", "#ffc21a"] },
  { part: 6, title: "Stone Ocean", short: "SO", colors: ["#00302b", "#21d9a0"] },
  { part: 7, title: "Steel Ball Run", short: "SBR", colors: ["#3f1200", "#ff7a1a"] },
  { part: 8, title: "JoJolion", short: "JJL", colors: ["#071a4d", "#4fb8ff"] },
  { part: 9, title: "The JOJOLands", short: "TJL", colors: ["#1f0b3d", "#9b6bff"] },
];

export const partInfo = (p: number) => PARTS.find((x) => x.part === p)!;
