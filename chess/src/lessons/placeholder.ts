import type { Course } from './types'

// Tiny stand-in course, used only until ./vienna.ts exists (see ./index.ts).
export const placeholder: Course = {
  id: 'placeholder',
  title: 'Vienna Game (placeholder)',
  intro: 'A stand-in lesson while the real Vienna course is being written.',
  lines: [
    {
      id: 'placeholder-vienna-gambit',
      chapter: 'Vienna Gambit',
      title: '2...Nf6 3.f4',
      summary: 'Develop the queen knight first, then strike with f4 to open the f-file.',
      startMoves: ['e4', 'e5'],
      steps: [
        {
          san: 'Nc3',
          side: 'w',
          prompt: 'Develop a knight, but keep the f-pawn free to advance.',
          explain: 'Nc3 guards e4 and leaves the f-pawn free for f4.',
          wrong: { Nf3: 'Natural, but it blocks the f-pawn, which is the whole idea of the Vienna.' },
          arrows: [{ from: 'c3', to: 'e4', color: 'green' }],
        },
        { san: 'Nf6', side: 'b', explain: 'Black develops and eyes e4.' },
        {
          san: 'f4',
          side: 'w',
          prompt: 'Now challenge the centre with a pawn.',
          explain: 'The Vienna Gambit: f4 hits e5 and prepares to open the f-file.',
          arrows: [{ from: 'f4', to: 'e5', color: 'red' }],
          highlights: ['e5'],
        },
      ],
      takeaways: ['Nc3 before Nf3 keeps f4 available.', 'f4 is the thematic break.'],
    },
  ],
}
