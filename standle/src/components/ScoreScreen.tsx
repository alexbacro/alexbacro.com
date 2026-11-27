import { useEffect, useState } from "react";
import type { Stats } from "../engine/grades.ts";
import { type Criterion, rankFor, type ScoreResult } from "../engine/score.ts";
import { standingText } from "../lib/rankText.ts";
import { StatWheel } from "./StatWheel.tsx";

interface Props {
  stats: Stats;
  name: string;
  score: ScoreResult;
  pct: number;
  // coming back from the reveal: show everything at once, no stamping
  instant?: boolean;
  onReveal: () => void;
}

const KIND_LABEL: Record<Criterion["kind"], string> = { type: "Stand Type", read: "Combat Read", bonus: "Bonus" };

function useCountUp(target: number, run: boolean, instant: boolean, ms = 900) {
  const [v, setV] = useState(instant ? target : 0);
  useEffect(() => {
    if (!run || instant) return;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, instant, ms]);
  return v;
}

export function ScoreScreen({ stats, name, score, pct, instant = false, onReveal }: Props) {
  // stamp criteria in one at a time, then roll up the total
  const steps = score.criteria.length + 1;
  const [shown, setShown] = useState(instant ? steps : 0);
  useEffect(() => {
    if (shown >= steps) return;
    // longer assessments stamp a little faster so the total isn't kept waiting
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 350 : Math.max(320, 560 - 40 * steps));
    return () => clearTimeout(t);
  }, [shown, steps]);
  const done = shown >= steps;
  const total = useCountUp(score.total, done, instant);
  const rank = rankFor(pct);

  return (
    <section className="screen score-screen">
      <div className="score-layout">
        <div className="score-left">
          <StatWheel stats={stats} size={280} interactive labels={["Grade", ""]} />
          <p className="score-stand-name">『{name}』</p>
        </div>
        <div className="score-right">
          <p className="kicker">Speedwagon Foundation Stand Assessment</p>
          <ul className="criteria">
            <li className={`criterion base ${shown >= 1 ? "in" : ""}`}>
              <div>
                <b>Raw Menace</b>
                <small>Sum of your six grades</small>
              </div>
              <span className="pts">+{score.base}</span>
            </li>
            {score.criteria.map((c, i) => (
              <li key={c.id} className={`criterion ${c.kind} ${shown >= i + 2 ? "in" : ""}`}>
                <span className="stamp-jp" aria-hidden>{c.jp}</span>
                <div>
                  <span className="criterion-tag">{KIND_LABEL[c.kind]}</span>
                  <b>{c.title}</b>
                  <small>{c.flavor}</small>
                </div>
                <span className="pts">+{c.points}</span>
              </li>
            ))}
            {score.criteria.length === 0 && shown >= 1 && (
              <li className="criterion in none">
                <div>
                  <b>No bonuses</b>
                  <small>Your Stand is legally unremarkable. Koichi would still be proud.</small>
                </div>
              </li>
            )}
          </ul>
          <div className={`total ${done ? "in" : ""}`}>
            <div>
              <span className="total-label">Score</span>
              <span className="total-num">{total}</span>
            </div>
            <div className="rank">
              <span className="rank-jp">{rank.jp}</span>
              <span className="rank-title">{rank.title}</span>
              <span className="muted">{standingText(pct)} of possible rolls</span>
            </div>
          </div>
          <button className={`arrow-btn reveal-btn ${done ? "in" : ""}`} onClick={onReveal} disabled={!done}>
            {instant ? "Back to its true form ゴゴゴ" : "Reveal its true form ゴゴゴ"}
          </button>
        </div>
      </div>
    </section>
  );
}
