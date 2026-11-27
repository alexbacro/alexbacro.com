import { useMemo } from "react";

// Drifting ゴゴゴ, the series' "menacing" sound effect, as ambient background.
export function Menacing({ count = 14, intense = false }: { count?: number; intense?: boolean }) {
  const glyphs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 61) % 100,
        top: (i * 37 + 11) % 100,
        size: 28 + ((i * 17) % 46),
        delay: -((i * 0.73) % 6),
        dur: 4 + ((i * 1.3) % 4),
        rot: ((i * 23) % 40) - 20,
        char: i % 5 === 0 ? "ド" : "ゴ",
      })),
    [count],
  );
  return (
    <div className={`menacing ${intense ? "intense" : ""}`} aria-hidden>
      {glyphs.map((g, i) => (
        <span
          key={i}
          style={{
            left: `${g.left}%`,
            top: `${g.top}%`,
            fontSize: g.size,
            animationDelay: `${g.delay}s`,
            animationDuration: `${g.dur}s`,
            ["--rot" as string]: `${g.rot}deg`,
          }}
        >
          {g.char}
        </span>
      ))}
    </div>
  );
}
