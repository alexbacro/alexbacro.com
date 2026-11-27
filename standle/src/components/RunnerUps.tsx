import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Stats } from "../engine/grades.ts";
import type { Match } from "../engine/match.ts";
import { partInfo } from "../lib/parts.ts";
import { EditList } from "./EditList.tsx";
import { StatWheel } from "./StatWheel.tsx";

interface Props {
  roll: Stats;
  matches: Match[];
  hiddenUsers: Set<string>;
}

// "Also resembles" chips. Hovering (or tapping) one opens a card with that
// Stand's art, its wheel over yours, and the edits between them.
export function RunnerUps({ roll, matches, hiddenUsers }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  // open above the chips, unless that would push the card off the top of the window
  const [below, setBelow] = useState(false);
  useLayoutEffect(() => {
    if (open === null || !card.current || !root.current) return;
    const cardH = card.current.offsetHeight;
    setBelow(root.current.getBoundingClientRect().top - cardH - 12 < 8);
  }, [open]);

  // warm the image cache so the card doesn't pop in empty
  useEffect(() => {
    for (const m of matches) new Image().src = `${import.meta.env.BASE_URL}${m.stand.img}`;
  }, [matches]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    // tapping anywhere else closes it on touch screens
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const show = (i: number) => {
    window.clearTimeout(closeTimer.current);
    setOpen(i);
  };
  // small grace period so the pointer can travel from chip to card
  const hide = () => {
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };

  const m = open !== null ? matches[open] : null;
  const part = m ? partInfo(m.stand.part) : null;

  return (
    <div className="runners" ref={root} onMouseLeave={hide}>
      <span className="muted">Also resembles:</span>
      {matches.map((r, i) => (
        <button key={r.stand.id} type="button" className={`runner ${open === i ? "on" : ""}`}
          aria-expanded={open === i} onMouseEnter={() => show(i)} onFocus={() => show(i)}
          onClick={() => show(i)}>
          {r.stand.name} <small>{r.steps}</small>
        </button>
      ))}

      {m && part && (
        <div ref={card} className={`runner-card ${below ? "below" : ""}`} key={m.stand.id} role="dialog" aria-label={`${m.stand.name} preview`}
          style={{ ["--deep" as string]: part.colors[0], ["--bright" as string]: part.colors[1] }}>
          <button type="button" className="rc-close" onClick={() => setOpen(null)} aria-label="Close preview">✕</button>
          <div className={`rc-art ${m.stand.cutout ? "cutout" : "framed"}`}>
            <img src={`${import.meta.env.BASE_URL}${m.stand.img}`} alt={m.stand.name} draggable={false} />
          </div>
          <div className="rc-body">
            <div className="rc-head">
              <p className="rc-jp">{m.stand.jp || m.stand.name}</p>
              <p className="rc-en">{m.stand.name}</p>
              <p className="rc-meta">{hiddenUsers.has(m.stand.id) ? "？？？" : m.stand.user} · Part {m.stand.part}</p>
            </div>
            <div className="rc-cols">
              <StatWheel stats={m.stand.stats} compare={roll} highlight={m.edits.map((e) => e.axis)} size={190}
                interactive labels={["Canon", "Yours"]}
                caption={<span className="legend"><span className="sw canon" /> canon <span className="sw yours" /> yours</span>} />
              <div className="rc-diff">
                <p className="rc-steps"><b>{m.steps}</b> {m.steps === 1 ? "step" : "steps"} away</p>
                <EditList edits={m.edits} compact />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
