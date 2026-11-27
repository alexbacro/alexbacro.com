// "Anime only" spoiler filter: which Stands have actually been shown on screen.
// Source of truth is the `animedebut` field of each jojowiki Stand Infobox,
// e.g. "[[DU Episode 6]] {{S|ACT1}}<br>[[DU Episode 9]] {{S|ACT2}}".

export interface AnimeDebut {
  series: string; // SC, DU, GW, SO, SBR
  ep: number;
  note?: string; // "ACT1", "Ability only", "Voice only", "Full", ...
}

// Fully aired series: any appearance counts, the whole Stand has been revealed.
const COMPLETE = new Set(["SC", "DU", "GW", "SO"]);

// Release dates for the series still airing, so a wiki edit made ahead of time
// can never spoil an unaired episode. Episodes past the end of this table are
// trusted as listed on the wiki. Steel Ball Run: 1st Stage on 2026-03-19, then
// weekly on Fridays (1:00 AM Pacific) from 2026-09-25 through episode 12.
const SCHEDULE: Record<string, string[]> = {
  SBR: ["2026-03-19T08:00:00Z", ...Array.from({ length: 11 }, (_, i) => new Date(Date.UTC(2026, 8, 25 + 7 * i, 8)).toISOString())],
};

// Appearances that don't reveal the Stand (or, on a character page, the person).
const PARTIAL = /only|glimpse|egg|ability of|silhouette|mention|cameo/i;

export function parseAnimeDebut(wikitext: string): AnimeDebut[] {
  const out: AnimeDebut[] = [];
  const clean = wikitext.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  for (const part of clean.split(/<br\s*\/?>/i)) {
    const m = part.match(/\[\[(\w+) Episode (\d+)\]\]/);
    if (!m) continue;
    const note = part.match(/\{\{S\|([^}]*)\}\}/)?.[1] ?? (/\{\{Full\}\}/i.test(part) ? "Full" : undefined);
    out.push(note ? { series: m[1], ep: Number(m[2]), note } : { series: m[1], ep: Number(m[2]) });
  }
  return out;
}

// The animedebut value out of a page's Stand Infobox wikitext.
export function animeDebutField(page: string): string {
  return page.match(/^\|\s*animedebut\s*=([\s\S]*?)(?=^\||^\}\})/m)?.[1] ?? "";
}

export function airedEpisodes(series: string, now: Date): number {
  const dates = SCHEDULE[series];
  if (!dates) return Infinity;
  const n = dates.filter((d) => Date.parse(d) <= now.getTime()).length;
  return n === dates.length ? Infinity : n;
}

// Has this form of the Stand been revealed on screen? Forms named "... ACT2"
// need an appearance tagged ACT2 if the page tags ACTs at all.
export function isAnimated(name: string, debuts: AnimeDebut[], now = new Date()): boolean {
  const act = name.match(/\bACT(\d)\b/)?.[1];
  const tagsActs = debuts.some((d) => /ACT\d/.test(d.note ?? ""));
  return debuts.some((d) => {
    if (d.ep > airedEpisodes(d.series, now)) return false;
    if (act && tagsActs && !new RegExp(`ACT${act}\\b`).test(d.note ?? "")) return false;
    if (COMPLETE.has(d.series)) return true;
    return !PARTIAL.test(d.note ?? "");
  });
}

// Latest aired episode of the series still airing, for the filter's label.
export function latestEpisode(series: string, now = new Date()): number {
  const n = airedEpisodes(series, now);
  return Number.isFinite(n) ? n : SCHEDULE[series]?.length ?? 0;
}

// Seeing a Stand isn't the same as learning who wields it: shows love a fakeout.
// For a series still airing, the user's name stays hidden until their own page
// lists a full (non-cameo) aired appearance, and never while the Stand's debut is
// still the newest episode, since "who's really behind this?" tends to resolve a week later.
// `userDebuts` undefined means we couldn't read the user's page: stay hidden.
export function isUserRevealed(standDebuts: AnimeDebut[], userDebuts: AnimeDebut[] | undefined, now = new Date()): boolean {
  if (standDebuts.some((d) => COMPLETE.has(d.series))) return true;
  const aired = (d: AnimeDebut) => d.ep <= airedEpisodes(d.series, now) && !PARTIAL.test(d.note ?? "");
  const shown = standDebuts.filter(aired);
  if (shown.length === 0) return false;
  const debut = shown.reduce((a, d) => (d.ep < a.ep ? d : a));
  if (debut.ep === airedEpisodes(debut.series, now)) return false;
  return (userDebuts ?? []).some((d) => COMPLETE.has(d.series) || aired(d));
}

// First linked character in a Stand Infobox's user field.
export function userPageField(page: string): string | undefined {
  return page.match(/^\|\s*user\s*=[^\n]*?\[\[([^\]|#]+)/m)?.[1]?.trim();
}
