import { type ReactNode, useEffect, useRef, useState } from "react";
import { AXES, type CanonGrade, gradeLabel, ORD } from "../engine/grades.ts";

const radiusFor = (g: CanonGrade | null): number => {
  if (g === null || g === "?") return 0;
  if (g === "None") return 0.05;
  if (g === "∞") return 1.12;
  return ORD[g] / 5;
};

const point = (axis: number, r: number, R = 100) => {
  const a = ((-90 + axis * 60) * Math.PI) / 180;
  return [Math.cos(a) * r * R, Math.sin(a) * r * R] as const;
};

const poly = (rs: number[]) => rs.map((r, i) => point(i, r).join(",")).join(" ");

// Pie slice around an axis, used as the hover/tap target for that stat.
const wedge = (axis: number, R: number) => {
  const [x1, y1] = point(axis - 0.5, 1, R);
  const [x2, y2] = point(axis + 0.5, 1, R);
  return `M0 0 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`;
};

// The legend printed under the official wheel.
const MEANING: Record<string, string> = {
  A: "Amazing · 超スゴイ",
  B: "Great · スゴイ",
  C: "Human level · 人間と同じ",
  D: "Poor · ニガテ",
  E: "Very poor · 超ニガテ",
  None: "Doesn't apply · なし",
  "∞": "Infinite · 無限",
  "?": "Never revealed · 不明",
};

// Eases polygon radii toward their targets so the shape "grows" as stats land.
function useTweened(target: number[], ms = 450) {
  const [vals, setVals] = useState(target);
  const from = useRef(target);
  const key = target.join(",");
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const next = target.map((b, i) => a[i] + (b - a[i]) * e);
      from.current = next;
      setVals(next);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms]);
  return vals;
}

interface Props {
  stats: (CanonGrade | null)[];
  // letters to show in the badges (lets the parent show slot-machine cycling)
  display?: string[];
  compare?: CanonGrade[];
  highlight?: number[];
  slam?: number | null;
  size?: number;
  className?: string;
  // hover/tap an axis to magnify it and read it out under the wheel
  interactive?: boolean;
  // names for `stats` and `compare` in the readout, e.g. "Canon" / "Yours"
  labels?: [string, string];
  // shown under the wheel when no axis is focused
  caption?: ReactNode;
}

export function StatWheel({ stats, display, compare, highlight = [], slam = null, size = 340, className = "",
  interactive = false, labels = ["Grade", "Yours"], caption }: Props) {
  const rs = useTweened(stats.map(radiusFor));
  const cs = useTweened((compare ?? stats.map(() => null)).map(radiusFor));
  const [focus, setFocus] = useState<number | null>(null);
  const active = interactive ? focus : null;

  const readout = active !== null && stats[active] !== null && (() => {
    const g = stats[active]!;
    const c = compare?.[active];
    return (
      <p className="wheel-readout" key={active}>
        <span className="ro-axis">{AXES[active].en}</span>
        <span className="ro-jp">{AXES[active].jp}</span>
        <span className="ro-row"><span>{labels[0]}</span> <b>{gradeLabel(g)}</b> <span className="ro-meaning">{MEANING[g]}</span></span>
        {c && c !== g && (
          <span className="ro-row ro-compare"><span>{labels[1]}</span> <b>{gradeLabel(c)}</b> <span className="ro-meaning">{MEANING[c]}</span></span>
        )}
      </p>
    );
  })();

  return (
    <div className={`wheel-wrap ${className}`} style={{ maxWidth: size }} onMouseLeave={() => setFocus(null)}>
      <svg className={`wheel ${active !== null ? "has-focus" : ""}`} viewBox="-180 -180 360 360" width={size} height={size}
        role="img" aria-label={AXES.map((a, i) => `${a.en} ${stats[i] ?? "unknown"}`).join(", ")}>
        <defs>
          <radialGradient id="wheel-bg">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f3e9ff" stopOpacity="0.92" />
          </radialGradient>
          <linearGradient id="wheel-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff4fd8" />
            <stop offset="100%" stopColor="#a020f0" />
          </linearGradient>
        </defs>
        <circle r="174" className="wheel-rim" />
        <circle r="122" fill="url(#wheel-bg)" className="wheel-face" />
        {active !== null && <path d={wedge(active, 122)} className="wheel-wedge-glow" />}
        {[1, 2, 3, 4, 5].map((lvl) => (
          <polygon key={lvl} points={poly(Array(6).fill(lvl / 5))} className="wheel-grid" />
        ))}
        {AXES.map((_, i) => {
          const [x, y] = point(i, 1);
          return <line key={i} x1="0" y1="0" x2={x} y2={y} className="wheel-spoke" />;
        })}
        {/* compare fill sits under the main shape; its outline is drawn on top so a
            weaker compare stat stays visible inside the main shape */}
        {compare && <polygon points={poly(cs)} className="wheel-compare-fill" />}
        <polygon points={poly(rs)} className="wheel-poly" />
        {rs.map((r, i) => {
          const [x, y] = point(i, r);
          return stats[i] !== null && <circle key={i} cx={x} cy={y} r="3.5" className="wheel-dot" />;
        })}
        {compare && (
          <g className="wheel-compare">
            <polygon points={poly(cs)} className="wheel-compare-halo" />
            <polygon points={poly(cs)} className="wheel-compare-line" />
            {cs.map((r, i) => {
              const [x, y] = point(i, r);
              return compare[i] !== "?" && <circle key={i} cx={x} cy={y} r="3" className="wheel-compare-dot" />;
            })}
          </g>
        )}
        {AXES.map((ax, i) => {
          // Labels run along the rim like the anime's wheel. Rotating bottom-half
          // labels the other way keeps them upright with the same local layout.
          const theta = -90 + i * 60;
          const rot = i >= 2 && i <= 4 ? theta - 90 : theta + 90;
          const [lx, ly] = point(i, 1.48);
          const [bx, by] = point(i, 1.04);
          const shown = display?.[i] ?? (stats[i] === null ? "" : gradeLabel(stats[i]!));
          const on = active === i;
          return (
            <g key={ax.key} className={`wheel-axis ${on ? "on" : ""}`}>
              <g className="wheel-label" style={{ transform: `translate(${lx}px, ${ly}px) rotate(${rot}deg) scale(${on ? 1.15 : 1})` }}>
                <text y={-9} className="wheel-label-jp" textAnchor="middle" dominantBaseline="central">{ax.jp}</text>
                <text y={9} className="wheel-label-en" textAnchor="middle" dominantBaseline="central">{ax.en.toUpperCase()}</text>
              </g>
              <g className={`wheel-badge ${slam === i ? "slam" : ""} ${highlight.includes(i) ? "changed" : ""}`}
                style={{ transform: `translate(${bx}px, ${by}px) scale(${on ? 1.25 : 1})` }}>
                <circle r="17" />
                <text y={shown.length > 1 ? 5 : 8} textAnchor="middle" className={shown.length > 1 ? "small" : ""}>{shown}</text>
              </g>
            </g>
          );
        })}
        {interactive && AXES.map((ax, i) => (
          <path key={ax.key} d={wedge(i, 176)} className="wheel-hit" tabIndex={0} role="button"
            aria-label={`${ax.en}: ${stats[i] ?? "unknown"}${compare ? `, ${labels[1].toLowerCase()} ${compare[i]}` : ""}`}
            onMouseEnter={() => setFocus(i)} onFocus={() => setFocus(i)} onBlur={() => setFocus(null)}
            onClick={() => setFocus(i)} />
        ))}
      </svg>
      {interactive && (readout || <div className="wheel-caption">{caption ?? <span className="muted">Hover or tap a stat to inspect</span>}</div>)}
    </div>
  );
}
