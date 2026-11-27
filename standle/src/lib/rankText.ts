// "Top 3%" reads well for good rolls; "Top 74%" doesn't, so low rolls get "Beats 26%".
export function standingText(pct: number): string {
  const top = (1 - pct) * 100;
  if (top <= 50) return `Top ${top < 1 ? Math.max(0.1, top).toFixed(1) : Math.round(top)}%`;
  return `Beats ${Math.round(pct * 100)}%`;
}
