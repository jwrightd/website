/**
 * Chess rules and notation for the landing-page board: a compact 0x88 move
 * generator (perft-verified), SAN, and FEN.
 *
 * This is display plumbing only. The engine that actually searches is Apex,
 * compiled to WebAssembly (see src/lib/apex.ts); this module turns the moves
 * Apex reports into board states, arrows and algebraic notation.
 *
 * Single file with no imports on purpose, so it also runs under plain `node`
 * for perft checks.
 */

export const WHITE = 0;
export const BLACK = 8;
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

const FLAG_DOUBLE = 1;
const FLAG_EP = 2;
const FLAG_CASTLE_K = 3;
const FLAG_CASTLE_Q = 4;

const KNIGHT_OFFSETS = [-33, -31, -18, -14, 14, 18, 31, 33];
const BISHOP_OFFSETS = [-17, -15, 15, 17];
const ROOK_OFFSETS = [-16, -1, 1, 16];
const KING_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17];
const PROMOTIONS = [QUEEN, ROOK, BISHOP, KNIGHT];

const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0x04] = 12;
CASTLE_MASK[0x00] = 13;
CASTLE_MASK[0x07] = 14;
CASTLE_MASK[0x74] = 3;
CASTLE_MASK[0x70] = 7;
CASTLE_MASK[0x77] = 11;

const PIECE_LETTERS = ' PNBRQK';
const FEN_PIECES: Record<string, number> = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };

export const moveFrom = (m: number) => m & 127;
export const moveTo = (m: number) => (m >> 7) & 127;
export const movePromo = (m: number) => (m >> 14) & 7;
const moveFlag = (m: number) => (m >> 17) & 7;
const encode = (from: number, to: number, promo: number, flag: number) =>
  from | (to << 7) | (promo << 14) | (flag << 17);

/** 0x88 square → 0..63 with a8 = 0, h1 = 63 (the order a board is drawn in). */
export const squareIndex = (sq: number) => (7 - (sq >> 4)) * 8 + (sq & 7);
export const squareName = (sq: number) => 'abcdefgh'[sq & 7] + ((sq >> 4) + 1);

export class Position {
  board = new Uint8Array(128);
  side = WHITE;
  castling = 0;
  ep = -1;
  kingSq = [0, 0];
  fullmove = 1;
  private undo: number[] = [];

  constructor(fen: string) {
    const [placement, turn, castling, ep, , fullmove] = fen.trim().split(/\s+/);
    let rank = 7;
    let file = 0;
    for (const ch of placement) {
      if (ch === '/') {
        rank--;
        file = 0;
      } else if (ch >= '1' && ch <= '8') {
        file += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        const color = ch === lower ? BLACK : WHITE;
        const sq = rank * 16 + file;
        this.board[sq] = color | FEN_PIECES[lower];
        if (FEN_PIECES[lower] === KING) this.kingSq[color >> 3] = sq;
        file++;
      }
    }
    this.side = turn === 'b' ? BLACK : WHITE;
    if (castling && castling !== '-') {
      if (castling.includes('K')) this.castling |= 1;
      if (castling.includes('Q')) this.castling |= 2;
      if (castling.includes('k')) this.castling |= 4;
      if (castling.includes('q')) this.castling |= 8;
    }
    if (ep && ep !== '-') this.ep = (Number(ep[1]) - 1) * 16 + (ep.charCodeAt(0) - 97);
    this.fullmove = Number(fullmove) || 1;
  }

  fen(): string {
    let out = '';
    for (let rank = 7; rank >= 0; rank--) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const piece = this.board[rank * 16 + file];
        if (!piece) {
          empty++;
          continue;
        }
        if (empty) out += empty;
        empty = 0;
        const letter = PIECE_LETTERS[piece & 7];
        out += piece & 8 ? letter.toLowerCase() : letter;
      }
      if (empty) out += empty;
      if (rank) out += '/';
    }
    const rights =
      (this.castling & 1 ? 'K' : '') +
      (this.castling & 2 ? 'Q' : '') +
      (this.castling & 4 ? 'k' : '') +
      (this.castling & 8 ? 'q' : '');
    return `${out} ${this.side === WHITE ? 'w' : 'b'} ${rights || '-'} ${this.ep < 0 ? '-' : squareName(this.ep)} 0 ${this.fullmove}`;
  }

  attacked(sq: number, by: number): boolean {
    const b = this.board;
    const pawn = by | PAWN;
    if (by === WHITE) {
      if ((!((sq - 15) & 0x88) && b[sq - 15] === pawn) || (!((sq - 17) & 0x88) && b[sq - 17] === pawn)) return true;
    } else if ((!((sq + 15) & 0x88) && b[sq + 15] === pawn) || (!((sq + 17) & 0x88) && b[sq + 17] === pawn)) {
      return true;
    }
    const knight = by | KNIGHT;
    for (let i = 0; i < 8; i++) {
      const from = sq + KNIGHT_OFFSETS[i];
      if (!(from & 0x88) && b[from] === knight) return true;
    }
    const king = by | KING;
    for (let i = 0; i < 8; i++) {
      const from = sq + KING_OFFSETS[i];
      if (!(from & 0x88) && b[from] === king) return true;
    }
    const bishop = by | BISHOP;
    const rook = by | ROOK;
    const queen = by | QUEEN;
    for (let i = 0; i < 4; i++) {
      let from = sq + BISHOP_OFFSETS[i];
      while (!(from & 0x88)) {
        const piece = b[from];
        if (piece) {
          if (piece === bishop || piece === queen) return true;
          break;
        }
        from += BISHOP_OFFSETS[i];
      }
      from = sq + ROOK_OFFSETS[i];
      while (!(from & 0x88)) {
        const piece = b[from];
        if (piece) {
          if (piece === rook || piece === queen) return true;
          break;
        }
        from += ROOK_OFFSETS[i];
      }
    }
    return false;
  }

  inCheck(): boolean {
    return this.attacked(this.kingSq[this.side >> 3], this.side ^ 8);
  }

  /** Pseudo-legal moves for the side to move (may leave the king in check). */
  pseudoMoves(out: number[], withCastling = true): number[] {
    const b = this.board;
    const us = this.side;
    const them = us ^ 8;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) {
        sq += 7;
        continue;
      }
      const piece = b[sq];
      if (!piece || (piece & 8) !== us) continue;
      const type = piece & 7;
      if (type === PAWN) {
        const dir = us === WHITE ? 16 : -16;
        const rank = sq >> 4;
        const promoting = rank === (us === WHITE ? 6 : 1);
        const one = sq + dir;
        if (!(one & 0x88) && !b[one]) {
          if (promoting) {
            for (const promo of PROMOTIONS) out.push(encode(sq, one, promo, 0));
          } else {
            out.push(encode(sq, one, 0, 0));
            if (rank === (us === WHITE ? 1 : 6) && !b[one + dir]) out.push(encode(sq, one + dir, 0, FLAG_DOUBLE));
          }
        }
        for (let side = -1; side <= 1; side += 2) {
          const to = sq + dir + side;
          if (to & 0x88) continue;
          const target = b[to];
          if (target && (target & 8) === them) {
            if (promoting) for (const promo of PROMOTIONS) out.push(encode(sq, to, promo, 0));
            else out.push(encode(sq, to, 0, 0));
          } else if (to === this.ep) {
            out.push(encode(sq, to, 0, FLAG_EP));
          }
        }
      } else if (type === KNIGHT || type === KING) {
        const offsets = type === KNIGHT ? KNIGHT_OFFSETS : KING_OFFSETS;
        for (let i = 0; i < 8; i++) {
          const to = sq + offsets[i];
          if (to & 0x88) continue;
          const target = b[to];
          if (!target || (target & 8) === them) out.push(encode(sq, to, 0, 0));
        }
      } else {
        const diagonal = type !== ROOK;
        const straight = type !== BISHOP;
        for (let i = 0; i < 8; i++) {
          if (i < 4 ? !diagonal : !straight) continue;
          const step = i < 4 ? BISHOP_OFFSETS[i] : ROOK_OFFSETS[i - 4];
          let to = sq + step;
          while (!(to & 0x88)) {
            const target = b[to];
            if (!target) {
              out.push(encode(sq, to, 0, 0));
            } else {
              if ((target & 8) === them) out.push(encode(sq, to, 0, 0));
              break;
            }
            to += step;
          }
        }
      }
    }
    if (withCastling && this.castling) {
      const home = us === WHITE ? 0x04 : 0x74;
      const kingside = us === WHITE ? 1 : 4;
      const queenside = us === WHITE ? 2 : 8;
      if (b[home] === (us | KING) && !this.attacked(home, them)) {
        if (
          this.castling & kingside &&
          b[home + 3] === (us | ROOK) &&
          !b[home + 1] &&
          !b[home + 2] &&
          !this.attacked(home + 1, them) &&
          !this.attacked(home + 2, them)
        ) {
          out.push(encode(home, home + 2, 0, FLAG_CASTLE_K));
        }
        if (
          this.castling & queenside &&
          b[home - 4] === (us | ROOK) &&
          !b[home - 1] &&
          !b[home - 2] &&
          !b[home - 3] &&
          !this.attacked(home - 1, them) &&
          !this.attacked(home - 2, them)
        ) {
          out.push(encode(home, home - 2, 0, FLAG_CASTLE_Q));
        }
      }
    }
    return out;
  }

  make(m: number): void {
    const b = this.board;
    const us = this.side;
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const flag = (m >> 17) & 7;
    const piece = b[from];
    this.undo.push(b[to] | (this.castling << 4) | ((this.ep + 1) << 8));
    b[to] = promo ? us | promo : piece;
    b[from] = 0;
    if (flag === FLAG_EP) {
      b[to + (us === WHITE ? -16 : 16)] = 0;
    } else if (flag === FLAG_CASTLE_K) {
      b[to - 1] = b[to + 1];
      b[to + 1] = 0;
    } else if (flag === FLAG_CASTLE_Q) {
      b[to + 1] = b[to - 2];
      b[to - 2] = 0;
    }
    if ((piece & 7) === KING) this.kingSq[us >> 3] = to;
    this.ep = flag === FLAG_DOUBLE ? (from + to) >> 1 : -1;
    this.castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
    if (us === BLACK) this.fullmove++;
    this.side = us ^ 8;
  }

  unmake(m: number): void {
    const b = this.board;
    const us = this.side ^ 8;
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const flag = (m >> 17) & 7;
    const state = this.undo.pop() as number;
    const piece = promo ? us | PAWN : b[to];
    b[from] = piece;
    b[to] = state & 15;
    if (flag === FLAG_EP) {
      b[to + (us === WHITE ? -16 : 16)] = (us ^ 8) | PAWN;
    } else if (flag === FLAG_CASTLE_K) {
      b[to + 1] = b[to - 1];
      b[to - 1] = 0;
    } else if (flag === FLAG_CASTLE_Q) {
      b[to - 2] = b[to + 1];
      b[to + 1] = 0;
    }
    if ((piece & 7) === KING) this.kingSq[us >> 3] = from;
    this.castling = (state >> 4) & 15;
    this.ep = (state >> 8) - 1;
    if (us === BLACK) this.fullmove--;
    this.side = us;
  }

  /** Passes the turn (the engine's null-move pruning does this). */
  makeNull(): void {
    this.undo.push((this.castling << 4) | ((this.ep + 1) << 8));
    this.ep = -1;
    this.side ^= 8;
  }

  unmakeNull(): void {
    const state = this.undo.pop() as number;
    this.castling = (state >> 4) & 15;
    this.ep = (state >> 8) - 1;
    this.side ^= 8;
  }

  /**
   * Finds the legal move matching an engine move given as 0..63 squares
   * (a1 = 0). Castling may arrive as king-takes-own-rook; `promo` is a piece
   * type or 0. Returns 0 if nothing matches.
   */
  findMove(from64: number, to64: number, promo: number, castling: boolean): number {
    const from = (from64 >> 3) * 16 + (from64 & 7);
    const to = (to64 >> 3) * 16 + (to64 & 7);
    for (const m of this.legalMoves()) {
      if (moveFrom(m) !== from) continue;
      const flag = moveFlag(m);
      if (castling) {
        if (flag === (to > from ? FLAG_CASTLE_K : FLAG_CASTLE_Q)) return m;
      } else if (moveTo(m) === to && movePromo(m) === promo && flag !== FLAG_CASTLE_K && flag !== FLAG_CASTLE_Q) {
        return m;
      }
    }
    return 0;
  }

  legalMoves(): number[] {
    const us = this.side;
    const out: number[] = [];
    for (const m of this.pseudoMoves([])) {
      this.make(m);
      if (!this.attacked(this.kingSq[us >> 3], us ^ 8)) out.push(m);
      this.unmake(m);
    }
    return out;
  }

  isCapture(m: number): boolean {
    return this.board[moveTo(m)] !== 0 || moveFlag(m) === FLAG_EP;
  }

  /** Standard algebraic notation; must be called before the move is made. */
  san(m: number, legal: number[] = this.legalMoves()): string {
    const flag = moveFlag(m);
    const from = moveFrom(m);
    const to = moveTo(m);
    const type = this.board[from] & 7;
    let text: string;
    if (flag === FLAG_CASTLE_K) {
      text = 'O-O';
    } else if (flag === FLAG_CASTLE_Q) {
      text = 'O-O-O';
    } else {
      const capture = this.isCapture(m);
      text = '';
      if (type === PAWN) {
        if (capture) text += 'abcdefgh'[from & 7];
      } else {
        text += PIECE_LETTERS[type];
        let rivals = 0;
        let sameFile = 0;
        let sameRank = 0;
        for (const other of legal) {
          const otherFrom = moveFrom(other);
          if (otherFrom === from || moveTo(other) !== to || (this.board[otherFrom] & 7) !== type) continue;
          rivals++;
          if ((otherFrom & 7) === (from & 7)) sameFile++;
          if (otherFrom >> 4 === from >> 4) sameRank++;
        }
        if (rivals) {
          if (!sameFile) text += 'abcdefgh'[from & 7];
          else if (!sameRank) text += (from >> 4) + 1;
          else text += squareName(from);
        }
      }
      if (capture) text += 'x';
      text += squareName(to);
      if (movePromo(m)) text += '=' + PIECE_LETTERS[movePromo(m)];
    }
    this.make(m);
    if (this.inCheck()) text += this.legalMoves().length ? '+' : '#';
    this.unmake(m);
    return text;
  }

  /** Finds the legal move matching a SAN string (annotations ignored). */
  parseSan(san: string): number {
    const legal = this.legalMoves();
    const wanted = san.replace(/[!?]+$/, '');
    for (const m of legal) if (this.san(m, legal) === wanted) return m;
    throw new Error(`Illegal or ambiguous move "${san}" in ${this.fen()}`);
  }
}

export function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves = pos.legalMoves();
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const m of moves) {
    pos.make(m);
    nodes += perft(pos, depth - 1);
    pos.unmake(m);
  }
  return nodes;
}

/** "16. Qb8+ Nxb8 17. Rd8#" — `sans` may contain "--" for a null move. */
export function formatLine(fen: string, sans: string[]): string {
  const pos = new Position(fen);
  let number = pos.fullmove;
  let white = pos.side === WHITE;
  let out = '';
  sans.forEach((text, i) => {
    if (white) out += `${number}. `;
    else if (i === 0) out += `${number}… `;
    out += text + ' ';
    if (!white) number++;
    white = !white;
  });
  return out.trim();
}
