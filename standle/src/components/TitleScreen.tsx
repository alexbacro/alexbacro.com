import type { ReactNode } from "react";
import { Menacing } from "./Menacing.tsx";

interface Props {
  day: number;
  streak: number;
  filter: ReactNode;
  onRoll: () => void;
}

export function TitleScreen({ day, streak, filter, onRoll }: Props) {
  return (
    <section className="screen title-screen">
      <Menacing />
      <div className="title-card">
        <p className="kicker">Daily Stand Awakening · No. {day}{streak > 1 ? ` · 🔥 ${streak}-day streak` : ""}</p>
        <h1 className="logo">
          <span className="logo-main">STANDLE</span>
          <span className="logo-jp">スタンドル</span>
        </h1>
        <p className="pitch">
          One Arrow. Six stats. One Stand per day. Roll it, get judged on deeply scientific criteria, find out which
          canon Stand yours is closest to, and see which of your friends got luckier.
        </p>
        <button className="arrow-btn" onClick={onRoll}>
          <span className="arrow-icon" aria-hidden>➶</span>
          Pierce yourself with the Arrow
        </button>
        {filter}
      </div>
    </section>
  );
}
