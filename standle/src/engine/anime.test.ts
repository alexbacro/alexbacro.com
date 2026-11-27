import { describe, expect, it } from "vitest";
import { isAnimated, isUserRevealed, parseAnimeDebut, userPageField } from "./anime.ts";

const ON = new Date("2026-10-20T12:00:00Z"); // SBR episode 5 has aired, 6 hasn't

describe("anime debuts", () => {
  it("parses episodes and notes", () => {
    expect(parseAnimeDebut("[[DU Episode 4]] {{S|Egg}}<br>[[DU Episode 6]] {{S|ACT1}}<ref>x</ref>")).toEqual([
      { series: "DU", ep: 4, note: "Egg" },
      { series: "DU", ep: 6, note: "ACT1" },
    ]);
    expect(parseAnimeDebut("[[SBR Episode 3]] {{Full}}")).toEqual([{ series: "SBR", ep: 3, note: "Full" }]);
  });

  it("needs the matching ACT when the wiki tags them", () => {
    const echoes = parseAnimeDebut("[[DU Episode 4]] {{S|Egg}}<br>[[DU Episode 6]] {{S|ACT1}}<br>[[DU Episode 9]] {{S|ACT2}}");
    expect(isAnimated("Echoes ACT2", echoes, ON)).toBe(true);
    expect(isAnimated("Echoes ACT3", echoes, ON)).toBe(false);
  });

  it("ignores partial appearances in a series that is still airing", () => {
    expect(isAnimated("Tusk ACT1", parseAnimeDebut("[[SBR Episode 4]] {{S|Ability only}}"), ON)).toBe(false);
    expect(isAnimated("Hey Ya!", parseAnimeDebut("[[SBR Episode 1]] {{S|Voice only}}"), ON)).toBe(false);
    const tomb = parseAnimeDebut("[[SBR Episode 3]] {{S|2 & Ability of 1}}<br />[[SBR Episode 4]] {{S|1 & 3}}");
    expect(isAnimated("Tomb of the Boom 1 2 3", tomb, ON)).toBe(true);
  });

  it("never trusts an episode that hasn't aired yet", () => {
    const early = parseAnimeDebut("[[SBR Episode 6]]");
    expect(isAnimated("Mandom", early, ON)).toBe(false);
    expect(isAnimated("Mandom", early, new Date("2026-10-23T09:00:00Z"))).toBe(true);
  });

  describe("user reveals", () => {
    const AFTER_9 = new Date("2026-11-16T12:00:00Z"); // SBR 9 is the newest episode
    const AFTER_10 = new Date("2026-11-21T12:00:00Z");
    const stand = parseAnimeDebut("[[SBR Episode 9]]");

    it("keeps a cameo user hidden", () => {
      expect(isUserRevealed(stand, parseAnimeDebut("[[SBR Episode 9]] {{S|Cameo}}"), AFTER_10)).toBe(false);
      expect(isUserRevealed(stand, parseAnimeDebut("[[SBR Episode 9]] {{S|Cameo}}<br>[[SBR Episode 10]]"), AFTER_10)).toBe(true);
    });

    it("hides the user while the Stand's debut is the newest episode", () => {
      const user = parseAnimeDebut("[[SBR Episode 2]]");
      expect(isUserRevealed(stand, user, AFTER_9)).toBe(false);
      expect(isUserRevealed(stand, user, AFTER_10)).toBe(true);
    });

    it("stays hidden when the user's page couldn't be read, but not for finished series", () => {
      expect(isUserRevealed(stand, undefined, AFTER_10)).toBe(false);
      expect(isUserRevealed(parseAnimeDebut("[[GW Episode 3]]"), undefined, AFTER_10)).toBe(true);
    });

    it("reads the first linked user", () => {
      expect(userPageField("|name = X\n|user        = [[Some One]] {{S|Note}}<br />[[Other]]\n")).toBe("Some One");
    });
  });
});
