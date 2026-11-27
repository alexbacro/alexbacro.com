import { latestEpisode } from "../engine/anime.ts";
import type { CanonStand } from "../engine/match.ts";
import { PARTS } from "../lib/parts.ts";

interface Props {
  parts: number[];
  stands: CanonStand[];
  animeOnly: boolean;
  animated: Set<string>;
  onChange: (parts: number[]) => void;
  onAnimeOnly: (on: boolean) => void;
}

// Spoiler filter: your roll never changes, but only Stands from the
// checked Parts (and, optionally, only ones already animated) can be
// revealed as its closest match.
export function PartFilter({ parts, stands, animeOnly, animated, onChange, onAnimeOnly }: Props) {
  const eligible = stands.filter((s) => !animeOnly || animated.has(s.id));
  // never let the pool go empty
  const toggle = (p: number) => {
    const next = parts.includes(p) ? parts.filter((x) => x !== p) : [...parts, p].sort();
    if (eligible.some((s) => next.includes(s.part))) onChange(next);
  };
  const poolSize = eligible.filter((s) => parts.includes(s.part)).length || eligible.length;
  return (
    <fieldset className="part-filter">
      <legend>
        Spoiler filter <span className="muted">· matching against {poolSize} Stands</span>
      </legend>
      <div className="chips">
        {PARTS.map((p) => {
          const all = stands.filter((s) => s.part === p.part).length;
          const n = eligible.filter((s) => s.part === p.part).length;
          const on = parts.includes(p.part);
          const note = all === 0 ? "no stats yet" : n === 0 ? "not animated" : n < all ? `${n} of ${all} aired` : p.title;
          return (
            <button
              key={p.part}
              type="button"
              className={`chip ${on && n > 0 ? "on" : ""}`}
              style={{ ["--c" as string]: p.colors[1] }}
              disabled={n === 0}
              aria-pressed={on}
              title={all === 0 ? `${p.title}: no official stat wheels yet` : `${p.title}: ${n} Stands`}
              onClick={() => toggle(p.part)}
            >
              <b>Part {p.part}</b>
              <small>{note}</small>
            </button>
          );
        })}
      </div>
      <label className="anime-toggle">
        <input type="checkbox" checked={animeOnly} onChange={(e) => onAnimeOnly(e.target.checked)} />
        <span className="switch" aria-hidden />
        <span>
          <b>Anime only</b>
          <small>Only Stands already revealed on screen · Steel Ball Run through Episode {latestEpisode("SBR")}</small>
        </span>
      </label>
    </fieldset>
  );
}
