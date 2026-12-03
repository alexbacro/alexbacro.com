import type { Course } from './types';

// The Vienna Game for White: a practical repertoire for roughly 800-1200 players.
// Every move here was replayed with chess.js and spot-checked with Stockfish.
export const vienna: Course = {
  id: 'vienna',
  title: 'The Vienna Game for White',
  intro:
    "After 1.e4 e5, most players go 2.Nf3. We play 2.Nc3 instead. The knight guards e4 and leaves the f-pawn free, and that f-pawn is the whole idea: f2-f4 hits e5, gains space, and opens the f-file for our rook once we castle. You'll learn one clear answer to each Black reply, the reason behind every move, and the traps that win games at club level, for both sides. Four ideas keep coming back: the f4 push, the e5 wedge, the Bc4/f7 pressure, and getting rid of a black bishop on c5 before you castle.",
  lines: [
    // ------------------------------------------------------------------
    // Chapter 1: Foundations
    // ------------------------------------------------------------------
    {
      id: 'vienna-why-nc3',
      chapter: 'Foundations',
      title: 'Why 2.Nc3? The Vienna idea',
      summary:
        "The starting moves and the plan behind them. The knight goes to c3 first so the f-pawn stays free to push.",
      startMoves: [],
      steps: [
        {
          san: 'e4',
          side: 'w',
          prompt: 'Start by claiming the center. Which pawn move opens lines for both your queen and your light-squared bishop?',
          explain:
            '1.e4 grabs a central square and frees the queen and the f1 bishop. Everything in this course grows from this pawn.',
          highlights: ['e4'],
        },
        {
          san: 'e5',
          side: 'b',
          explain:
            "Black copies you. Now the fight is over the squares around e4 and e5. Black's e5 pawn is the target we'll aim at.",
        },
        {
          san: 'Nc3',
          side: 'w',
          prompt:
            "Most players attack e5 with Nf3 here. We have a different plan: protect e4 and keep the f-pawn free to move. Which knight move does both?",
          explain:
            "2.Nc3 is the Vienna. The knight defends e4, controls d5, and doesn't block the f-pawn. Next we want f2-f4 to attack e5 and open the f-file. Nf3 would put a knight right in front of that pawn.",
          wrong: {
            Nf3: "A perfectly good move, but it's a different opening. The knight on f3 blocks the f-pawn, and the f-pawn push is the heart of the Vienna.",
            f4: "That's the King's Gambit, which is sharp and theory-heavy. Playing Nc3 first means e4 is already defended before the f-pawn goes.",
          },
          arrows: [
            { from: 'c3', to: 'e4', color: 'green' },
            { from: 'c3', to: 'd5', color: 'green' },
            { from: 'f2', to: 'f4', color: 'blue' },
          ],
        },
        {
          san: 'Nf6',
          side: 'b',
          explain:
            "Black's most popular reply. The knight develops and hits e4. Your c3 knight already defends it, so nothing is hanging.",
          arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        },
        {
          san: 'f4',
          side: 'w',
          prompt:
            "Black's knight eyes e4, but your c3 knight has it covered. Time for the pawn move this whole opening is built around.",
          explain:
            "3.f4 is the Vienna Gambit. It attacks e5. If Black ignores it, fxe5 kicks the f6 knight away. One warning for the rest of the course: with the f-pawn gone, the e1-h4 diagonal to your king is open. Watch for ...Qh4+. Nf3 is usually the fix.",
          wrong: {
            Bc4: "A good move and a real opening (the Bishop's Vienna), but it allows 3...Nxe4!? and some very tricky lines. With f4 we keep the play on our terms.",
            Nf3: "Solid, but that's the Four Knights setup and it blocks the f-pawn. It's not our plan.",
          },
          arrows: [
            { from: 'f4', to: 'e5', color: 'red' },
            { from: 'd8', to: 'h4', color: 'yellow' },
          ],
        },
      ],
      takeaways: [
        '2.Nc3 protects e4 and keeps the f-pawn free. That is the whole point of the Vienna.',
        'f2-f4 attacks e5. Taking on e5 kicks the f6 knight and opens the f-file.',
        'Once the f-pawn moves, ...Qh4+ is possible. Nf3 covers h4.',
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 2: Vienna Gambit, 3...d5
    // ------------------------------------------------------------------
    {
      id: 'gambit-d5-main',
      chapter: 'Vienna Gambit: 3...d5',
      title: 'The main line: 5...Be7',
      summary:
        "Black's best answer is to hit back in the center. You get the e5 wedge, a big center with d4, and Bd3 to challenge Black's e4 knight.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
      steps: [
        {
          san: 'd5',
          side: 'b',
          explain:
            "The principled reply. Instead of grabbing f4, Black strikes in the center. Hitting back in the middle is the classic answer to a flank attack.",
          arrows: [{ from: 'd5', to: 'e4', color: 'red' }],
        },
        {
          san: 'fxe5',
          side: 'w',
          prompt:
            "Black is attacking e4, and your f-pawn is attacking e5. Which capture gains space and hits Black's knight?",
          explain:
            "4.fxe5 takes a pawn and attacks the f6 knight. The pawn on e5 is your e5 wedge: it takes f6 and d6 away from Black's pieces and cramps his kingside.",
          wrong: {
            exd5: "4.exd5 is also played, but fxe5 is the main line. It gains space with tempo on the knight and sets up the e5 wedge.",
          },
          arrows: [{ from: 'e5', to: 'f6', color: 'red' }],
          highlights: ['e5'],
        },
        {
          san: 'Nxe4',
          side: 'b',
          explain:
            "The knight jumps to a great central square where the d5 pawn defends it. Material is level. Now the game is about whether this knight stays or goes.",
          highlights: ['e4'],
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt:
            "The e4 knight is strong, but nothing of yours is hanging. Before you chase it, what's the most useful developing move? Remember the e1-h4 diagonal.",
          explain:
            "5.Nf3 develops, defends the e5 wedge, and covers h4, so ...Qh4+ never comes. Next we'll build the center with d4 and challenge the knight with Bd3.",
          wrong: {
            Nxe4: "After 5...dxe4 you've traded your best central defender, and Black's pawn on e4 cramps you. Black gets an easy game.",
            d3: "Too early. 5...Nxc3 6.bxc3 d4! hits c3 before you've developed. Get your pieces out first.",
          },
          arrows: [
            { from: 'f3', to: 'h4', color: 'green' },
            { from: 'f3', to: 'e5', color: 'green' },
          ],
        },
        {
          san: 'Be7',
          side: 'b',
          explain:
            "The solid main line. Black gets ready to castle. Other 5th moves (...Bc5, ...Nc6, ...Bg4) each get their own lesson.",
        },
        {
          san: 'd4',
          side: 'w',
          prompt: "Black is about to castle. Build your center and give the e5 wedge some support.",
          explain:
            "6.d4 grabs space, makes e5 rock solid, and opens the c1 bishop. You now have two pawns in the center against Black's one.",
          arrows: [{ from: 'd4', to: 'e5', color: 'green' }],
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black tucks his king away. Now his only active piece is the e4 knight.',
        },
        {
          san: 'Bd3',
          side: 'w',
          prompt:
            "The e4 knight is Black's best piece. Develop a piece that adds a second attacker to it.",
          explain:
            "7.Bd3 develops and attacks e4 twice (Nc3 and Bd3). Only the d5 pawn defends it. Black has to support the knight or trade it.",
          arrows: [
            { from: 'd3', to: 'e4', color: 'red' },
            { from: 'c3', to: 'e4', color: 'red' },
          ],
        },
        {
          san: 'f5',
          side: 'b',
          explain:
            "Black props up the knight with the f-pawn. If you let that stand, the knight on e4 stays forever.",
          arrows: [{ from: 'f5', to: 'e4', color: 'green' }],
        },
        {
          san: 'exf6',
          side: 'w',
          prompt: "Black's f-pawn just jumped two squares and landed next to your e5 pawn. There's a special capture available.",
          explain:
            "8.exf6, en passant! It removes the pawn that supports the knight and opens the f-file. You give up the e5 wedge, but the f-file and the shaky e4 knight are worth it.",
          arrows: [{ from: 'f1', to: 'f8', color: 'blue' }],
        },
        {
          san: 'Bxf6',
          side: 'b',
          explain: 'Black recaptures with the bishop and keeps the knight on e4 for now.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: "Your king is still in the center and the f-file just opened. One move fixes both.",
          explain:
            "9.O-O. The king is safe and the f1 rook already sits on the open f-file, aimed at f6. Next come Bf4 or Bg5, and the queen to e1 to join the kingside. The position is balanced and easy to play.",
          arrows: [{ from: 'f1', to: 'f6', color: 'blue' }],
        },
      ],
      takeaways: [
        'Against 3...d5, take on e5 (4.fxe5) and develop with 5.Nf3, which covers ...Qh4+.',
        'Build the center with d4, then attack the e4 knight with Bd3.',
        'If Black props the knight up with ...f5, exf6 en passant opens the f-file for your rook.',
        "If Black trades with ...Nxc3, take back with the b-pawn: bxc3 supports d4 and opens the b-file.",
      ],
    },
    {
      id: 'gambit-d5-bc5',
      chapter: 'Vienna Gambit: 3...d5',
      title: '5...Bc5: gain a tempo with d4',
      summary:
        "Black's bishop eyes g1 to stop you castling. You kick it with d4 and answer the pin with Bd2.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3'],
      steps: [
        {
          san: 'Bc5',
          side: 'b',
          explain:
            "An active move. The bishop points at g1, so you can't castle kingside while it's there. It also eyes the f2 square.",
          arrows: [{ from: 'c5', to: 'g1', color: 'red' }],
        },
        {
          san: 'd4',
          side: 'w',
          prompt: "Black's bishop is stopping you from castling. Can you build your center and hit the bishop at the same time?",
          explain:
            "6.d4 grabs the center and attacks the bishop. That's a tempo: you develop your position while Black spends a move running away.",
          arrows: [{ from: 'd4', to: 'c5', color: 'red' }],
        },
        {
          san: 'Bb4',
          side: 'b',
          explain:
            "The bishop hops to b4 and pins your c3 knight. That knight is the piece fighting Black's strong e4 knight.",
          arrows: [{ from: 'b4', to: 'e1', color: 'red' }],
        },
        {
          san: 'Bd2',
          side: 'w',
          prompt: 'Your c3 knight is pinned to your king. Break the pin with a developing move.',
          explain:
            "7.Bd2 develops and breaks the pin. If the c3 knight gets taken, you have another piece covering it.",
          wrong: {
            Qd3: 'The queen comes out early and blocks your f1 bishop. Bd2 is simple development that solves the pin.',
          },
        },
        {
          san: 'Bxc3',
          side: 'b',
          explain: "Black gives up his bishop to damage your pawns. In return, you get the two bishops.",
        },
        {
          san: 'bxc3',
          side: 'w',
          prompt: 'Recapture. Which way should a pawn capture, toward the center or away from it?',
          explain:
            "8.bxc3 captures toward the center. The c3 pawn supports d4, and the b-file opens for a rook. Having the two bishops is a long-term plus.",
          highlights: ['c3', 'd4'],
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles. His e4 knight is still his best piece.',
        },
        {
          san: 'Bd3',
          side: 'w',
          prompt: "Same plan as in the main line: develop a piece that challenges the e4 knight.",
          explain:
            "9.Bd3 develops and attacks e4, and you're ready to castle. You're comfortable: a solid center, two bishops, and the f-file waiting.",
          arrows: [{ from: 'd3', to: 'e4', color: 'red' }],
        },
      ],
      takeaways: [
        'A bishop on c5 stops you castling. Hit it with a tempo move (here d4).',
        'Answer a pin on c3 with Bd2. It develops and unpins.',
        'After ...Bxc3 bxc3 you have the two bishops and a solid d4 pawn.',
      ],
    },
    {
      id: 'gambit-d5-nc6',
      chapter: 'Vienna Gambit: 3...d5',
      title: '5...Nc6: pin, castle, then kick with d3',
      summary:
        'Pin the c6 knight with Bb5, castle, and only then challenge the e4 knight with d3.',
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3'],
      steps: [
        {
          san: 'Nc6',
          side: 'b',
          explain:
            "Black develops and attacks your e5 wedge. The c6 knight is also the piece that will support ...d4 later.",
          arrows: [{ from: 'c6', to: 'e5', color: 'red' }],
        },
        {
          san: 'Bb5',
          side: 'w',
          prompt: "Black's c6 knight is attacking your e5 pawn. Develop a piece that puts pressure on that knight.",
          explain:
            "6.Bb5 pins the c6 knight to Black's king. A pinned knight can't move at all, so e5 is safe. It also clears f1, so you can castle next move.",
          arrows: [{ from: 'b5', to: 'c6', color: 'red' }],
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black gets ready to castle.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'Your bishop and knight are out. What comes first now: attacking, or safety?',
          explain:
            "7.O-O. The king is safe and the rook lands on the f-file, right behind where your f-pawn used to be. Now you can start pushing Black around.",
          arrows: [{ from: 'f1', to: 'f7', color: 'blue' }],
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Both sides are castled. Time to deal with the e4 knight.',
        },
        {
          san: 'd3',
          side: 'w',
          prompt: "You're castled and developed. Challenge the e4 knight with a pawn.",
          explain:
            "8.d3 kicks the knight. On move 5 this was premature (...Nxc3 and ...d4 hit you before you were ready). Now your king is safe and your pieces are out, so it's the right moment.",
          arrows: [{ from: 'd3', to: 'e4', color: 'red' }],
        },
        {
          san: 'Nxc3',
          side: 'b',
          explain: "Black trades rather than retreat.",
        },
        {
          san: 'bxc3',
          side: 'w',
          prompt: 'Recapture toward the center.',
          explain:
            "9.bxc3 covers d4 and opens the b-file. Your plans: Bxc6 to double Black's pawns when it suits you, and pressure on the f-file supported by the e5 wedge.",
        },
      ],
      takeaways: [
        'Bb5 pins the c6 knight so it cannot win your e5 pawn.',
        'Kick the e4 knight with d3 only after you have castled. Timing matters.',
        'The rook on f1 plus the e5 wedge is your kingside plan.',
      ],
    },
    {
      id: 'gambit-d5-bg4',
      chapter: 'Vienna Gambit: 3...d5',
      title: '5...Bg4: unpin with Qe2',
      summary:
        "Black pins your f3 knight. Qe2 steps out of the pin and threatens the e4 knight, and you head for queenside castling.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3'],
      steps: [
        {
          san: 'Bg4',
          side: 'b',
          explain:
            "Black pins the f3 knight to your queen. That knight guards e5, so Black hopes to win the e5 wedge later.",
          arrows: [{ from: 'g4', to: 'd1', color: 'red' }],
        },
        {
          san: 'Qe2',
          side: 'w',
          prompt:
            "Your knight is pinned to your queen, and Black's e4 knight is sitting pretty. Find one queen move that steps out of the pin and adds pressure on e4.",
          explain:
            "6.Qe2! The queen leaves the pin and lines up on the e-file. Now you threaten Nxe4 dxe4 Qxe4, winning a pawn, because nothing defends the e4 pawn once d5 has recaptured there. The queen also guards e5.",
          arrows: [
            { from: 'e2', to: 'e4', color: 'red' },
            { from: 'c3', to: 'e4', color: 'red' },
          ],
        },
        {
          san: 'Nxc3',
          side: 'b',
          explain: "Black trades the knight before it gets lost.",
        },
        {
          san: 'dxc3',
          side: 'w',
          prompt: 'Recapture on c3. One of the two captures opens a diagonal for your c1 bishop and a file for your rook.',
          explain:
            "7.dxc3 frees the c1 bishop for Bf4 or Be3 and opens the d-file. Your plan is to castle queenside, with the rook landing on d1 opposite d5.",
          arrows: [{ from: 'c1', to: 'f4', color: 'blue' }],
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black develops and eyes the e5 wedge again.',
        },
        {
          san: 'Bf4',
          side: 'w',
          prompt: 'Develop the bishop you just freed so that it also protects e5.',
          explain:
            "8.Bf4 develops and defends e5. Now e5 has three defenders: Nf3, Bf4 and Qe2.",
          arrows: [{ from: 'f4', to: 'e5', color: 'green' }],
        },
        {
          san: 'Qd7',
          side: 'b',
          explain: "Black connects his pieces and prepares to castle queenside himself.",
        },
        {
          san: 'O-O-O',
          side: 'w',
          prompt: 'Your queen and dark bishop are out and the d-file is open. Which side should your king go to?',
          explain:
            "9.O-O-O. In one move your king is safe and your rook is on the d-file pressing d5. Kingside castling would still need your f1 bishop to move first. The position is about equal, and your pieces are the more active.",
          arrows: [{ from: 'd1', to: 'd5', color: 'blue' }],
        },
      ],
      takeaways: [
        'Against a pin on f3, Qe2 unpins and hits the e4 knight.',
        'Capture with dxc3 when it frees your c1 bishop and the d-file.',
        'Queenside castling fits when your queen and dark bishop are already developed.',
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 3: Vienna Gambit, 3...exf4
    // ------------------------------------------------------------------
    {
      id: 'gambit-exf4-ng8',
      chapter: 'Vienna Gambit: 3...exf4',
      title: '3...exf4 4.e5 Ng8: Nf3 first, then d4',
      summary:
        "Black grabs the pawn and gets kicked. You get space with e5, stop ...Qh4+ with Nf3, and win the pawn back.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
      steps: [
        {
          san: 'exf4',
          side: 'b',
          explain: "Black takes the gambit pawn. Now his only developed piece, the f6 knight, is in your sights.",
        },
        {
          san: 'e5',
          side: 'w',
          prompt: "Black's f6 knight is his only developed piece. Can you take away its home with a tempo?",
          explain:
            "4.e5! attacks the knight. This is the e5 wedge again: Black's knight loses f6, its best square.",
          wrong: {
            Nf3: "Natural, but Black answers ...d5 and gets a comfortable position with an extra pawn. Kick the knight first.",
          },
          arrows: [{ from: 'e5', to: 'f6', color: 'red' }],
        },
        {
          san: 'Ng8',
          side: 'b',
          explain:
            "Back home. It looks silly, but it's Black's best. Other knight moves lose material (see the trap lessons).",
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: "Black's queen would love to check you from h4. Develop in a way that makes that impossible.",
          explain:
            "5.Nf3 develops, covers h4, and supports e5. Get used to this move order: Nf3 first, d4 second.",
          wrong: {
            d4: "5.d4? Qh4+! 6.Ke2 and your king is stuck in the middle, unable to castle. This is the classic pitfall in the gambit. Nf3 first.",
            Qf3: "The queen is in the knight's way, and Black can harass it. Nf3 develops and stops ...Qh4+.",
          },
          arrows: [{ from: 'f3', to: 'h4', color: 'green' }],
        },
        {
          san: 'd6',
          side: 'b',
          explain: 'Black attacks the e5 wedge right away. Its job is cramping his position.',
          arrows: [{ from: 'd6', to: 'e5', color: 'red' }],
        },
        {
          san: 'd4',
          side: 'w',
          prompt: 'Black is attacking e5. Support it and take the center.',
          explain:
            "6.d4. Now h4 is covered, so this is safe. It builds the center and opens the c1 bishop, which wants to recapture the f4 pawn.",
          arrows: [{ from: 'c1', to: 'f4', color: 'blue' }],
        },
        {
          san: 'dxe5',
          side: 'b',
          explain: 'Black takes on e5.',
        },
        {
          san: 'Qe2',
          side: 'w',
          prompt:
            "If you recapture with the d-pawn, the queens come off. Is there a queen move that keeps the queens and puts pressure on the e-file?",
          explain:
            "7.Qe2! Your queen and Black's king are on the same file, and the e5 pawn sits between them. That pawn is pinned: ...exd4 would be illegal. You'll take it back next move.",
          arrows: [
            { from: 'e2', to: 'e8', color: 'red' },
          ],
          highlights: ['e5'],
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black blocks the e-file with the bishop.',
        },
        {
          san: 'Qxe5',
          side: 'w',
          prompt: 'The e5 pawn is no longer pinned, but is anything defending it?',
          explain:
            "8.Qxe5 wins the pawn back and puts your queen in the center. Next you'll pick up the f4 pawn too.",
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: 'Black finally develops the knight.',
        },
        {
          san: 'Bxf4',
          side: 'w',
          prompt: 'Count the material. Black is still a pawn up. Win it back while developing.',
          explain:
            "9.Bxf4. Material is level, and you're ahead in development with an open center.",
        },
        {
          san: 'c6',
          side: 'b',
          explain: "Black covers b5 and d5 so your knight and bishop can't use them to hit c7.",
        },
        {
          san: 'O-O-O',
          side: 'w',
          prompt: 'Your queen and bishop are developed and the d-file is open. Which side can your king get to in one move?',
          explain:
            "10.O-O-O. Your king is safe in one move and the rook lands on the open d-file. Kingside castling would need your f1 bishop to move first. Next: Bd3 and Rhe1 to put everything in the middle.",
          arrows: [{ from: 'd1', to: 'd8', color: 'blue' }],
        },
      ],
      takeaways: [
        'Against 3...exf4, push 4.e5 to kick the knight. That is the e5 wedge.',
        'Play Nf3 before d4. Otherwise ...Qh4+ catches your king in the center.',
        'Qe2 pins a black pawn on e5 against the king, and you win the pawn back.',
        'Bxf4 regains the gambit pawn. Castle queenside when your queen and dark bishop are already out.',
        'If Black plays 5...d5 or 5...Nc6 instead of ...d6, same recipe: d4, then Bxf4.',
      ],
    },
    {
      id: 'trap-qe7',
      chapter: 'Vienna Gambit: 3...exf4',
      title: 'Trap: 4...Qe7 and the Nd5 jump',
      summary:
        "Black's queen on e7 looks like it wins e5. Qe2 stops that, and if Black isn't careful, Nd5 wins the queen.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'e5'],
      steps: [
        {
          san: 'Qe7',
          side: 'b',
          explain:
            "A common amateur move. The queen x-rays e5 through the f6 knight. Black's idea: the knight moves away with a threat, and the queen takes e5 with check.",
          arrows: [{ from: 'e7', to: 'e5', color: 'red' }],
        },
        {
          san: 'Qe2',
          side: 'w',
          prompt:
            "Black's queen is aiming at e5 through his own knight. Defend e5 so that the knight has nowhere good to go.",
          explain:
            "5.Qe2! Your queen defends e5 and faces Black's queen on the e-file. Look at the knight's squares: ...Nd5?? Nxd5, and ...Ng4?? or ...Nh5?? lose to the queen on e2, which now sees g4 and h5. Black has to retreat to g8.",
          wrong: {
            Nf3: "Black answers ...d6 and the x-ray on e5 starts to matter. The game is about equal. Qe2 shuts the idea down and keeps you clearly better.",
          },
          arrows: [
            { from: 'e2', to: 'h5', color: 'green' },
            { from: 'e2', to: 'e5', color: 'green' },
          ],
        },
        {
          san: 'Ng8',
          side: 'b',
          explain:
            "The only safe square. Now look at Black's position: the queen blocks the f8 bishop, and nothing is developed.",
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: "Black's pieces are all stuck. Develop, guard e5, and cover h4.",
          explain:
            "6.Nf3 develops, protects e5, and covers h4. You're clearly better already. Now watch what happens when Black tries to break open the center too fast.",
        },
        {
          san: 'd6',
          side: 'b',
          explain:
            "Looks natural: attack the e5 wedge. But Black's queen and king are still on the e-file, facing your queen.",
        },
        {
          san: 'Nd5',
          side: 'w',
          prompt:
            "Black's queen on e7 is lined up with his king, and your queen is at the other end of the e-file. Which knight jump attacks that queen?",
          explain:
            "7.Nd5! hits the queen and c7. If the queen steps away, you have exd6+ (a discovered check from your queen on e2) or Nxc7+, a fork, and Black's position falls apart. Black has no good escape.",
          arrows: [
            { from: 'd5', to: 'e7', color: 'red' },
            { from: 'd5', to: 'c7', color: 'red' },
            { from: 'e2', to: 'e8', color: 'yellow' },
          ],
        },
        {
          san: 'dxe5',
          side: 'b',
          explain: "Black grabs a pawn, accepting that the queen is lost.",
        },
        {
          san: 'Nxe7',
          side: 'w',
          prompt: 'Collect.',
          explain: '8.Nxe7 wins the queen for a knight.',
        },
        {
          san: 'Bxe7',
          side: 'b',
          explain: "Black recaptures. You've traded a knight for his queen. Black has two extra pawns for now, but a queen is worth far more.",
        },
        {
          san: 'd4',
          side: 'w',
          prompt: "You're up a queen for a knight. Keep it simple: open lines for your pieces.",
          explain:
            "9.d4 opens the c1 bishop, hits e5, and gets ready to win the f4 pawn. When you're way up, develop and trade.",
        },
      ],
      takeaways: [
        'Against 4...Qe7, play 5.Qe2: it defends e5 and makes every knight move except ...Ng8 lose material.',
        'Queen and king on the same file as your queen means Nd5 and a discovered check are in the air.',
        "With f- and e-pawns gone, the e2 queen sees g4 and h5. Loose knights there just hang.",
      ],
    },
    {
      id: 'trap-ng4',
      chapter: 'Vienna Gambit: 3...exf4',
      title: 'Trap: 4...Ng4? and the d1-h5 diagonal',
      summary:
        "After e5, Black's knight looks active on g4 or h5. It isn't: your queen has a clear diagonal to both squares.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'e5'],
      steps: [
        {
          san: 'Ng4',
          side: 'b',
          explain:
            "Looks active: the knight hits e5 and eyes f2. But check the diagonal from your queen.",
        },
        {
          san: 'Qxg4',
          side: 'w',
          prompt: "Your e- and f-pawns have both left their squares. Trace a diagonal from your queen. Is anything loose on it?",
          explain:
            "5.Qxg4. The d1-h5 diagonal is wide open because e2 and f3 are empty. It's the same story after 4...Nh5?: 5.Qxh5. Ng8 is the only safe retreat.",
          arrows: [{ from: 'd1', to: 'h5', color: 'red' }],
        },
        {
          san: 'd5',
          side: 'b',
          explain: "Black opens the c8 bishop to attack your queen.",
          arrows: [{ from: 'c8', to: 'g4', color: 'red' }],
        },
        {
          san: 'Qxf4',
          side: 'w',
          prompt: "Your queen is attacked. Move it, and pick something up on the way.",
          explain:
            "6.Qxf4 dodges the bishop and wins back the gambit pawn. You're a full piece up.",
          wrong: {
            Qg3: "6.Qg3?? fxg3. The f4 pawn guards g3! Qxf4 dodges the attack and eats that pawn.",
          },
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black develops and hopes for activity.',
        },
        {
          san: 'd4',
          side: 'w',
          prompt: "You're a piece up. Support your e5 pawn and open your other bishop.",
          explain:
            "7.d4 supports e5 and opens the c1 bishop. When you're ahead, solid development beats hunting for more.",
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: 'Develop your last knight to its best square.',
          explain:
            "8.Nf3 develops and guards e5 and h4. Next Bd3 and O-O. Up a piece with a healthy center, you're winning.",
        },
      ],
      takeaways: [
        'After f4 and e5, the d1-h5 diagonal is open. Knights on g4 or h5 hang to your queen.',
        'Grab material with tempo when you can (Qxf4 dodges and takes).',
        "Ahead in material? Develop, castle, trade. Don't get fancy.",
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 4: Vienna Gambit, other third moves
    // ------------------------------------------------------------------
    {
      id: 'gambit-d6-nc6',
      chapter: 'Vienna Gambit: other 3rd moves',
      title: '3...d6 4.Nf3 Nc6: pressure the defender',
      summary:
        "Black holds e5 with a pawn. You develop, hit the defender with Bb5, and once ...exf4 comes, the f-file opens for you.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
      steps: [
        {
          san: 'd6',
          side: 'b',
          explain: "Solid. Black defends e5 with a pawn and keeps his structure.",
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: 'e5 is defended by a pawn now. Instead of pushing, develop a piece that adds pressure to e5.',
          explain:
            "4.Nf3 develops, attacks e5 a second time, and covers h4 against ...Qh4+.",
          arrows: [{ from: 'f3', to: 'e5', color: 'red' }],
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black adds a defender to e5.',
        },
        {
          san: 'Bb5',
          side: 'w',
          prompt: 'The c6 knight is guarding e5. Put pressure on that guard while developing.',
          explain:
            "5.Bb5 pins the defender. If it ever disappears (Bxc6), e5 gets weaker. It also clears f1 so you can castle.",
          arrows: [{ from: 'b5', to: 'c6', color: 'red' }],
        },
        {
          san: 'Bd7',
          side: 'b',
          explain: 'Black breaks the pin.',
        },
        {
          san: 'd3',
          side: 'w',
          prompt: "Black's f6 knight is eyeing e4. Make e4 solid and open your c1 bishop at the same time.",
          explain:
            "6.d3 cements e4 and opens the c1 bishop toward f4 and g5.",
        },
        {
          san: 'exf4',
          side: 'b',
          explain:
            "Black releases the tension. That opens the f-file, and you're the one with a rook about to land there.",
        },
        {
          san: 'Bxf4',
          side: 'w',
          prompt: 'Recapture with development.',
          explain: "7.Bxf4 regains the pawn and develops. The f-file is half-open for you.",
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black prepares to castle.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'Your rook is still on h1, and there is a half-open file waiting for it.',
          explain:
            "8.O-O. The king is safe and the rook goes straight onto the f-file, aimed at f6 and f7.",
          arrows: [{ from: 'f1', to: 'f6', color: 'blue' }],
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles too.',
        },
        {
          san: 'Qe1',
          side: 'w',
          prompt: 'This is a classic Vienna queen maneuver. Where can your queen go so it can swing to the kingside next?',
          explain:
            "9.Qe1, heading for g3 or h4. The queen joins the rook and the f4 bishop on the kingside. Qe1-g3 and Qh4 are attacking ideas you'll use again and again.",
          arrows: [
            { from: 'e1', to: 'g3', color: 'blue' },
            { from: 'e1', to: 'h4', color: 'blue' },
          ],
        },
      ],
      takeaways: [
        'Against 3...d6, play 4.Nf3: it develops, hits e5, and covers h4.',
        'Bb5 pressures the c6 knight that defends e5.',
        'When Black plays ...exf4, recapture with the bishop and put a rook on the f-file.',
        'Qe1 to g3 or h4 is the Vienna queen lift.',
        'If Black plays 4...Be7 instead, d4 is a good, natural answer: take the center.',
      ],
    },
    {
      id: 'gambit-d6-exf4',
      chapter: 'Vienna Gambit: other 3rd moves',
      title: '3...d6 4.Nf3 exf4: take the center',
      summary:
        "When Black gives up e5 to grab f4, d4 gives you the whole center, and the f4 pawn falls.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd6', 'Nf3'],
      steps: [
        {
          san: 'exf4',
          side: 'b',
          explain: "Black grabs the pawn, giving up his foothold on e5.",
        },
        {
          san: 'd4',
          side: 'w',
          prompt: "Black's e-pawn is gone from the center. Take the center, and open a bishop that's aiming at f4.",
          explain:
            "5.d4. Two pawns in the center against none, and the c1 bishop now hits f4.",
          arrows: [{ from: 'c1', to: 'f4', color: 'red' }],
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black develops instead of trying to hold the pawn.',
        },
        {
          san: 'Bxf4',
          side: 'w',
          prompt: 'Win back your pawn.',
          explain: "6.Bxf4. Material is level, and you have the better center.",
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'Bd3',
          side: 'w',
          prompt: 'Develop a piece that protects e4 and points at Black\'s king.',
          explain:
            "7.Bd3 defends e4, aims at h7, and clears the way to castle.",
          arrows: [{ from: 'd3', to: 'h7', color: 'blue' }],
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black develops and eyes d4.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'Your center is strong. Get the king safe and put a rook on the f-file.',
          explain:
            "8.O-O. King safe, rook on the half-open f-file, and a broad center. Plans: Qe1 or Qd2, and e4-e5 at the right moment to kick the f6 knight.",
        },
      ],
      takeaways: [
        'If Black gives up e5 with ...exf4, take the center with d4.',
        'The c1 bishop wins the f4 pawn back.',
        'A pawn on e4 plus a rook on f1 make the e5 push a strong idea later.',
      ],
    },
    {
      id: 'trap-bc5-gambit',
      chapter: 'Vienna Gambit: other 3rd moves',
      title: 'Trap: 3...Bc5? 4.fxe5!',
      summary:
        "Developing the bishop ignores your f-pawn. After fxe5 the f6 knight has no good square, and Black's counter-trick comes up a piece short.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
      steps: [
        {
          san: 'Bc5',
          side: 'b',
          explain:
            "A natural developing move, aiming at g1. But it ignores the attack on e5.",
        },
        {
          san: 'fxe5',
          side: 'w',
          prompt: "Black ignored your f-pawn. What does it capture, and where can Black's knight go afterward?",
          explain:
            "4.fxe5! takes a pawn and kicks the knight. ...Ng4 and ...Nh5 run into your queen on the d1-h5 diagonal, and ...Ng8 is passive. So Black goes for a trick.",
          arrows: [{ from: 'e5', to: 'f6', color: 'red' }],
        },
        {
          san: 'Nxe4',
          side: 'b',
          explain: "Black's idea: after Nxe4, he hopes ...Qh4+ or ...Bxg1 wins the material back.",
        },
        {
          san: 'Nxe4',
          side: 'w',
          prompt: "Black's knight just took your pawn. It's a trick, but count it out: can you simply take?",
          explain: "5.Nxe4. Take the free piece. Now let's see Black's follow-up.",
        },
        {
          san: 'Qh4+',
          side: 'b',
          explain: "The check down the open e1-h4 diagonal. This is what Black was counting on.",
          arrows: [{ from: 'h4', to: 'e1', color: 'red' }],
        },
        {
          san: 'Ng3',
          side: 'w',
          prompt: 'Block the check, but make sure your e4 knight is not left hanging to the queen.',
          explain:
            "6.Ng3 blocks with the knight that was under attack, and the h2 pawn defends it. You keep the extra piece.",
          wrong: {
            g3: "6.g3? Qxe4+ and Black wins the knight back with check. The e4 knight was loose.",
            Ke2: "6.Ke2?? Qxe4+ and your king is caught in the open with Black's pieces streaming in. Never walk into the center like this.",
          },
          arrows: [{ from: 'h2', to: 'g3', color: 'green' }],
        },
        {
          san: 'Bxg1',
          side: 'b',
          explain: 'Black removes a defender.',
        },
        {
          san: 'Rxg1',
          side: 'w',
          prompt: 'Recapture.',
          explain:
            "7.Rxg1. You're up a full piece. Your king lost the right to castle, but Black has very little attacking force. Next: d4 and Qf3, and develop.",
        },
      ],
      takeaways: [
        'If Black ignores f4 with a developing move like ...Bc5, take on e5 and kick the knight.',
        'Before you capture, check what the opponent hopes to win back, here the loose knight on e4.',
        'Block checks with a piece that is defended.',
      ],
    },
    {
      id: 'punish-nc6-gambit',
      chapter: 'Vienna Gambit: other 3rd moves',
      title: '3...Nc6?! loses the center',
      summary:
        "The knight defends e5, but after fxe5 Nxe5 d4 you win time on Black's knights and grab the whole center.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
      steps: [
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Develops and defends e5, but the knight is easy to chase.',
        },
        {
          san: 'fxe5',
          side: 'w',
          prompt: "e5 is defended by a knight. Take anyway, and think about what your pawns can do to that knight after it recaptures.",
          explain:
            "4.fxe5. Black recaptures with the knight, and then your pawns chase it.",
        },
        {
          san: 'Nxe5',
          side: 'b',
          explain: 'The knight lands in front of your pawns.',
        },
        {
          san: 'd4',
          side: 'w',
          prompt: 'The e5 knight is sitting right in front of your pawns. Kick it and grab the center.',
          explain:
            "5.d4 hits the knight with tempo and takes the center.",
          arrows: [{ from: 'd4', to: 'e5', color: 'red' }],
        },
        {
          san: 'Ng6',
          side: 'b',
          explain: 'The knight retreats.',
        },
        {
          san: 'e5',
          side: 'w',
          prompt: 'And the other knight?',
          explain:
            "6.e5 kicks the f6 knight with another tempo and builds the e5 wedge. Black's knights are being pushed backward.",
          arrows: [{ from: 'e5', to: 'f6', color: 'red' }],
        },
        {
          san: 'Ng8',
          side: 'b',
          explain: "Back home. Black has spent four moves on knights and has nothing to show for it.",
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: 'Develop, and remember the diagonal to your king.',
          explain:
            "7.Nf3 supports d4 and e5 and covers h4. Next Bd3 or Bc4 and castle. A big space advantage and easy development.",
        },
      ],
      takeaways: [
        'When a black knight recaptures in front of your pawns, kick it with tempo.',
        'Each tempo you gain is a free developing move.',
        'A center of pawns on d4 and e5 cramps Black. Develop behind it.',
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 5: 2...Nc6, 3.Bc4
    // ------------------------------------------------------------------
    {
      id: 'nc6-bc4-setup',
      chapter: '2...Nc6: the Bc4 system',
      title: '3.Bc4 Nf6 4.d3: secure e4, then f4',
      summary:
        "Against 2...Nc6 we play Bc4 and d3 first, then f4. Pushing f4 too early loses to a fork trick.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nc6'],
      steps: [
        {
          san: 'Bc4',
          side: 'w',
          prompt: "Black's knight defends e5. Develop a bishop that aims at Black's weakest square, the one only his king protects.",
          explain:
            "3.Bc4 targets f7. That's the Bc4/f7 pressure, which shows up in every line of this chapter. Why not 3.f4 here? After 3...exf4 the play gets very sharp (4.d4 Qh4+ or 4.Nf3 g5). We'll push f4 later, when it's safe.",
          wrong: {
            f4: "3.f4 is a real gambit, but after 3...exf4 you're in sharp territory: 4.d4 Qh4+ walks your king, and 4.Nf3 g5 starts a pawn race. We keep f4 for later.",
          },
          arrows: [{ from: 'c4', to: 'f7', color: 'red' }],
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: 'Black develops and hits e4.',
          arrows: [{ from: 'f6', to: 'e4', color: 'red' }],
        },
        {
          san: 'd3',
          side: 'w',
          prompt:
            "Black's knight attacks e4. Nc3 defends it... or does it? Think about what happens if you push f4 right now.",
          explain:
            "4.d3 protects e4 with a pawn and opens the c1 bishop. Now f4 is ready. A pawn on d3 makes e4 a rock.",
          wrong: {
            f4: "4.f4? Nxe4! 5.Nxe4 d5! The pawn forks your bishop and knight, and Black wins the piece back with a great center. This is the fork trick.",
            Nf3: "Playable, but it blocks your f-pawn. Black can also free his game with 4...Nxe4 5.Nxe4 d5, and the position is equal. That's the Italian Four Knights, not our setup.",
          },
          highlights: ['d3', 'e4'],
        },
        {
          san: 'Bc5',
          side: 'b',
          explain:
            "Black's bishop mirrors yours. It eyes f2 and controls g1, so you can't castle kingside while it's there.",
          arrows: [{ from: 'c5', to: 'g1', color: 'red' }],
        },
        {
          san: 'f4',
          side: 'w',
          prompt: "Now e4 is protected by a pawn. Time for the Vienna's signature move.",
          explain:
            "5.f4. You attack e5 and prepare the f-file. Notice that 5...Ng4? just hangs the knight to Qxg4, since your queen sees g4 through e2 and f3.",
          arrows: [
            { from: 'f4', to: 'e5', color: 'red' },
            { from: 'd1', to: 'g4', color: 'yellow' },
          ],
        },
        {
          san: 'd6',
          side: 'b',
          explain: 'Black holds e5 with a pawn.',
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: 'Develop the last knight and cover h4.',
          explain:
            "6.Nf3 develops and covers h4. You still can't castle: g1 is controlled by the c5 bishop. The next lesson solves that.",
        },
      ],
      takeaways: [
        'Against 2...Nc6, play 3.Bc4: the Bc4/f7 pressure.',
        'Play d3 before f4, or ...Nxe4 and ...d5 (the fork trick) hits you.',
        'A black bishop on c5 stops you castling. You need a plan for it.',
        "If Black plays 4...Na5 to hunt your bishop, 5.Nge2 is fine: after ...Nxc4 dxc4 you control d5 and keep the f-pawn free.",
      ],
    },
    {
      id: 'nc6-bc4-bb4',
      chapter: '2...Nc6: the Bc4 system',
      title: '4...Bb4: switch to Nf3 and castle',
      summary:
        "When Black pins instead of eyeing g1, you can develop normally, castle quickly, and take the bishop pair.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Nf6', 'd3'],
      steps: [
        {
          san: 'Bb4',
          side: 'b',
          explain:
            "Black pins the c3 knight. With d3 in, e4 is still safe, so the pin is mostly annoying.",
          arrows: [{ from: 'b4', to: 'e1', color: 'red' }],
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt:
            "Black's bishop left the a7-g1 diagonal, so nothing is stopping you from castling. Get there fast.",
          explain:
            "5.Nf3 develops and prepares O-O. With your king still in the middle and the pin on, f4 can wait. Being flexible is part of the plan.",
        },
        {
          san: 'd6',
          side: 'b',
          explain: 'Black supports e5.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'Your king is in the center and g1 is not covered. What now?',
          explain:
            "6.O-O. King safe, and the pin on c3 no longer pins anything to the king.",
        },
        {
          san: 'Bxc3',
          side: 'b',
          explain: 'Black gives up the bishop to double your pawns.',
        },
        {
          san: 'bxc3',
          side: 'w',
          prompt: 'Recapture.',
          explain:
            "7.bxc3. You have the two bishops, an open b-file, and a pawn on c3 that supports a later d4. The doubled pawns are a small price.",
          highlights: ['c3'],
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'Bg5',
          side: 'w',
          prompt: "Black's f6 knight is his best defender, and it's sitting in front of his queen. Put pressure on it.",
          explain:
            "8.Bg5 pins the f6 knight to the queen. Plans next: h3, Re1, and the d4 break to open the center for your two bishops.",
          arrows: [{ from: 'g5', to: 'd8', color: 'red' }],
        },
      ],
      takeaways: [
        "When Black's bishop leaves the a7-g1 diagonal, castling short is easy. Do it.",
        "The f4 push isn't mandatory. Nf3 and O-O is a fine setup too.",
        'After ...Bxc3 bxc3, the two bishops and the d4 break are your long-term trumps.',
      ],
    },
    {
      id: 'nc6-bc4-bc5',
      chapter: '2...Nc6: the Bc4 system',
      title: '3...Bc5: trade the g1 bishop',
      summary:
        "Don't rush f4 into a bishop on c5. Play d3, trade the bishop with Na4, then Ne2, castle, and f4.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4'],
      steps: [
        {
          san: 'Bc5',
          side: 'b',
          explain:
            "Black's bishop mirrors yours and aims at g1 and f2.",
          arrows: [{ from: 'c5', to: 'g1', color: 'red' }],
        },
        {
          san: 'd3',
          side: 'w',
          prompt:
            "Both bishops are aimed at the enemy's f-pawn. Before pushing f4, think about the g1 square and the ...Qh4+ check.",
          explain:
            "4.d3 secures e4 and opens the c1 bishop. f4 waits until the c5 bishop is gone.",
          wrong: {
            f4: "4.f4? Bxg1! 5.Rxg1 Qh4+ and you're in trouble: 6.g3? Qxh2 hits your rook, and 6.Kf1 means you can never castle. With the bishop on c5, f4 comes later.",
          },
        },
        {
          san: 'd6',
          side: 'b',
          explain: 'Black supports e5 and opens his c8 bishop.',
        },
        {
          san: 'Na4',
          side: 'w',
          prompt:
            "Black's c5 bishop stops you castling and makes f4 risky. Can you offer to trade it off?",
          explain:
            "5.Na4 attacks the bishop. If it gets traded for your knight, g1 is free for castling and f4 is safe.",
          arrows: [{ from: 'a4', to: 'c5', color: 'red' }],
        },
        {
          san: 'Bb6',
          side: 'b',
          explain: 'Black keeps the bishop on the diagonal, but it can still be taken.',
        },
        {
          san: 'Nxb6',
          side: 'w',
          prompt: 'Finish the job.',
          explain:
            "6.Nxb6. The bishop that was stopping you from castling is gone.",
        },
        {
          san: 'axb6',
          side: 'b',
          explain: "Black recaptures toward the center and gets the a-file in return.",
        },
        {
          san: 'Ne2',
          side: 'w',
          prompt: 'Develop your other knight. Which square keeps your f-pawn free to move?',
          explain:
            "7.Ne2 develops without blocking the f-pawn. Next: castle, then f4.",
          highlights: ['f2'],
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: 'Black develops.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'g1 is no longer covered by a bishop.',
          explain: "8.O-O. The king is safe and the rook is ready for the f-file.",
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'f4',
          side: 'w',
          prompt: 'Everything is ready for the Vienna pawn push.',
          explain:
            "9.f4. With the c5 bishop gone and your king safe, the push carries no risk. If Black takes, Bxf4 or Nxf4 puts a piece on f4 and opens the f-file for your rook.",
          arrows: [
            { from: 'f4', to: 'e5', color: 'red' },
            { from: 'f1', to: 'f7', color: 'blue' },
          ],
        },
      ],
      takeaways: [
        'Never rush f4 into a bishop on c5. ...Bxg1 and ...Qh4+ punish it.',
        'Na4 trades off the c5 bishop. Then castling and f4 are safe.',
        "Ne2 develops without blocking the f-pawn.",
        "A sharper alternative to 4.d3 is 4.Qg4, hitting g7. It's a real line, but a lot to learn; d3 keeps things simple.",
      ],
    },
    {
      id: 'trap-legal',
      chapter: '2...Nc6: the Bc4 system',
      title: "Trap: Legal's Mate",
      summary:
        "Black pins your f3 knight to your queen and keeps the pin with ...Bh5. Nxe5! ignores the pin, and if Black takes your queen, it's mate.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4'],
      steps: [
        {
          san: 'd6',
          side: 'b',
          explain: 'A quiet move. Black supports e5.',
        },
        {
          san: 'Nf3',
          side: 'w',
          prompt: 'Black is playing quietly. Develop your kingside knight to its most natural square.',
          explain:
            "4.Nf3 develops and attacks e5. After ...d6, f4 is less urgent, and this sets up a famous trap.",
        },
        {
          san: 'Bg4',
          side: 'b',
          explain: 'Black pins your f3 knight to your queen.',
          arrows: [{ from: 'g4', to: 'd1', color: 'red' }],
        },
        {
          san: 'h3',
          side: 'w',
          prompt: 'Ask the bishop a question with a pawn.',
          explain:
            "5.h3 makes the bishop choose: trade on f3, which is fine for Black, or keep the pin with ...Bh5.",
        },
        {
          san: 'Bh5',
          side: 'b',
          explain: "Keeps the pin, and it's a mistake. Black should play ...Bxf3.",
        },
        {
          san: 'Nxe5',
          side: 'w',
          prompt:
            "Your f3 knight is pinned to your queen... but is the pin real? Look at f7, and at the d5 square next to Black's king.",
          explain:
            "6.Nxe5! ignores the pin. If 6...Bxd1, you have Bxf7+ Ke7 Nd5#. If 6...dxe5, 7.Qxh5 and you're a pawn up. Best is 6...Nxe5 7.Qxh5 Nxc4 8.Qb5+, which forks king and knight, and you're still a pawn up.",
          arrows: [
            { from: 'c4', to: 'f7', color: 'red' },
            { from: 'c3', to: 'd5', color: 'red' },
          ],
        },
        {
          san: 'Bxd1',
          side: 'b',
          explain: "The greedy capture. Black takes the queen.",
        },
        {
          san: 'Bxf7+',
          side: 'w',
          prompt: 'Your queen is gone. Look for checks.',
          explain:
            "7.Bxf7+. The Bc4/f7 pressure pays off. Black's king has one square: e7.",
        },
        {
          san: 'Ke7',
          side: 'b',
          explain: 'Forced.',
        },
        {
          san: 'Nd5#',
          side: 'w',
          prompt: 'Finish it with the knight that has been waiting on c3.',
          explain:
            "8.Nd5#. That's Legal's Mate. Black's own pieces block his king, and your three minor pieces cover every escape square.",
          highlights: ['e7', 'd5', 'f7', 'e5'],
        },
      ],
      takeaways: [
        "A pin on your knight against your queen is not absolute. If breaking it gives mate or wins material, break it.",
        'Bc4, Nc3 and a knight on e5 are the pieces behind Legal\'s Mate.',
        "Even if Black avoids the mate (6...Nxe5), you come out a pawn up.",
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 6: 2...Bc5
    // ------------------------------------------------------------------
    {
      id: 'bc5-fork-trick',
      chapter: '2...Bc5: punish the early bishop',
      title: '3.Nf3 Nc6 4.Nxe5! The fork trick',
      summary:
        "Against an early ...Bc5, a knight sacrifice on e5 followed by d4 forks bishop and knight. You get the material back, the two bishops, and the center.",
      startMoves: ['e4', 'e5', 'Nc3', 'Bc5'],
      steps: [
        {
          san: 'Nf3',
          side: 'w',
          prompt:
            "Black's bishop came out early and the e5 pawn is undefended. Develop with an attack.",
          explain:
            "3.Nf3 develops and attacks e5. With a bishop on c5 aiming at g1, f4 would make your king uncomfortable. Nf3 is simple and sound.",
          wrong: {
            f4: "Playable, but the c5 bishop controls g1, so you can't castle short and ...d6 holds everything. Nf3 is simpler.",
          },
          arrows: [{ from: 'f3', to: 'e5', color: 'red' }],
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black defends e5 with the knight. That looks natural, but now there is a tactic.',
        },
        {
          san: 'Nxe5',
          side: 'w',
          prompt:
            "e5 is defended by the knight. But Black's bishop on c5 is loose, and so will his knight be after it recaptures. Is there a pawn fork?",
          explain:
            "4.Nxe5! That's the fork trick. After 4...Nxe5 5.d4, the pawn attacks both the bishop and the knight, and you win a piece back. If 4...Bxf2+ 5.Kxf2 Nxe5 6.d4, your king is a little exposed, but you have the center and two bishops.",
          arrows: [{ from: 'd2', to: 'd4', color: 'blue' }],
        },
        {
          san: 'Nxe5',
          side: 'b',
          explain: 'Black takes the knight.',
        },
        {
          san: 'd4',
          side: 'w',
          prompt: 'Fork.',
          explain:
            "5.d4 attacks the c5 bishop and the e5 knight at once. Black can only save one of them.",
          arrows: [
            { from: 'd4', to: 'c5', color: 'red' },
            { from: 'd4', to: 'e5', color: 'red' },
          ],
        },
        {
          san: 'Bd6',
          side: 'b',
          explain: "Black's best: the bishop retreats and defends the knight.",
        },
        {
          san: 'dxe5',
          side: 'w',
          prompt: 'Win back your piece.',
          explain: '6.dxe5. Material is level again.',
        },
        {
          san: 'Bxe5',
          side: 'b',
          explain: 'Black takes back the pawn.',
        },
        {
          san: 'Bd3',
          side: 'w',
          prompt: 'Material is even. Compare the two sides: who has more central pawns, and who has more bishops?',
          explain:
            "7.Bd3. You have two bishops against bishop and knight, a pawn on e4 against none in the center, and easy development. Next: O-O and f4 to kick the e5 bishop with tempo.",
          arrows: [{ from: 'f2', to: 'f4', color: 'blue' }],
        },
      ],
      takeaways: [
        'An early ...Bc5 with a knight on e5 is a target for the fork trick: Nxe5 and d4.',
        'The two bishops plus a central pawn are a lasting edge.',
        'Against 3...Nf6, the same Nxe5 idea works: take e5 and answer threats on e4 with d4.',
      ],
    },
    {
      id: 'bc5-d6',
      chapter: '2...Bc5: punish the early bishop',
      title: '3...d6: trade it with Na4',
      summary:
        "When Black holds e5 with a pawn, use the same idea as in the Bc4 chapter: trade off the c5 bishop with Na4.",
      startMoves: ['e4', 'e5', 'Nc3', 'Bc5', 'Nf3'],
      steps: [
        {
          san: 'd6',
          side: 'b',
          explain: 'Solid. Black defends e5 with a pawn, so there is no fork trick.',
        },
        {
          san: 'Na4',
          side: 'w',
          prompt:
            "Black's c5 bishop is his best piece: it eyes f2 and stops you castling. Can a knight offer to trade it?",
          explain:
            "4.Na4 attacks the bishop. Trading it gives you the two bishops and frees g1. The knight on the rim looks odd, but it's only passing through.",
          arrows: [{ from: 'a4', to: 'c5', color: 'red' }],
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: "Black lets you trade and develops instead.",
        },
        {
          san: 'Nxc5',
          side: 'w',
          prompt: 'Take it.',
          explain: '5.Nxc5. You have the two bishops.',
        },
        {
          san: 'dxc5',
          side: 'b',
          explain: 'Black recaptures and opens the d-file.',
        },
        {
          san: 'd3',
          side: 'w',
          prompt: 'Your e4 pawn is attacked by the f6 knight. Defend it and open your dark-squared bishop.',
          explain:
            "6.d3 solidly defends e4 and opens the c1 bishop. Black has doubled c-pawns, you have the two bishops, and the position is solid for you.",
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black develops.',
        },
        {
          san: 'Be2',
          side: 'w',
          prompt: 'Develop your king\'s bishop to a safe square so you can castle.',
          explain: "7.Be2 is modest but solid. Castling is next.",
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'King safety.',
          explain:
            "8.O-O. A calm position where the two bishops are yours. Plans: c3, Be3, and the f4 break later after Nf3 moves (for example Nd2 or Ne1).",
        },
      ],
      takeaways: [
        'Na4 trades the c5 bishop for your knight and gives you the two bishops.',
        'Defend e4 with d3, then castle.',
        'The f4 break can still come later: reroute the f3 knight first.',
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 7: rare replies
    // ------------------------------------------------------------------
    {
      id: 'rare-d6',
      chapter: 'Rare replies',
      title: '2...d6: just take the center',
      summary:
        "A passive reply. 3.d4 grabs the center, and after ...exd4 Qxd4 your queen is safe in the middle.",
      startMoves: ['e4', 'e5', 'Nc3', 'd6'],
      steps: [
        {
          san: 'd4',
          side: 'w',
          prompt: "Black played a passive pawn move instead of developing a piece. Who gets to own the center?",
          explain:
            "3.d4 claims the center right away. Black can trade on d4 or allow you to push to d5 and gain space.",
          wrong: {
            f4: "Playable, but 3...exf4 4.Nf3 g5 gives Black a messy, King's Gambit-style position. d4 is cleaner.",
          },
          highlights: ['d4', 'e4'],
        },
        {
          san: 'exd4',
          side: 'b',
          explain: 'Black gives up the center.',
        },
        {
          san: 'Qxd4',
          side: 'w',
          prompt: "Recapture. Normally the queen shouldn't come out early, but can any black pawn kick her from here?",
          explain:
            "4.Qxd4. The queen is strong in the center, and no pawn can hit her. ...Nc6 will gain a tempo, but you have a good retreat square ready.",
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: 'Black develops and attacks e4.',
        },
        {
          san: 'Be3',
          side: 'w',
          prompt: 'Develop a piece that prepares a safe retreat for your queen and gets you closer to queenside castling.',
          explain:
            "5.Be3 develops and clears the way to castle queenside. When ...Nc6 hits the queen, she goes to d2, next to the bishop.",
        },
        {
          san: 'Nc6',
          side: 'b',
          explain: 'Black hits the queen with a tempo.',
          arrows: [{ from: 'c6', to: 'd4', color: 'red' }],
        },
        {
          san: 'Qd2',
          side: 'w',
          prompt: 'Your queen is attacked. Pick the square that fits your plan of castling queenside.',
          explain:
            "6.Qd2. The queen and bishop line up toward h6, and O-O-O is one move away.",
        },
        {
          san: 'Be7',
          side: 'b',
          explain: 'Black prepares to castle kingside.',
        },
        {
          san: 'O-O-O',
          side: 'w',
          prompt: 'Which side for your king?',
          explain:
            "7.O-O-O. The rook lands on the d-file facing the d6 pawn. If Black castles kingside, you have opposite-side castling: play f3, g4, g5 and attack with your pawns, since your own king isn't behind them.",
          arrows: [{ from: 'd1', to: 'd6', color: 'red' }],
        },
      ],
      takeaways: [
        'Against a passive 2...d6, take the center with 3.d4.',
        'A queen on d4 is fine when no pawn can kick her. Have a retreat (Qd2) ready.',
        'Castle on opposite sides and storm with your kingside pawns.',
        'If Black keeps the tension with 3...Nf6, 4.Nf3 is a natural answer and leads to the Philidor Defense.',
        "Against 2...Bb4, treat it like ...Bc5: develop with 3.Nf3. Nd5 can hit the bishop later.",
      ],
    },
    {
      id: 'rare-d5',
      chapter: 'Rare replies',
      title: '2...d5?! take the pawn and keep it',
      summary:
        "An early ...d5 hands you a pawn. Take it, defend it with Bc4, and develop calmly with Nge2 and O-O.",
      startMoves: ['e4', 'e5', 'Nc3', 'd5'],
      steps: [
        {
          san: 'exd5',
          side: 'w',
          prompt: "Black hit the center too early. One pawn just became free.",
          explain:
            "3.exd5 wins a pawn. 3.Nxd5 is also good, but taking with the pawn is the simplest.",
        },
        {
          san: 'Nf6',
          side: 'b',
          explain: 'Black develops and attacks d5, hoping to win the pawn back.',
          arrows: [{ from: 'f6', to: 'd5', color: 'red' }],
        },
        {
          san: 'Bc4',
          side: 'w',
          prompt: 'Hold on to the extra pawn with a developing move.',
          explain:
            "4.Bc4 defends d5 and points at f7. Now d5 has two defenders, the Nc3 and the Bc4.",
          arrows: [{ from: 'c4', to: 'f7', color: 'blue' }],
        },
        {
          san: 'Bd6',
          side: 'b',
          explain: 'Black develops and prepares to castle.',
        },
        {
          san: 'd3',
          side: 'w',
          prompt: 'Make your position solid and open the c1 bishop.',
          explain: "5.d3 is a solid structure. Your extra pawn on d5 is well protected.",
        },
        {
          san: 'O-O',
          side: 'b',
          explain: 'Black castles.',
        },
        {
          san: 'Nge2',
          side: 'w',
          prompt: 'Develop your other knight. Which square keeps the f-pawn free?',
          explain:
            "6.Nge2 develops and keeps f2-f4 available. Then castle.",
        },
        {
          san: 'c6',
          side: 'b',
          explain: 'Black tries to break up your d5 pawn.',
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'Your king is still in the center while Black is opening lines.',
          explain:
            "7.O-O. King safe, and you're a pawn up. If ...cxd5, recapture with a piece and keep developing.",
        },
      ],
      takeaways: [
        'An early ...d5 drops a pawn. Take it.',
        'Defend the extra pawn with developing moves (Bc4), not pawn moves.',
        'Nge2 keeps f4 in reserve.',
      ],
    },

    // ------------------------------------------------------------------
    // Chapter 8: Middlegame plans
    // ------------------------------------------------------------------
    {
      id: 'plans-f-file',
      chapter: 'Middlegame plans',
      title: 'The f-file plan in action',
      summary:
        "From the Bc4 system: trade the g1 bishop, castle, and open the f-file. Your plans in one game.",
      startMoves: ['e4', 'e5', 'Nc3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'f4', 'd6', 'Nf3'],
      steps: [
        {
          san: 'O-O',
          side: 'b',
          explain: "Black castles. You can't yet: the c5 bishop controls g1.",
          arrows: [{ from: 'c5', to: 'g1', color: 'red' }],
        },
        {
          san: 'Na4',
          side: 'w',
          prompt: 'You want to castle, but the c5 bishop covers g1. Get rid of it.',
          explain:
            "7.Na4 attacks the bishop. It's Black's best attacking piece against your king, so trading it is worth a knight.",
          arrows: [{ from: 'a4', to: 'c5', color: 'red' }],
        },
        {
          san: 'Bb6',
          side: 'b',
          explain: 'The bishop stays on the diagonal.',
        },
        {
          san: 'Nxb6',
          side: 'w',
          prompt: 'Finish the job.',
          explain: "8.Nxb6. Now g1 is safe.",
        },
        {
          san: 'axb6',
          side: 'b',
          explain: "Black's b-pawns are doubled, and he gets the a-file in exchange.",
        },
        {
          san: 'O-O',
          side: 'w',
          prompt: 'g1 is free now.',
          explain:
            "9.O-O. Your rook is on f1 behind the f4 pawn. As soon as the f-pawn trades, the f-file opens for it.",
          arrows: [{ from: 'f1', to: 'f7', color: 'blue' }],
        },
        {
          san: 'exf4',
          side: 'b',
          explain: 'Black releases the tension.',
        },
        {
          san: 'Bxf4',
          side: 'w',
          prompt: 'Recapture with a piece, so the f-file stays half-open for your rook.',
          explain:
            "10.Bxf4 develops and recaptures. The f-file is half-open, with your rook staring at f6 and f7.",
          arrows: [{ from: 'f1', to: 'f6', color: 'blue' }],
        },
        {
          san: 'Be6',
          side: 'b',
          explain: 'Black challenges your c4 bishop, the one hitting f7.',
        },
        {
          san: 'Bxe6',
          side: 'w',
          prompt: 'Trade, or retreat? Think about what Black\'s pawn structure looks like after a trade.',
          explain:
            "11.Bxe6. After ...fxe6, Black has a pawn on e6 that you can attack with your queen and a rook on e1.",
        },
        {
          san: 'fxe6',
          side: 'b',
          explain: 'Black recaptures and opens the f-file for his own rook too.',
        },
        {
          san: 'Qe2',
          side: 'w',
          prompt: 'Bring your queen into the game. Which target just appeared?',
          explain:
            "12.Qe2 hits e6 and gets ready for Rae1 or the queen swinging to the kingside. The position is balanced, and your plans are clear: pressure e6, use the f-file, and look for e4-e5.",
          arrows: [{ from: 'e2', to: 'e6', color: 'red' }],
        },
      ],
      takeaways: [
        'The f-file: castle short, and when the f-pawns trade, your rook on f1 goes to work.',
        "Trade off a bishop on c5 (Na4) before castling short. It's Black's best attacker.",
        'Queen lifts: Qe1-g3 or Qe1-h4, or Qe2 to hit the e-file.',
        'The d4 break: with a pawn on d3 and the c1 bishop out, d3-d4 opens the center when you are better developed.',
        'The e5 push: with a rook on f1 and a pawn on e4, e4-e5 kicks the f6 knight and opens lines toward the black king.',
        'Castling: short when the f-file is your plan; long when your queen and dark bishop are already out and the d-file is open (as in the Qe2 gambit lines).',
      ],
    },
  ],
};
