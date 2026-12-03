export type Side = 'w' | 'b';
export type Arrow = { from: string; to: string; color?: 'green' | 'red' | 'blue' | 'yellow' };
export interface Step {
  san: string;                 // the move, in SAN, legal from the position
  side: Side;                  // who plays it
  prompt?: string;             // shown BEFORE a user (white) move, nudging the idea without giving it away
  explain: string;             // shown AFTER the move is played: why it's good / what it threatens
  wrong?: Record<string, string>; // common wrong user moves (SAN) -> why they're worse
  arrows?: Arrow[];            // drawn after the move
  highlights?: string[];       // squares to tint
}
export interface Line {
  id: string;
  chapter: string;             // e.g. "Vienna Gambit"
  title: string;               // e.g. "3...exf4 4.e5 Ng8"
  summary: string;             // 1-3 sentences: the point of this line
  startMoves: string[];        // SAN played automatically before steps begin (may be [])
  steps: Step[];
  takeaways: string[];         // bullet ideas to remember
}
export interface Course { id: string; title: string; intro: string; lines: Line[] }
