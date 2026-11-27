import { AXES, gradeLabel } from "../engine/grades.ts";
import type { Edit } from "../engine/match.ts";

// The stat changes that turn your roll into a canon Stand.
export function EditList({ edits, compact = false }: { edits: Edit[]; compact?: boolean }) {
  if (edits.length === 0) return <p className="edits-none">Identical stat line. Not a single edit.</p>;
  return (
    <ul className={`edits ${compact ? "compact" : ""}`}>
      {edits.map((e) => (
        <li key={e.axis}>
          <span className="jp">{AXES[e.axis].jp}</span>
          <span>{AXES[e.axis].en}</span>
          <span className="edit-arrow">
            <b>{gradeLabel(e.from)}</b> → <b>{gradeLabel(e.to)}</b>
            {e.to === "?" && !compact && <small> (never revealed)</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}
