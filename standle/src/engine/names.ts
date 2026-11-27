// Stand names the way Araki makes them (see docs/NAMES.md): from Part 4 on,
// 90% are songs, bands or albums, and a little over half are lifted unchanged.
// The rest get trimmed to the hook ("Crazy Diamond"), restyled ("C-MOON",
// "Kraft Work"), punned ("Jail House Lock"), de-pluralised ("Beach Boy") or
// given a suffix. (Examples are Parts 3-6 only, to stay spoiler-free.)
import { pickWeighted, type Rng } from "./rng.ts";

export interface BankEntry {
  t: string; // title (or band name)
  a?: string; // artist
  s?: string; // compound split variant: "Superfly" -> "Super Fly"
  p?: string; // pun variant: "Jailhouse Rock" -> "Jailhouse Lock"
}
export interface Bank {
  songs: BankEntry[];
  albums: BankEntry[];
  bands: BankEntry[];
}
export type RefKind = "song" | "album" | "band" | "tarot";
export interface NameRef {
  kind: RefKind;
  title: string;
  artist?: string;
}
export interface StandNameResult {
  name: string;
  ref: NameRef;
}

// measured on 132 music-named canon Stands
const KINDS: [RefKind, number][] = [["song", 47], ["band", 32], ["album", 21]];
const EDITS: [Edit, number][] = [["exact", 56], ["styled", 17], ["trim", 12], ["pun", 8], ["number", 6], ["add", 6]];
// Part 3's tarot names get an occasional homage
const TAROT_CHANCE = 0.04;
// keep name lengths close to Araki's (1 word: 14%, 2: 57%, 3: 20%, 4+: 9%)
const KEEP_BY_WORDS = [0, 0.5, 1, 0.6, 0.4, 0.25];

type Edit = "exact" | "styled" | "trim" | "pun" | "number" | "add";
const STOP = new Set(["a", "an", "the", "of", "on", "in", "to", "and", "or", "for", "with", "at", "by", "from", "you", "me", "my", "i", "it", "is", "your", "we", "be"]);
const SUFFIXES: [string, number][] = [["King", 3], ["No.1", 2], ["No.2", 1], ["1 2 3", 1], ["Requiem", 1], ["Eight", 1]];
const TAROT = ["Fool", "Magician", "High Priestess", "Empress", "Emperor", "Hierophant", "Lovers", "Chariot", "Strength", "Hermit",
  "Wheel", "Justice", "Hanged Man", "Death", "Temperance", "Devil", "Tower", "Star", "Moon", "Sun", "Judgement", "World"];
const NO_THE = new Set(["Strength", "Justice", "Death", "Temperance", "Judgement"]);
const HUES = ["Green", "Purple", "Red", "Gray", "Silver", "Platinum", "Yellow", "Ebony", "Dark Blue", "Gold", "Crimson", "Violet", "Scarlet", "Cobalt"];

const pick = <T,>(rng: Rng, xs: T[]) => xs[Math.floor(rng() * xs.length)];
const words = (s: string) => s.split(" ");
const isStop = (w: string) => STOP.has(w.toLowerCase().replace(/[^a-z']/g, ""));

// "Shine On You Crazy Diamond" -> "Crazy Diamond", "The Moody Blues" -> "Moody Blues"
function trim(t: string): string | null {
  const ws = words(t);
  if (ws.length >= 2 && /^the$/i.test(ws[0])) return ws.slice(1).join(" ");
  if (ws.length < 3) return null;
  for (const n of [3, 2]) {
    const tail = ws.slice(-n);
    if (n < ws.length && !isStop(tail[0]) && !isStop(tail[n - 1])) return tail.join(" ");
  }
  return null;
}

// "Spice Girls" -> "Spice Girl", "The Beach Boys" -> "Beach Boy"
function singular(t: string): string | null {
  const ws = words(t.replace(/^The (?=\S+ )/, ""));
  const last = ws[ws.length - 1];
  if (!/^[A-Za-z]{3,}s$/.test(last) || /(ss|us|is)$/i.test(last)) return null;
  return [...ws.slice(0, -1), last.slice(0, -1)].join(" ");
}

function styled(rng: Rng, e: BankEntry, t: string, kind: RefKind): string | null {
  const ws = words(t);
  const options: (string | null)[] = [
    e.s && e.s !== e.t ? e.s : null, // Super Fly
    ws.length >= 2 && ws.length <= 3 && ws[ws.length - 1].length <= 4 ? [...ws.slice(0, -1), ws[ws.length - 1].toUpperCase()].join(" ") : null, // e.g. "Rock LOBSTER"
    ws.length === 2 && ws[0].length === 1 ? `${ws[0]}-${ws[1]}`.toUpperCase() : ws.length === 1 && t.length <= 8 ? t.toUpperCase() : null, // C-MOON, HIM
    kind !== "song" || /[!?.]$/.test(t) ? null : `${t}!`, // Hey Ya!
    / and /i.test(t) ? t.replace(/ and /i, " & ") : / & /.test(t) ? t.replace(" & ", " and ") : null, // "Salt and Pepper" <-> "Salt & Pepper"
    /,/.test(t) ? t.replace(/,/g, "") : null, // "Help, Help" -> "Help Help"
  ];
  const ok = options.filter((o): o is string => Boolean(o));
  return ok.length ? pick(rng, ok) : null;
}

function apply(rng: Rng, how: Edit, e: BankEntry, kind: RefKind): string | null {
  const t = e.t;
  if (how === "styled") return styled(rng, e, t, kind);
  if (how === "trim") return trim(t);
  if (how === "pun") return e.p ?? null;
  if (how === "number") return kind === "song" ? null : singular(t);
  if (how === "add") return words(t).length > 2 || /[^A-Za-z' ]/.test(t) ? null : `${t} ${pickWeighted(rng, SUFFIXES.map((x) => x[0]), SUFFIXES.map((x) => x[1]))}`;
  return t;
}

function edit(rng: Rng, e: BankEntry, kind: RefKind): string {
  // overlong titles always get cut down to the hook
  if (words(e.t).length > 5) return trim(e.t) ?? e.t;
  // keep or edit at Araki's rate; if the chosen edit doesn't fit this title, try the others
  let left = EDITS.filter(([how]) => how !== "exact");
  if (rng() < EDITS[0][1] / 100) return e.t;
  while (left.length) {
    const how = pickWeighted(rng, left.map((x) => x[0]), left.map((x) => x[1]));
    const out = apply(rng, how, e, kind);
    if (out && out !== e.t) return out;
    // suffixes are deliberate, never a fallback
    left = left.filter(([h]) => h !== how && h !== "add");
  }
  return e.t;
}

export function standName(rng: Rng, bank: Bank, taken: Set<string> = new Set()): StandNameResult {
  if (rng() < TAROT_CHANCE) {
    for (let tries = 0; tries < 10; tries++) {
      const card = pick(rng, TAROT);
      const hue = pick(rng, HUES);
      const name = rng() < 0.5 ? `${card} ${hue}` : `${hue} ${card}`;
      if (!taken.has(name.toLowerCase())) return { name, ref: { kind: "tarot", title: NO_THE.has(card) ? card : `The ${card}` } };
    }
  }
  for (let tries = 0; tries < 40; tries++) {
    const kind = pickWeighted(rng, KINDS.map((k) => k[0]), KINDS.map((k) => k[1]));
    const list = kind === "song" ? bank.songs : kind === "album" ? bank.albums : bank.bands;
    if (!list.length) continue;
    const e = pick(rng, list);
    if (rng() > (KEEP_BY_WORDS[words(e.t).length] ?? 0.3)) continue;
    const name = edit(rng, e, kind);
    if (taken.has(name.toLowerCase()) || taken.has(e.t.toLowerCase())) continue;
    return { name, ref: e.a ? { kind, title: e.t, artist: e.a } : { kind, title: e.t } };
  }
  return { name: "Unnamed Stand", ref: { kind: "song", title: "" } };
}

// The credit line under a generated name: ♪ "Title" — Artist
export function refLine(ref: NameRef): string {
  if (ref.kind === "tarot") return `🂠 after the tarot card ${ref.title}, Part 3 style`;
  if (ref.kind === "band") return `♪ after ${ref.title}`;
  if (ref.kind === "album") return `♪ after the album "${ref.title}"${ref.artist ? ` — ${ref.artist}` : ""}`;
  return `♪ after "${ref.title}"${ref.artist ? ` — ${ref.artist}` : ""}`;
}
