import { type Grade, ORD, type Stats } from "./grades.ts";
import { ALL_GRADES, type Distribution } from "./roll.ts";

export interface Criterion {
  id: string;
  title: string;
  jp: string;
  flavor: string;
  points: number;
  // type = the one-line archetype every Stand gets, read = combat doctrine, bonus = rare quirks
  kind: "type" | "read" | "bonus";
}

const BASE: Record<Grade, number> = { A: 50, B: 35, C: 22, D: 12, E: 5, None: 40, "∞": 120 };

// Words that can be spelled by consecutive stat letters, read power -> potential.
const WORDS = ["DECADE", "BEADED", "ACCEDE", "ADDED", "ABBA", "BEAD", "DEAD", "DEED", "BABE", "ACED", "BADE",
  "ACE", "ADD", "BAD", "BED", "BEE", "CAB", "CAD", "DAB", "DAD", "EBB", "BAA"];

type Rule = (o: number[], g: Stats) => Omit<Criterion, "kind"> | null;

const count = (o: number[], v: number) => o.filter((x) => x === v).length;
const [POW, SPD, RNG, DUR, PRC, POT] = [0, 1, 2, 3, 4, 5];

const AXIS_NAMES = ["Power", "Speed", "Range", "Durability", "Precision", "Potential"];

// Every Stand gets a type, read from its best stat (signature) and its worst (weakness).
// Keyed signature axis -> weakness axis, in wheel order POW SPD RNG DUR PRC POT.
const TYPES: [string, string, string][][] = [
  [ // signature: Power
    ["", "", ""],
    ["Heavy Artillery", "重砲型", "One punch. It better land."],
    ["Close-Range Brawler", "近距離型", "Oh? You're approaching me? It has to."],
    ["Berserker", "狂戦士", "Wins the fight in a page or loses it in two."],
    ["Wrecking Ball", "破壊型", "Punches through the building to hit one guy."],
    ["Finished Product", "完成型", "No power-ups coming. Doesn't need them."],
  ],
  [ // signature: Speed
    ["Featherweight Flurry", "連打型", "A full-page rush that barely leaves a bruise."],
    ["", "", ""],
    ["Duelist", "決闘者", "Blinding rush, short leash."],
    ["Sprinter", "短距離走", "Wins in ten seconds or not at all."],
    ["Wild Rush", "乱打", "Ghost-punches the whole room."],
    ["Peak Reflexes", "反射神経", "Already maxed out. Hope it's enough."],
  ],
  [ // signature: Range
    ["Scout", "偵察型", "Sees everything. Can't punch any of it."],
    ["Long-Haul Drifter", "漂流型", "It'll get there. Eventually."],
    ["", "", ""],
    ["Remote Flicker", "遠隔点滅", "Long reach, five-minute battery."],
    ["Area Denial", "範囲型", "Hits everyone in town, including you."],
    ["Fixed Satellite", "衛星型", "Long range, no upgrades. One-arc villain material."],
  ],
  [ // signature: Durability
    ["Persistent Curse", "呪い型", "Weak, but it'll follow you home."],
    ["Slow Burn", "持久型", "Slow, unkillable, and still coming."],
    ["Bodyguard", "護衛型", "Plants itself in front of its user and tanks it."],
    ["", "", ""],
    ["Blunt Instrument", "鈍器", "Misses a lot. Never stops swinging."],
    ["Old Reliable", "頼れる奴", "Same Stand on day one as in the final arc."],
  ],
  [ // signature: Precision
    ["Surgeon", "外科型", "No punch, but it never misses a nerve."],
    ["Patient Artisan", "職人型", "Slow, but right the first time."],
    ["Watchmaker", "時計職人", "Surgical, as long as you're standing right there."],
    ["One Clean Shot", "一撃必中", "One perfect shot, then it's spent."],
    ["", "", ""],
    ["Master Craftsman", "名人", "Already perfect at the one thing it does."],
  ],
  [ // signature: Potential
    ["Late Bloomer", "大器晩成", "Fodder now. Final boss by the last volume."],
    ["Slow Starter", "スロースターター", "Give it an arc."],
    ["Homebody Prodigy", "引きこもり", "Can't leave its user yet. Give it a few chapters."],
    ["Fragile Promise", "儚い才能", "Huge upside, if it survives the week."],
    ["Raw Talent", "原石", "Wild and sloppy now. Wait for the next form."],
    ["", "", ""],
  ],
];

// Ties go to the first axis in wheel order.
function standType(o: number[]): Omit<Criterion, "kind"> | null {
  const hi = Math.max(...o), lo = Math.min(...o);
  if (hi === lo) return null;
  const sig = o.indexOf(hi), weak = o.indexOf(lo);
  const [title, jp, flavor] = TYPES[sig][weak];
  return {
    id: `type:${sig}${weak}`, title, jp,
    flavor: `${flavor} (${AXIS_NAMES[sig]} high, ${AXIS_NAMES[weak]} low)`,
    // more lopsided Stands earn more for leaning into it
    points: 15 * (hi - lo),
  };
}

// Combat doctrine: broad reads on how stat pairs play together. These fire often.
const lo1 = (x: number, max: number) => x >= 1 && x <= max;
const READS: Rule[] = [
  (o) => (o[POW] >= 4 && o[SPD] >= 4 && o[PRC] >= 4
    ? { id: "trinity", title: "Fighter's Trinity", jp: "三拍子", flavor: "Power, Speed, and Precision all B or better. The core of every great rush.", points: 140 } : null),
  (o) => (o[RNG] >= 4 && o[POW] >= 4
    ? { id: "distance", title: "Breaks the Distance Rule", jp: "射程の法則", flavor: "Stands weaken as they range out. Yours didn't read that memo.", points: 120 } : null),
  (o) => (lo1(o[RNG], 2) && lo1(o[POW], 2)
    ? { id: "ability", title: "It's All in the Ability", jp: "能力型", flavor: "Short range and no punch. It must do something horrifying.", points: 90 } : null),
  (o) => (lo1(o[SPD], 2) && o[PRC] >= 4
    ? { id: "steady", title: "Slow Hands, Sure Hands", jp: "丁寧", flavor: "Speed D or worse, Precision B or better. Takes its time and never misses.", points: 80 } : null),
  (o) => (o[SPD] >= 4 && o[PRC] >= 4 && o[POW] <= 3
    ? { id: "rohan", title: "Rohan Makes Deadline", jp: "締め切り", flavor: "Fast and precise without much muscle. Twenty pages a day, even while time itself speeds up.", points: 100 } : null),
  (o) => (o[SPD] >= 4 && lo1(o[PRC], 2)
    ? { id: "polnareff", title: "Charges In Without a Plan", jp: "猪突猛進", flavor: "Fast but imprecise. Polnareff has entered the building, alone.", points: 60 } : null),
  (o) => (lo1(o[RNG], 2) && o[DUR] >= 4
    ? { id: "guard", title: "Never Leaves Your Side", jp: "守護霊", flavor: "Short range, high durability. A guardian spirit in the oldest sense.", points: 70 } : null),
  (o) => (o[POT] === 5 && o[POW] >= 4
    ? { id: "arrow", title: "Keep It Away From the Arrow", jp: "鎮魂歌候補", flavor: "Already strong, and Potential A. One more stab and it's Requiem.", points: 110 } : null),
  (o) => (o[POW] <= 2 && o[SPD] <= 2 && o[RNG] <= 2 && o[POT] >= 4
    ? { id: "koichi", title: "Koichi Energy", jp: "康一くん", flavor: "Weak in every way that matters, Potential B or better. Respect is earned in ACTs.", points: 100 } : null),
  (o) => {
    const letters = o.filter((x) => x >= 1 && x <= 5);
    if (letters.length < 6) return null;
    const spread = Math.max(...letters) - Math.min(...letters);
    return spread === 1
      ? { id: "rounded", title: "Well-Rounded", jp: "万能型", flavor: "Every stat within one grade. Never broken, never bad.", points: 100 } : null;
  },
  (o) => {
    const sorted = [...o].sort((a, b) => b - a);
    return sorted[0] - sorted[1] >= 2
      ? { id: "specialist", title: "One-Trick Specialist", jp: "一芸", flavor: "One stat towers over the rest. One thing, done terrifyingly well.", points: 80 } : null;
  },
  (o) => ([1, 2, 3, 4, 5].every((v) => o.includes(v))
    ? { id: "alphabet", title: "The Full Alphabet", jp: "ABCDE", flavor: "A, B, C, D, and E all on one wheel. Araki couldn't decide.", points: 150 } : null),
];

const RULES: Rule[] = [
  (o) => (o.every((x) => x === 5)
    ? { id: "perfect", title: "Report Card: Jotaro Kujo", jp: "完璧", flavor: "Straight A's. Yare yare daze.", points: 2500 } : null),
  (o) => (o.every((x) => x === 1)
    ? { id: "all-e", title: "The Arrow Missed", jp: "外れ", flavor: "All E's. You were pierced and simply... continued.", points: 1200 } : null),
  (o) => (count(o, 5) >= 4 && !o.every((x) => x === 5)
    ? { id: "protag", title: "Protagonist Plot Armor", jp: "主人公補正", flavor: "Four or more A's. The final arc wants you.", points: 300 } : null),
  (o) => (o[POW] === 5 && o[SPD] >= 5
    ? { id: "ora", title: "ORA ORA ORA!", jp: "オラオラ", flavor: "A in Power and Speed. Expect a lot of yelling.", points: 180 } : null),
  (o) => (o[POW] >= 4 && o[SPD] >= 4 && o[RNG] <= 2 && o[RNG] >= 1
    ? { id: "close", title: "Close-Range Power Type", jp: "近距離パワー型", flavor: "Strong, fast, and needs to be right next to you.", points: 140 } : null),
  (o) => (o[RNG] === 5 && o[DUR] === 5 && o[PRC] <= 2
    ? { id: "auto", title: "Automatic Type", jp: "自動操縦型", flavor: "Not smart, but it will never, ever stop.", points: 170 } : null),
  (o) => (o[RNG] === 5 && o[POW] <= 3 && !(o[DUR] === 5 && o[PRC] <= 2)
    ? { id: "long", title: "Long-Distance Type", jp: "遠隔操作型", flavor: "Range A, punches like a pillow.", points: 110 } : null),
  (o) => (o[POW] === 5 && o[DUR] <= 2
    ? { id: "glass", title: "Glass Cannon", jp: "ガラスの大砲", flavor: "Hits like a truck. Folds like a lawn chair.", points: 100 } : null),
  (o) => (o[DUR] === 5 && o[SPD] <= 2 && o[SPD] >= 1
    ? { id: "tank", title: "Bites the Dust (Eventually)", jp: "しぶとい", flavor: "Slow, unkillable, deeply annoying.", points: 90 } : null),
  (o) => (o[SPD] >= 5 && o[POW] <= 2
    ? { id: "nigerundayo", title: "Your Next Line Is: “NIGERUNDAYO!”", jp: "逃げるんだよォ", flavor: "Speed A, Power D or worse. The Joestar secret technique.", points: 120 } : null),
  (o) => (o[PRC] === 5
    ? { id: "rero", title: "Rero Rero Rero Rero", jp: "精密", flavor: "Precision A. Can count every cherry in the bowl.", points: 150 } : null),
  (o) => (o[RNG] === 5 && o[PRC] >= 4
    ? { id: "sniper", title: "Hol Horse Is Jealous", jp: "狙撃手", flavor: "Range A with real precision. Number two? Never.", points: 130 } : null),
  (o) => (o[POT] >= 5 && o[POW] <= 2
    ? { id: "act4", title: "See You in ACT 4", jp: "成長中", flavor: "Weak now, Potential A. Give it a story arc.", points: 160 } : null),
  (o) => (o[POT] === 1 && count(o, 5) >= 2
    ? { id: "peaked", title: "Peaked in Morioh High", jp: "伸びしろなし", flavor: "Two A's, Potential E. This is as good as it gets.", points: 110 } : null),
  (o) => (o.every((x) => x === 2 || x === 3) && !o.every((x) => x === o[0])
    ? { id: "kira", title: "A Quiet Life", jp: "静かな生活", flavor: "Only C's and D's. No highs, no lows. Kira approves.", points: 220 } : null),
  (o) => (o.reduce((a, b) => a + b, 0) <= 13 && !o.every((x) => x === 1)
    ? { id: "speedwagon", title: "Speedwagon Withdraws Coolly", jp: "クールに去るぜ", flavor: "Very low total. Supportive role energy.", points: 130 } : null),
  (o) => (o.reduce((a, b) => a + b, 0) >= 26 && count(o, 5) < 4
    ? { id: "menacing", title: "Statistically Menacing", jp: "ゴゴゴゴ", flavor: "Total grade 26+. The air around you vibrates.", points: 190 } : null),
  (o) => {
    const isPal = o[0] === o[5] && o[1] === o[4] && o[2] === o[3] && !o.every((x) => x === o[0]);
    return isPal ? { id: "oingo", title: "Oingo Boingo Brothers", jp: "鏡", flavor: "Your stat line is a palindrome.", points: 250 } : null;
  },
  (o) => {
    const up = o.every((x, i) => i === 0 || x >= o[i - 1]);
    const down = o.every((x, i) => i === 0 || x <= o[i - 1]);
    return (up || down) && new Set(o).size >= 3
      ? { id: "sorted", title: "Stairway to Heaven", jp: "天国への階段", flavor: "Stats in perfect order. Pucci is taking notes.", points: 200 } : null;
  },
  (o) => {
    const freq = Object.values(o.reduce<Record<number, number>>((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {})).sort((a, b) => b - a);
    if (freq[0] === 6) return null;
    if (freq[0] === 5) return { id: "five", title: "Five of a Kind", jp: "賭けるぜ", flavor: "D'Arby checks your sleeves.", points: 280 };
    if (freq[0] === 4) return { id: "four", title: "Four of a Kind", jp: "グッド", flavor: "D'Arby is sweating.", points: 120 };
    if (freq[0] === 3 && freq[1] === 3) return { id: "fullhouse", title: "Full House", jp: "フルハウス", flavor: "Two triples. D'Arby's soul is on the line.", points: 160 };
    if (freq[0] === 2 && freq[1] === 2 && freq[2] === 2) return { id: "threepair", title: "Three Pair", jp: "ペア", flavor: "Not a real poker hand. Still counts.", points: 60 };
    return null;
  },
  (_o, g) => {
    if (g.some((x) => x.length > 1)) return null;
    const line = g.join("");
    const w = WORDS.find((word) => line.includes(word));
    return w ? { id: "word", title: `Your Stats Spell “${w}”`, jp: "暗号", flavor: "Araki is trying to tell you something.", points: w.length >= 4 ? 75 * w.length : 70 } : null;
  },
  (o) => (o.includes(0)
    ? { id: "none", title: "Stat: None", jp: "なし", flavor: "Doesn't apply. Doesn't care. Very Part 5.", points: 160 } : null),
  (o) => (o.includes(6)
    ? { id: "infinite", title: "Unlimited Power", jp: "∞", flavor: "An infinite stat. Speed ∞ is how universes reset.", points: 350 } : null),
];

export interface ScoreResult {
  base: number;
  criteria: Criterion[];
  total: number;
}

export function scoreStats(stats: Stats): ScoreResult {
  const o = stats.map((g) => ORD[g]);
  const base = stats.reduce((a, g) => a + BASE[g], 0);
  const tag = (kind: Criterion["kind"]) => (c: Omit<Criterion, "kind"> | null): Criterion[] => (c ? [{ ...c, kind }] : []);
  const criteria = [
    ...tag("type")(standType(o)),
    ...READS.flatMap((r) => tag("read")(r(o, stats))),
    ...RULES.flatMap((r) => tag("bonus")(r(o, stats))),
  ];
  return { base, criteria, total: base + criteria.reduce((a, c) => a + c.points, 0) };
}

// Exact probability that a fresh roll scores below `total`, enumerating every
// possible stat line under the roll distribution (7^6 ≈ 118k lines).
let cache: { dist: Distribution; table: [number, number][] } | null = null;
export function percentile(total: number, dist: Distribution): number {
  if (!cache || cache.dist !== dist) {
    const acc = new Map<number, number>();
    const idx = [0, 0, 0, 0, 0, 0];
    const n = ALL_GRADES.length;
    for (let k = 0; k < n ** 6; k++) {
      let p = 1;
      for (let a = 0; a < 6; a++) p *= dist[a][idx[a]];
      const s = scoreStats(idx.map((i) => ALL_GRADES[i]) as Stats).total;
      acc.set(s, (acc.get(s) ?? 0) + p);
      for (let a = 5; a >= 0; a--) {
        if (++idx[a] < n) break;
        idx[a] = 0;
      }
    }
    cache = { dist, table: [...acc.entries()].sort((x, y) => x[0] - y[0]) };
  }
  let below = 0;
  for (const [s, p] of cache.table) {
    if (s >= total) break;
    below += p;
  }
  return below;
}

export interface Rank {
  title: string;
  jp: string;
}

export function rankFor(pct: number): Rank {
  if (pct >= 0.999) return { title: "Requiem", jp: "鎮魂歌" };
  if (pct >= 0.99) return { title: "Over Heaven", jp: "天国" };
  if (pct >= 0.95) return { title: "Joestar Bloodline", jp: "ジョースター家" };
  if (pct >= 0.85) return { title: "Gang-Star", jp: "ギャング・スター" };
  if (pct >= 0.65) return { title: "Stand Rush Contender", jp: "挑戦者" };
  if (pct >= 0.4) return { title: "Stray Arrow Survivor", jp: "矢の生存者" };
  if (pct >= 0.15) return { title: "Morioh Townsfolk", jp: "杜王町民" };
  return { title: "Hapless Bystander", jp: "通行人" };
}
