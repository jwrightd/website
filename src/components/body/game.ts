import { apexBestMove, apexMate, decodeMove } from '@/lib/apex';
import { PAWN, Position, WHITE, moveFrom, moveTo, squareIndex } from '@/lib/chess-rules';

/**
 * The game in the page's side rail. It starts from the position the visitor
 * left on the intro's board (or the starting position) and Apex plays it on,
 * both sides, one full move for each section of the page. Every move, depth and
 * evaluation shown is what the engine returned in this tab; nothing is scripted.
 */

/** Deep enough to play sensibly, and under a frame's worth of work per move. */
export const RAIL_DEPTH = 10;

export interface Piece {
  /** Stable for the whole line, so a piece can be animated from square to square. */
  id: number;
  /** 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king. */
  kind: number;
  white: boolean;
  /** a8 = 0 … h1 = 63, the order a board is drawn in. */
  square: number;
  /** Captured: kept, faded out, on the square it was taken on. */
  gone: boolean;
}

export interface Frame {
  pieces: Piece[];
  /** The move that led here, as two squares. */
  last: [number, number] | null;
}

export interface Ply {
  san: string;
  /** The move number it belongs to. */
  number: number;
  white: boolean;
}

/** Apex's reading of one position. */
export interface Look {
  /** Centipawns, from White's side. */
  score: number;
  /** Moves until mate, from White's side; 0 when there is none. */
  mate: number;
  depth: number;
  /** The move it would play there. */
  best: string;
}

export interface Line {
  /** The position it started from. */
  base: string;
  /** frames[k] is the board after k moves by either side. */
  frames: Frame[];
  plies: Ply[];
  /** looks[k] is the engine's reading of frames[k]. */
  looks: Look[];
  /** Set when the game ended before the line ran out. */
  end: 'checkmate' | 'stalemate' | null;
}

/** The 64 squares in drawing order, as the rules module's piece codes. */
function cells(position: Position): Uint8Array {
  const out = new Uint8Array(64);
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) out[(7 - rank) * 8 + file] = position.board[rank * 16 + file];
  }
  return out;
}

export function firstFrame(position: Position): Frame {
  const pieces: Piece[] = [];
  cells(position).forEach((code, square) => {
    if (code) pieces.push({ id: pieces.length, kind: code & 7, white: (code & 8) === WHITE, square, gone: false });
  });
  return { pieces, last: null };
}

/**
 * The next frame, worked out from the two boards rather than from the kind of
 * move, so castling, en passant and promotion need no cases of their own.
 */
function nextFrame(frame: Frame, before: Uint8Array, after: Uint8Array, last: [number, number]): Frame {
  const pieces = frame.pieces.map((piece) => ({ ...piece }));
  const on = (square: number) => pieces.find((piece) => !piece.gone && piece.square === square);

  const emptied: number[] = [];
  const filled: number[] = [];
  for (let square = 0; square < 64; square++) {
    if (before[square] === after[square]) continue;
    if (after[square]) filled.push(square);
    else emptied.push(square);
  }

  // Each square that gained a piece takes it from a square that lost one of the
  // same colour: the same piece, or a pawn that has just promoted.
  const moves: { piece: Piece; to: number; kind: number }[] = [];
  for (const to of filled) {
    const code = after[to];
    let from = emptied.findIndex((square) => before[square] === code);
    if (from < 0) from = emptied.findIndex((square) => (before[square] & 8) === (code & 8) && (before[square] & 7) === PAWN);
    if (from < 0) continue;
    const piece = on(emptied[from]);
    emptied.splice(from, 1);
    if (piece) moves.push({ piece, to, kind: code & 7 });
  }

  // Whatever stood where a piece arrived was captured; so was a pawn taken en
  // passant, which is the one emptied square left over.
  for (const square of [...filled, ...emptied]) {
    const victim = on(square);
    if (victim && !moves.some((move) => move.piece === victim)) victim.gone = true;
  }
  for (const move of moves) {
    move.piece.square = move.to;
    move.piece.kind = move.kind;
  }
  return { pieces, last };
}

/** Makes `m` on the board and returns the frame that follows `frame`. */
export function advance(position: Position, frame: Frame, m: number): Frame {
  const before = cells(position);
  position.make(m);
  return nextFrame(frame, before, cells(position), [squareIndex(moveFrom(m)), squareIndex(moveTo(m))]);
}

export function openingLine(base: string): Line {
  return { base, frames: [firstFrame(new Position(base))], plies: [], looks: [], end: null };
}

const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Plays `count` moves on from `base`, handing back the line after each one,
 * and finishes with one more search so the last position has a reading too.
 * Resolves false if the engine could not be loaded.
 */
export async function playOn(
  base: string,
  count: number,
  stale: () => boolean,
  publish: (line: Line) => void,
): Promise<boolean> {
  const position = new Position(base);
  const line = openingLine(base);
  const hand = () => publish({ ...line, frames: [...line.frames], plies: [...line.plies], looks: [...line.looks] });
  hand();

  for (let k = 0; k <= count; k++) {
    const legal = position.legalMoves();
    if (!legal.length) {
      line.end = position.inCheck() ? 'checkmate' : 'stalemate';
      break;
    }
    let reply;
    try {
      reply = await apexBestMove(position.fen(), RAIL_DEPTH);
    } catch {
      return false;
    }
    if (stale()) return true;
    if (!reply) break;
    const move = decodeMove(reply.move);
    const m = position.findMove(move.from, move.to, move.promo, move.castling);
    if (!m) break;

    const white = position.side === WHITE;
    const san = position.san(m, legal);
    const score = white ? reply.score : -reply.score;
    line.looks.push({ score, mate: apexMate(score), depth: reply.depth, best: san });
    if (k === count) break;

    const number = position.fullmove;
    line.frames.push(advance(position, line.frames[line.frames.length - 1], m));
    line.plies.push({ san, number, white });
    hand();
    // Leaves the frame free between searches, so scrolling never waits on the engine.
    await pause(36);
    if (stale()) return true;
  }
  hand();
  return true;
}

/** "+0.3", "−1.2", "M4". Always from White's side. */
export function evalText(look: Look): string {
  if (look.mate) return `${look.mate < 0 ? '−' : ''}M${Math.abs(look.mate)}`;
  const pawns = look.score / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : '−'}${Math.abs(pawns).toFixed(1)}`;
}

/** White's share of the evaluation bar, on the same curve as the intro's. */
export function evalShare(look: Look | undefined): number {
  if (!look) return 0.5;
  if (look.mate) return look.mate > 0 ? 1 : 0;
  return 0.5 + 0.5 * Math.tanh(look.score / 350);
}

/** The two moves of one row of the scoresheet: "7. Nf3 Nc6". */
export function rowText(line: Line, row: number): string {
  const first = line.plies[row * 2];
  const second = line.plies[row * 2 + 1];
  if (!first) return '';
  const lead = first.white ? `${first.number}. ${first.san}` : `${first.number}… ${first.san}`;
  if (!second) return lead;
  return second.white ? `${lead} ${second.number}. ${second.san}` : `${lead} ${second.san}`;
}
