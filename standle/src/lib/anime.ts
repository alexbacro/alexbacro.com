import { useEffect, useMemo, useState } from "react";
import { animeDebutField, isAnimated, isUserRevealed, parseAnimeDebut, userPageField, type AnimeDebut } from "../engine/anime.ts";
import type { CanonStand } from "../engine/match.ts";

export type AnimeStand = CanonStand & { page: string; anime: AnimeDebut[] };

// Parts still airing; their debuts are re-read from the wiki so new episodes
// show up without a redeploy. (jojowiki blocks server-side requests from cloud
// hosts but allows browsers, so each player's browser asks directly.)
const ONGOING_PARTS = new Set([7]);
const CACHE_KEY = "standle:anime:v2";
const MAX_AGE = 6 * 3600_000;

type Debuts = Record<string, AnimeDebut[]>;

interface Live {
  debuts: Debuts; // by Stand page
  users: Record<string, AnimeDebut[]>; // by Stand page: its user's own appearances
}

async function fetchPages(titles: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  // the API caps titles per request at 50
  for (let i = 0; i < titles.length; i += 50) {
    const q = new URLSearchParams({
      action: "query", prop: "revisions", rvprop: "content", rvslots: "main", rvsection: "0", redirects: "1",
      titles: titles.slice(i, i + 50).join("|"), format: "json", formatversion: "2", origin: "*",
    });
    const res = await fetch(`https://jojowiki.com/api.php?${q}`);
    if (!res.ok) throw new Error(`wiki ${res.status}`);
    const data = await res.json();
    // map what we asked for through the API's title normalisation and redirects
    const alias = new Map<string, string>();
    for (const r of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) alias.set(r.from, r.to);
    const byTitle: Record<string, string> = {};
    for (const p of data.query?.pages ?? []) {
      const text = p.revisions?.[0]?.slots?.main?.content;
      if (typeof text === "string") byTitle[p.title] = text;
    }
    for (const t of titles.slice(i, i + 50)) {
      let k = t;
      for (let hop = 0; hop < 3 && alias.has(k); hop++) k = alias.get(k)!;
      if (byTitle[k] !== undefined) out[t] = byTitle[k];
    }
  }
  return out;
}

async function fetchLive(pages: string[]): Promise<Live> {
  const standText = await fetchPages(pages);
  const debuts: Debuts = {};
  const userOf: Record<string, string> = {};
  for (const [page, text] of Object.entries(standText)) {
    debuts[page] = parseAnimeDebut(animeDebutField(text));
    const user = userPageField(text);
    if (user) userOf[page] = user;
  }
  const userText = await fetchPages([...new Set(Object.values(userOf))]);
  const users: Live["users"] = {};
  for (const [page, user] of Object.entries(userOf)) {
    if (userText[user] !== undefined) users[page] = parseAnimeDebut(animeDebutField(userText[user]));
  }
  return { debuts, users };
}

function cached(): Live | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return c && Date.now() - c.at < MAX_AGE ? c.live : null;
  } catch {
    return null;
  }
}

export interface AnimeState {
  animated: Set<string>; // Stand ids shown on screen
  userHidden: Set<string>; // Stand ids whose user the anime hasn't revealed yet
}

// Live debuts merged over the ones baked in at build time.
export function useAnimated(stands: AnimeStand[]): AnimeState {
  const [live, setLive] = useState<Live>(() => cached() ?? { debuts: {}, users: {} });
  useEffect(() => {
    if (cached()) return;
    const pages = [...new Set(stands.filter((s) => ONGOING_PARTS.has(s.part)).map((s) => s.page))];
    fetchLive(pages)
      .then((fresh) => {
        setLive(fresh);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), live: fresh }));
        } catch {
          // storage full / private mode: just refetch next visit
        }
      })
      .catch(() => {
        // offline or wiki down: the baked-in debuts still work, users stay hidden
      });
  }, [stands]);
  return useMemo(() => {
    const animated = new Set<string>();
    const userHidden = new Set<string>();
    for (const s of stands) {
      const debuts = live.debuts[s.page] ?? s.anime;
      if (isAnimated(s.name, debuts)) animated.add(s.id);
      if (ONGOING_PARTS.has(s.part) && !isUserRevealed(debuts, live.users[s.page])) userHidden.add(s.id);
    }
    return { animated, userHidden };
  }, [stands, live]);
}
