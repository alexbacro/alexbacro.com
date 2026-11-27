import { describe, expect, it } from "vitest";
import stands from "../data/stands.json";
import { gradeDistribution } from "./roll.ts";
import { makeRoll } from "./daily.ts";
import { type Bank, refLine, standName } from "./names.ts";
import { mulberry32 } from "./rng.ts";

const DIST = gradeDistribution(stands as never);

describe("stand names", () => {
  it("are deterministic per seed and never reuse a canon Stand's name", () => {
    expect(makeRoll("names:1", DIST)).toEqual(makeRoll("names:1", DIST));
    const canon = new Set(stands.map((s) => s.name.replace(/ ACT\d.*| \(.*\)$/, "").toLowerCase()));
    for (let i = 0; i < 2000; i++) expect(canon.has(makeRoll(`names:${i}`, DIST).name.toLowerCase())).toBe(false);
  });

  it("edit the reference the way Araki does", () => {
    const bank: Bank = { songs: [{ t: "Shine On You Crazy Diamond", a: "Pink Floyd" }], albums: [], bands: [] };
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(standName(mulberry32(i), bank).name);
    expect(seen).toContain("Crazy Diamond"); // overlong titles are trimmed to the hook
    const bands: Bank = { songs: [], albums: [], bands: [{ t: "The Beach Boys" }] };
    const names = new Set<string>();
    for (let i = 0; i < 300; i++) names.add(standName(mulberry32(i), bands).name);
    expect(names).toContain("Beach Boys");
    expect(names).toContain("Beach Boy");
  });

  it("credits the reference", () => {
    expect(refLine({ kind: "song", title: "Killer Queen", artist: "Queen" })).toBe('♪ after "Killer Queen" — Queen');
    expect(refLine({ kind: "band", title: "Aerosmith" })).toBe("♪ after Aerosmith");
  });
});
