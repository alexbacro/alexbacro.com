import { useEffect, useState } from "react";
import { AXES, gradeLabel, type Stats } from "../engine/grades.ts";
import { Menacing } from "./Menacing.tsx";
import { StatWheel } from "./StatWheel.tsx";
import { type NameRef, refLine } from "../engine/names.ts";

const CYCLE = ["A", "B", "C", "D", "E"];
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

interface Props {
  stats: Stats;
  name: string;
  nameRef?: NameRef;
  practice: boolean;
  onDone: () => void;
}

export function Awakening({ stats, name, nameRef, practice, onDone }: Props) {
  const [landed, setLanded] = useState(0);
  const [flicker, setFlicker] = useState("A");
  const [slam, setSlam] = useState<number | null>(null);
  const [named, setNamed] = useState(false);

  useEffect(() => {
    if (landed >= 6) {
      const t = setTimeout(() => setNamed(true), 450);
      return () => clearTimeout(t);
    }
    const spin = reduced() ? 120 : 620 + landed * 40;
    const iv = setInterval(() => setFlicker(CYCLE[Math.floor(Math.random() * 5)]), 55);
    const t = setTimeout(() => {
      clearInterval(iv);
      setSlam(landed);
      setLanded((n) => n + 1);
    }, spin);
    return () => {
      clearInterval(iv);
      clearTimeout(t);
    };
  }, [landed]);

  useEffect(() => {
    if (slam === null) return;
    const t = setTimeout(() => setSlam(null), 380);
    return () => clearTimeout(t);
  }, [slam]);

  const skip = () => {
    setLanded(6);
    setNamed(true);
  };

  const shown = stats.map((g, i) => (i < landed ? gradeLabel(g) : i === landed ? flicker : ""));
  const current = landed < 6 ? AXES[landed] : null;
  const finalGrade = slam !== null ? stats[slam] : null;

  return (
    <section className="screen awaken-screen">
      <Menacing intense />
      {practice && <div className="practice-tag">Practice roll</div>}
      <p className="kicker">{named ? "Your Stand has awakened" : "The Arrow pierces you…"}</p>
      <div className={`awaken-wheel ${slam !== null ? "shake" : ""}`}>
        <StatWheel stats={stats.map((g, i) => (i < landed ? g : null))} display={shown} slam={slam} size={360} />
        {slam !== null && (
          <div className="impact" key={slam}>
            <span className="impact-jp">ドン!</span>
            <span className="impact-grade">{finalGrade && gradeLabel(finalGrade)}</span>
          </div>
        )}
      </div>
      <div className="awaken-caption">
        {current && (
          <p className="axis-callout" key={current.key}>
            <span className="jp">{current.jp}</span> {current.en}
          </p>
        )}
        {named && (
          <div className="stand-name-reveal">
            <span className="bracket">【STAND NAME】</span>
            <h2>『{name}』</h2>
            {nameRef && <p className="name-ref">{refLine(nameRef)}</p>}
          </div>
        )}
      </div>
      {named ? (
        <button key="judge" className="arrow-btn" onClick={onDone}>Judge my Stand ➜</button>
      ) : (
        <button key="skip" className="ghost-btn" onClick={skip}>Skip ▸▸</button>
      )}
    </section>
  );
}
