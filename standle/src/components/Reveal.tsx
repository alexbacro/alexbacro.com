import { useEffect, useState } from "react";
import type { Stats } from "../engine/grades.ts";
import type { Match } from "../engine/match.ts";
import { partInfo } from "../lib/parts.ts";
import { EditList } from "./EditList.tsx";
import { Menacing } from "./Menacing.tsx";
import { RunnerUps } from "./RunnerUps.tsx";
import { StatWheel } from "./StatWheel.tsx";

interface Props {
  roll: Stats;
  rollName: string;
  matches: Match[];
  hiddenUsers: Set<string>;
  instant: boolean;
  practice: boolean;
  shareText: string;
  onPractice: () => void;
  onHome: () => void;
  onScore: () => void;
}

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((next.getTime() - now) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function verdict(steps: number): string {
  if (steps === 0) return "STAND PERFECT. A canon stat line, exactly. Araki would like a word.";
  if (steps <= 1) return "Practically the same Stand. Copyright lawyers are circling.";
  if (steps <= 2) return "A close relative. Maybe they share a Stand User's grandfather.";
  if (steps <= 4) return "Same vibe, different arc.";
  return "A truly original Stand. Nothing in canon is quite this bizarre.";
}

export function Reveal({ roll, rollName, matches, hiddenUsers, instant, practice, shareText, onPractice, onHome, onScore }: Props) {
  const [stage, setStage] = useState(instant || reduced() ? 3 : 0);
  const [copied, setCopied] = useState(false);
  const countdown = useCountdown();
  const best = matches[0];
  const stand = best.stand;
  const part = partInfo(stand.part);

  useEffect(() => {
    if (stage >= 3) return;
    const t = setTimeout(() => setStage((s) => s + 1), [350, 1700, 1100][stage]);
    return () => clearTimeout(t);
  }, [stage]);

  const share = async () => {
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // user dismissed the share sheet
    }
  };

  const changed = best.edits.map((e) => e.axis);
  const img = `${import.meta.env.BASE_URL}${stand.img}`;

  return (
    <section className={`screen reveal-screen stage-${stage}`}
      style={{ ["--deep" as string]: part.colors[0], ["--bright" as string]: part.colors[1] }}>
      <div className="eyecatch" onClick={() => stage < 3 && setStage(3)}>
        <div className="rays" aria-hidden />
        <Menacing count={10} intense={stage < 2} />
        <div className="flash" aria-hidden />

        <div className="ec-left">
          <p className="ec-bracket">【STAND MASTER】</p>
          {stage >= 2 && !hiddenUsers.has(stand.id)
            ? <p className="ec-user">{stand.user}</p>
            : <p className="ec-user masked">？？？</p>}
          {stage >= 2 && hiddenUsers.has(stand.id) && <p className="ec-user-note">Not yet revealed in the anime</p>}
          <StatWheel stats={stage >= 2 ? stand.stats : roll} compare={stage >= 2 ? roll : undefined}
            highlight={stage >= 3 ? changed : []} size={300} className="ec-wheel"
            interactive={stage >= 3} labels={["Canon", "Yours"]}
            caption={<span className="legend"><span className="sw canon" /> canon <span className="sw yours" /> yours · hover or tap a stat</span>} />
        </div>

        <div className={`ec-art ${stand.cutout ? "cutout" : "framed"}`}>
          <img src={img} alt={stage >= 2 ? stand.name : "A silhouetted Stand"} draggable={false} />
        </div>

        <div className="ec-name">
          <p className="ec-bracket">【STAND NAME】</p>
          <h2 className="ec-jp">{stage >= 2 ? stand.jp || stand.name : "？？？？？"}</h2>
          <h3 className="ec-en">{stage >= 2 ? stand.name : "Who is it…?"}</h3>
          {stage >= 2 && <p className="ec-part">Part {stand.part} · {part.title}</p>}
        </div>
        {stage < 3 && <p className="tap-hint">tap to skip</p>}
      </div>

      {stage >= 3 && (
        <div className="result-panel">
          <div className="result-head">
            <span className={`steps-badge ${best.steps === 0 ? "perfect" : ""}`}>
              <b>{best.steps}</b>
              <small>{best.steps === 1 ? "step" : "steps"}</small>
            </span>
            <div>
              <p className="result-line">
                Your 『{rollName}』 is closest to <b>{stand.name}</b>
              </p>
              <p className="muted">{verdict(best.steps)}</p>
            </div>
          </div>

          {best.edits.length > 0 && <EditList edits={best.edits} />}

          <RunnerUps roll={roll} matches={matches.slice(1, 4)} hiddenUsers={hiddenUsers} />

          <div className="actions">
            {!practice && (
              <button className="arrow-btn" onClick={share}>{copied ? "Copied! ✓" : "Share result"}</button>
            )}
            <button className="ghost-btn" onClick={onScore}>← Score breakdown</button>
            <button className="ghost-btn" onClick={onPractice}>Practice roll ↻</button>
            {practice && <button className="ghost-btn" onClick={onHome}>Back to today</button>}
          </div>
          {!practice && <p className="muted next">Next Stand in {countdown}</p>}
          <p className="credit">
            Stats & art: <a href={stand.wiki} target="_blank" rel="noreferrer">JoJo's Bizarre Encyclopedia</a>.
            JoJo's Bizarre Adventure © Hirohiko Araki & LUCKY LAND COMMUNICATIONS/SHUEISHA. Fan project.
          </p>
        </div>
      )}
    </section>
  );
}
