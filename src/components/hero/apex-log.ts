import { apexMate, decodeMove, type ApexReply } from '@/lib/apex';
import { BLACK, Position, WHITE } from '@/lib/chess-rules';

/**
 * Text the terminal prints, as plain data: the same lines are rendered as DOM
 * by the terminal and painted onto the monitor in the 3D scene, so they have to
 * be laid out once, to a known number of columns.
 */

export type Tone = 'text' | 'dim' | 'bright' | 'accent' | 'good' | 'warn';

export interface Seg {
  text: string;
  tone?: Tone;
  /** A link to open. */
  href?: string;
  /** A command to run when clicked. */
  run?: string;
}

export type Line = Seg[];

export const TONES: Record<Tone, string> = {
  text: 'rgba(226,232,245,0.84)',
  dim: 'rgba(226,232,245,0.48)',
  bright: '#ffffff',
  accent: '#86b4ff',
  good: '#7fe3ad',
  warn: '#ffb26b',
};

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** One search Apex ran, and the position it ran on. */
export interface SearchRecord {
  fen: string;
  /** How to name the position: the game so far, "startpos", or a FEN. */
  label: string;
  reply: ApexReply;
}

export const promptFor = (cols: number) => (cols >= 72 ? 'visitor@jameswright.dev ~ $ ' : '~ $ ');
/** How many search passes to list: the deepest ones. */
export const rowsFor = (cols: number) => (cols >= 72 ? 5 : 4);

const count = (n: number) => n.toLocaleString('en-US');
const right = (text: string, width: number) => ' '.repeat(Math.max(0, width - text.length)) + text;

/** Evaluation in pawns from White's side, or "#3" when a mate is found. */
function evalText(score: number, side: number): string {
  const white = side === WHITE ? score : -score;
  const mate = apexMate(white);
  if (mate) return `#${mate < 0 ? '-' : ''}${Math.abs(mate)}`;
  const pawns = white / 100;
  if (Math.abs(pawns) < 0.005) return '0.00';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

/** The engine's best line as standard notation, for as long as it stays legal. */
function lineOf(fen: string, pv: number[]): string[] {
  const position = new Position(fen);
  const out: string[] = [];
  for (const raw of pv) {
    const move = decodeMove(raw);
    const m = position.findMove(move.from, move.to, move.promo, move.castling);
    if (!m) break;
    out.push(position.san(m));
    position.make(m);
  }
  return out;
}

/** Keeps the end of `text`, which is where a game's latest moves are. */
function tail(text: string, width: number): string {
  if (text.length <= width) return text;
  const cut = text.slice(text.length - width + 2);
  const space = cut.indexOf(' ');
  return `… ${space >= 0 && space < cut.length - 1 ? cut.slice(space + 1) : cut}`;
}

/**
 * A search as a table: one row per pass (the deepest `rows`), then the move.
 * No line is longer than `cols`.
 */
export function formatSearch(record: SearchRecord, cols: number, rows: number): Line[] {
  const { fen, label, reply } = record;
  const side = new Position(fen).side;
  const passes = reply.passes.slice(-rows);
  const depths = passes.map((pass) => String(pass.depth));
  const evals = passes.map((pass) => evalText(pass.score, side));
  const nodes = passes.map((pass) => count(pass.engineNodes));
  const widths = [
    Math.max(5, ...depths.map((text) => text.length)),
    Math.max(5, ...evals.map((text) => text.length)),
    Math.max(9, ...nodes.map((text) => text.length)),
  ];
  const lineWidth = Math.max(8, cols - widths[0] - widths[1] - widths[2] - 6);

  const out: Line[] = [
    [
      { text: 'position  ', tone: 'dim' },
      { text: tail(label, cols - 10), tone: 'text' },
    ],
    [
      {
        text: `${right('depth', widths[0])}  ${right('eval', widths[1])}  ${right('positions', widths[2])}  line`,
        tone: 'dim',
      },
    ],
  ];
  passes.forEach((pass, i) => {
    const moves = lineOf(fen, pass.pv);
    let text = '';
    for (const move of moves) {
      const next = text ? `${text} ${move}` : move;
      if (next.length > lineWidth) {
        text = text.length + 2 <= lineWidth ? `${text} …` : text;
        break;
      }
      text = next;
    }
    out.push([
      { text: `${right(depths[i], widths[0])}  `, tone: 'dim' },
      { text: `${right(evals[i], widths[1])}  `, tone: i === passes.length - 1 ? 'bright' : 'text' },
      { text: `${right(nodes[i], widths[2])}  `, tone: 'text' },
      { text, tone: i === passes.length - 1 ? 'bright' : 'text' },
    ]);
  });

  const best = lineOf(fen, [reply.move])[0] ?? '?';
  const time = `${Math.max(1, Math.round(reply.elapsedMs))} ms`;
  const long = ` · ${count(reply.engineNodes)} positions · depth ${reply.depth} · ${time}`;
  const short = ` · ${count(reply.engineNodes)} positions · ${time}`;
  out.push([
    { text: `bestmove ${best}`, tone: 'good' },
    { text: `bestmove ${best}${long}`.length <= cols ? long : short, tone: 'dim' },
  ]);
  return out;
}

/**
 * Checks a FEN before it goes anywhere near the engine, which trusts its input.
 * Returns the position rewritten in a form the engine can take, or what is
 * wrong with it.
 */
export function checkFen(text: string): { fen: string } | { error: string } {
  const [placement, turn = 'w', rights = '-', passant = '-'] = text.trim().split(/\s+/);
  const ranks = placement.split('/');
  if (ranks.length !== 8) return { error: 'a FEN board has 8 ranks separated by "/"' };
  const counts: Record<string, number> = {};
  const grid: string[][] = []; // grid[rank][file], rank 0 = White's first
  const at = (file: number, rank: number) => grid[rank]?.[file] ?? '';
  for (let i = 0; i < 8; i++) {
    const row: string[] = [];
    for (const ch of ranks[i]) {
      if (ch >= '1' && ch <= '8') {
        for (let n = Number(ch); n > 0; n--) row.push('');
      } else if ('pnbrqkPNBRQK'.includes(ch)) {
        if ((ch === 'p' || ch === 'P') && (i === 0 || i === 7)) return { error: 'a pawn cannot stand on the first or last rank' };
        counts[ch] = (counts[ch] ?? 0) + 1;
        row.push(ch);
      } else {
        return { error: `"${ch}" is not a piece` };
      }
    }
    if (row.length !== 8) return { error: `rank ${8 - i} does not add up to 8 squares` };
    grid[7 - i] = row;
  }
  if (counts.K !== 1 || counts.k !== 1) return { error: 'each side needs exactly one king' };
  if ((counts.P ?? 0) > 8 || (counts.p ?? 0) > 8) return { error: 'a side cannot have more than 8 pawns' };
  const total = (letters: string) => [...letters].reduce((sum, ch) => sum + (counts[ch] ?? 0), 0);
  if (total('PNBRQK') > 16 || total('pnbrqk') > 16) return { error: 'a side cannot have more than 16 pieces' };
  if (turn !== 'w' && turn !== 'b') return { error: 'the side to move must be "w" or "b"' };

  // Keep only the castling rights and en passant square the board can back up.
  let castling = '';
  if (at(4, 0) === 'K') {
    if (rights.includes('K') && at(7, 0) === 'R') castling += 'K';
    if (rights.includes('Q') && at(0, 0) === 'R') castling += 'Q';
  }
  if (at(4, 7) === 'k') {
    if (rights.includes('k') && at(7, 7) === 'r') castling += 'k';
    if (rights.includes('q') && at(0, 7) === 'r') castling += 'q';
  }
  let ep = '-';
  if (/^[a-h][36]$/.test(passant)) {
    const file = passant.charCodeAt(0) - 97;
    const rank = Number(passant[1]) - 1;
    const pushed = turn === 'w' ? at(file, 4) === 'p' && rank === 5 : at(file, 3) === 'P' && rank === 2;
    if (pushed && at(file, rank) === '' && at(file, turn === 'w' ? 6 : 1) === '') ep = passant;
  }

  const position = new Position(`${placement} ${turn} ${castling || '-'} ${ep} 0 1`);
  const waiting = position.side === WHITE ? BLACK : WHITE;
  if (position.attacked(position.kingSq[waiting >> 3], position.side)) {
    return { error: 'the side that just moved is in check, so the position cannot happen' };
  }
  return { fen: position.fen() };
}

/** What a command looks like once entered at the prompt. */
export const echo = (command: string, cols: number): Line => [
  { text: promptFor(cols), tone: 'dim' },
  { text: command, tone: 'bright' },
];

/**
 * The block the terminal opens with: the search behind Apex's last move. The
 * monitor in the 3D scene shows these same lines before the terminal is real.
 */
export function logBlock(record: SearchRecord | null, cols: number): Line[] {
  const head = echo('apex log', cols);
  if (!record) return [head, [{ text: 'waiting for the engine…', tone: 'dim' }]];
  return [head, ...formatSearch(record, cols, rowsFor(cols))];
}
