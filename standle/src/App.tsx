import { useEffect, useMemo, useState } from "react";
import standsData from "./data/stands.json";
import { Awakening } from "./components/Awakening.tsx";
import { Reveal } from "./components/Reveal.tsx";
import { ScoreScreen } from "./components/ScoreScreen.tsx";
import { TitleScreen } from "./components/TitleScreen.tsx";
import { PartFilter } from "./components/PartFilter.tsx";
import { dailySeed, dayNumber, localDateKey, makeRoll } from "./engine/daily.ts";
import { rankMatches } from "./engine/match.ts";
import { gradeDistribution } from "./engine/roll.ts";
import { percentile, scoreStats } from "./engine/score.ts";
import { type AnimeStand, useAnimated } from "./lib/anime.ts";
import { partRange, shareText } from "./lib/share.ts";
import { load, save, streak } from "./lib/storage.ts";

const STANDS = standsData as AnimeStand[];
// Rolls are weighted by every canon Stand regardless of the spoiler filter,
// so the filter changes which Stand you're matched to, never your roll.
const DIST = gradeDistribution(STANDS);
const NONE = new Set<string>();

type Phase = "title" | "awaken" | "score" | "reveal";

// ?seed=anything starts a practice roll with that seed (challenge links, testing)
const URL_SEED = new URLSearchParams(location.search).get("seed");

export default function App() {
  const today = localDateKey();
  const day = dayNumber(today);
  const [saved, setSaved] = useState(load);
  const [practiceSeed, setPracticeSeed] = useState<string | null>(URL_SEED && `custom:${URL_SEED}`);
  const [showFilter, setShowFilter] = useState(false);
  const record = saved.days[today];
  const [phase, setPhase] = useState<Phase>(URL_SEED ? "awaken" : record?.revealed ? "reveal" : "title");
  const [instant, setInstant] = useState(!URL_SEED && Boolean(record?.revealed));

  const practice = practiceSeed !== null;
  // keep a day's roll stable once taken; records from before per-player rolls
  // used the shared date-only seed
  const todaySeed = record ? (record.seed ?? `standle:${today}`) : dailySeed(today, saved.player);
  const seed = practiceSeed ?? todaySeed;
  // a day's name is kept as first rolled, even if the name generator changes later
  const keptName = practice ? undefined : record?.name;
  const keptRef = practice ? undefined : record?.ref;
  const roll = useMemo(() => {
    const r = makeRoll(seed, DIST);
    return keptName && keptName !== r.name ? { ...r, name: keptName, ref: keptRef } : r;
  }, [seed, keptName, keptRef]);
  const score = useMemo(() => scoreStats(roll.stats), [roll]);
  const pct = useMemo(() => percentile(score.total, DIST), [score]);
  const { animated, userHidden } = useAnimated(STANDS);
  // with the anime-only filter on, don't name users the show hasn't revealed yet
  const hiddenUsers = saved.animeOnly ? userHidden : NONE;
  const pool = useMemo(() => {
    const eligible = saved.animeOnly ? STANDS.filter((s) => animated.has(s.id)) : STANDS;
    const picked = eligible.filter((s) => saved.parts.includes(s.part));
    // e.g. anime-only with just Part 8 checked: fall back to everything allowed
    return picked.length ? picked : eligible;
  }, [saved.parts, saved.animeOnly, animated]);
  const matches = useMemo(() => rankMatches(roll.stats, pool, seed), [roll, pool, seed]);

  useEffect(() => {
    save(saved);
  }, [saved]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase, seed]);

  // Browser back from the reveal returns to the score breakdown (and forward
  // goes back to the reveal), shown instantly the second time around.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      setInstant(true);
      if (e.state?.standle === "reveal") setPhase("reveal");
      else setPhase((p) => (p === "reveal" ? "score" : p));
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const showScore = () => {
    if (history.state?.standle === "reveal") history.back();
    else {
      setInstant(true);
      setPhase("score");
    }
  };

  const showReveal = () => {
    history.pushState({ standle: "reveal" }, "");
    setPhase("reveal");
  };

  const markDay = (revealed: boolean) => {
    if (practice) return;
    setSaved((s) => ({
      ...s,
      days: { ...s.days, [today]: { stats: roll.stats, name: roll.name, ref: roll.ref, score: score.total, seed, revealed: revealed || Boolean(s.days[today]?.revealed) } },
    }));
  };

  const setParts = (parts: number[]) => setSaved((s) => ({ ...s, parts }));
  const setAnimeOnly = (animeOnly: boolean) => setSaved((s) => ({ ...s, animeOnly }));
  const poolParts = [...new Set(pool.map((s) => s.part))].sort();
  const filter = (
    <PartFilter parts={saved.parts} stands={STANDS} animeOnly={saved.animeOnly} animated={animated}
      onChange={setParts} onAnimeOnly={setAnimeOnly} />
  );

  const startPractice = () => {
    setPracticeSeed(`practice:${Date.now()}:${Math.random()}`);
    setInstant(false);
    setPhase("awaken");
  };

  const goHome = () => {
    if (URL_SEED) history.replaceState(null, "", location.pathname);
    setPracticeSeed(null);
    setInstant(true);
    setPhase(saved.days[today]?.revealed ? "reveal" : "title");
  };

  return (
    <main className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome}>STANDLE <span>#{day}</span></button>
        <button className="ghost-btn small" onClick={() => setShowFilter((v) => !v)} aria-expanded={showFilter}>
          Spoilers: {partRange(poolParts)}{saved.animeOnly ? " · anime" : ""}
        </button>
      </header>
      {showFilter && (
        <div className="filter-drawer">
          {filter}
        </div>
      )}

      {phase === "title" && (
        <TitleScreen day={day} streak={streak(saved.days, today)} filter={filter} onRoll={() => { markDay(false); setPhase("awaken"); }} />
      )}
      {phase === "awaken" && (
        <Awakening key={seed} stats={roll.stats} name={roll.name} nameRef={roll.ref} practice={practice} onDone={() => setPhase("score")} />
      )}
      {phase === "score" && (
        <ScoreScreen key={seed} stats={roll.stats} name={roll.name} score={score} pct={pct} instant={instant}
          onReveal={() => { markDay(true); showReveal(); }} />
      )}
      {phase === "reveal" && (
        <Reveal key={seed} roll={roll.stats} rollName={roll.name} matches={matches} hiddenUsers={hiddenUsers} instant={instant} practice={practice}
          onPractice={startPractice} onHome={goHome} onScore={showScore}
          shareText={shareText({ day, name: roll.name, stats: roll.stats, score: score.total, pct, steps: matches[0].steps, parts: poolParts, animeOnly: saved.animeOnly })} />
      )}
    </main>
  );
}
