/**
 * Loader for Apex — my C++ chess engine — compiled to WebAssembly
 * (public/engine/apex.wasm). Runs a fixed-depth search in the browser and
 * returns the move it chose, with each deepening pass behind it.
 *
 * The module is a bare WASI "reactor": no Emscripten JS glue, just the exports
 * below and a handful of WASI imports, which are stubbed here.
 */

const VALUE_MATE = 32000;

/** Moves until mate for a mate score (sign: + the side to move mates), else 0. */
export function apexMate(score: number): number {
  if (Math.abs(score) < VALUE_MATE - 128) return 0;
  return Math.sign(score) * Math.ceil((VALUE_MATE - Math.abs(score)) / 2);
}

/** Engine move → squares (a1 = 0 … h8 = 63), promotion piece type, castling flag. */
export function decodeMove(raw: number) {
  const type = raw >> 14;
  return {
    from: raw & 63,
    to: (raw >> 6) & 63,
    // Piece types here follow chess-rules.ts: knight 2, bishop 3, rook 4, queen 5.
    promo: type === 1 ? 2 + ((raw >> 12) & 3) : 0,
    castling: type === 3,
  };
}

interface ApexExports {
  memory: WebAssembly.Memory;
  _initialize?: () => void;
  apex_init(hashMb: number): void;
  apex_fen_buffer(): number;
  apex_search(depth: number, trace: number): number;
  apex_iter_count(): number;
  apex_iter_stamp(i: number): number;
  apex_iter_depth(i: number): number;
  apex_iter_score(i: number): number;
  apex_iter_pvlen(i: number): number;
  apex_iter_pv(i: number, j: number): number;
}

let enginePromise: Promise<ApexExports> | null = null;

function loadEngine(): Promise<ApexExports> {
  enginePromise ??= (async () => {
    const wasm = await WebAssembly.compileStreaming(fetch('/engine/apex.wasm'));
    let memory: WebAssembly.Memory | null = null;
    const view = () => new DataView((memory as WebAssembly.Memory).buffer);

    // The engine only needs a clock; everything else (stdout, exit) is inert.
    const known: Record<string, (...args: number[]) => number | void> = {
      clock_time_get: (_id, _precision, out) => {
        view().setBigUint64(out, BigInt(Math.round(performance.now() * 1e6)), true);
        return 0;
      },
      fd_write: (_fd, iov, count, written) => {
        let total = 0;
        for (let i = 0; i < count; i++) total += view().getUint32(iov + i * 8 + 4, true);
        view().setUint32(written, total, true);
        return 0;
      },
      environ_sizes_get: (countOut, sizeOut) => {
        view().setUint32(countOut, 0, true);
        view().setUint32(sizeOut, 0, true);
        return 0;
      },
      proc_exit: (code) => {
        throw new Error(`Apex exited (${code})`);
      },
    };
    const imports: Record<string, Record<string, unknown>> = {};
    for (const entry of WebAssembly.Module.imports(wasm)) {
      if (entry.kind !== 'function') continue;
      (imports[entry.module] ??= {})[entry.name] = known[entry.name] ?? (() => 0);
    }

    const instance = await WebAssembly.instantiate(wasm, imports as WebAssembly.Imports);
    const exports = instance.exports as unknown as ApexExports;
    memory = exports.memory;
    exports._initialize?.();
    exports.apex_init(8);
    return exports;
  })();
  return enginePromise;
}

function writeFen(engine: ApexExports, fen: string) {
  const bytes = new TextEncoder().encode(fen);
  const buffer = engine.apex_fen_buffer();
  const heap = new Uint8Array(engine.memory.buffer);
  heap.set(bytes, buffer);
  heap[buffer + bytes.length] = 0;
}

export interface ApexReply {
  /** Raw engine move (see decodeMove). */
  move: number;
  /** Centipawns from the side to move's point of view; see apexMate(). */
  score: number;
  depth: number;
  engineNodes: number;
  elapsedMs: number;
  /** What each iterative-deepening pass concluded, shallowest first. */
  passes: ApexPass[];
}

/** One pass of the search: the engine's own depth, score, node count and best line. */
export interface ApexPass {
  depth: number;
  /** Centipawns from the side to move's point of view; see apexMate(). */
  score: number;
  /** The engine's node counter when the pass finished. */
  engineNodes: number;
  /** Principal variation as raw engine moves. */
  pv: number[];
}

/**
 * Apex's move in `fen`, searched to `depth` plies. Null if there is no legal
 * move. Runs on the calling thread (a few tens of milliseconds at depth 12).
 */
export async function apexBestMove(fen: string, depth: number): Promise<ApexReply | null> {
  const engine = await loadEngine();
  writeFen(engine, fen);
  const started = performance.now();
  // The per-pass results are only kept when the recorder is on.
  const engineNodes = engine.apex_search(depth, 1);
  const elapsedMs = performance.now() - started;
  const count = engine.apex_iter_count();
  const last = count - 1;
  if (last < 0 || engine.apex_iter_pvlen(last) === 0) return null;
  const passes: ApexPass[] = [];
  for (let i = 0; i < count; i++) {
    const pv: number[] = [];
    for (let j = 0; j < engine.apex_iter_pvlen(i); j++) pv.push(engine.apex_iter_pv(i, j));
    passes.push({
      depth: engine.apex_iter_depth(i),
      score: engine.apex_iter_score(i),
      engineNodes: engine.apex_iter_stamp(i),
      pv,
    });
  }
  return {
    move: engine.apex_iter_pv(last, 0),
    score: engine.apex_iter_score(last),
    depth: engine.apex_iter_depth(last),
    engineNodes,
    elapsedMs,
    passes,
  };
}
