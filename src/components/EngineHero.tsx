'use client';

import { useEffect, useRef, useState } from 'react';

import { ENGINE_POSITION } from '@/data/enginePosition';
import { HERO_CTAS, HERO_PROOF, RECRUITER_PATH } from '@/data/highlights';
import { PROFILE } from '@/data/profile';
import { FLAG_NULL, FLAG_QUIESCENCE, apexMate, decodeMove, runApex, type ApexTrace } from '@/lib/apex';
import { BLACK, KING, Position, WHITE, formatLine, moveFrom, moveTo } from '@/lib/chess-rules';

/**
 * Landing-page intro: Apex (my C++ chess engine, compiled to WebAssembly)
 * searches a position in the visitor's browser on page load, and scroll scrubs
 * through what it did. Every line the engine examined is a branch around the
 * board, appearing in the order the engine first looked at it — so iterative
 * deepening shows up as the tree thickening pass after pass. Then everything
 * but the principal variation dims, and that line is played out on the board.
 *
 * The identity block (name, pitch, CTAs) is plain server-rendered HTML that is
 * visible on the first frame and never waits on the canvas or the engine.
 */

// Scroll progress (0..1 across the pinned track) at which each act begins.
const P_SEARCH = 0.04;
const P_PRUNE = 0.66;
const P_COMMIT = 0.75;
const P_DONE = 0.95;
const MAX_PLAYED = 3;
const MAX_ARROWS = 4;

const ACCENT = '79,142,247';
const THREAT = '255,107,94';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const LIGHT_SQUARE = '#232d43';
const DARK_SQUARE = '#141b2b';

// Edge styles, indexed by Tree.style. The tree layer is drawn with additive
// blending, one stroke per edge, so density reads as brightness.
const STYLES = [
  { color: `rgba(${ACCENT},0.5)`, width: 0.8 }, // first two plies
  { color: 'rgba(70,120,240,0.2)', width: 0.6 }, // interior, main search
  { color: `rgba(${THREAT},0.34)`, width: 0.6 }, // leaf: much worse than the first read
  { color: 'rgba(112,100,220,0.22)', width: 0.6 }, // leaf: worse
  { color: 'rgba(78,132,238,0.2)', width: 0.6 }, // leaf: about equal
  { color: 'rgba(96,196,255,0.26)', width: 0.6 }, // leaf: better
  { color: 'rgba(150,222,255,0.36)', width: 0.6 }, // leaf: much better
  { color: 'rgba(255,255,255,0.95)', width: 1 }, // the mating line
  { color: `rgba(${THREAT},0.13)`, width: 0.6 }, // moves the engine never searched
  { color: 'rgba(186,140,255,0.36)', width: 0.6 }, // null move
  { color: 'rgba(64,100,210,0.13)', width: 0.6 }, // interior, quiescence only
];
const STYLE_SKIPPED = 8;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const formatInt = (n: number) => n.toLocaleString('en-US');

/** `score` is from White's point of view, in the engine's units. */
function formatEval(score: number): string {
  const mate = apexMate(score);
  if (mate) return `#${mate < 0 ? '−' : ''}${Math.abs(mate)}`;
  return `${score < 0 ? '−' : '+'}${(Math.abs(score) / 100).toFixed(1)}`;
}

interface Tree {
  trace: ApexTrace;
  maxPly: number;
  /** Angle of each node around the board, in radians. */
  theta: Float32Array;
  /** Angle at which a node's never-searched stub points. */
  stubTheta: Float32Array;
  /** Legal moves at each node that the engine never looked at. */
  skipped: Uint16Array;
  /** Skipped moves across the first k nodes. */
  skippedCum: Int32Array;
  style: Uint8Array;
  /** Last node index of each iterative-deepening pass. */
  passEnd: number[];
  /** Share of the search scroll at which each pass ends (cumulative, 0..1). */
  passShare: number[];
  /** Node ids along the final principal variation. */
  pv: number[];
  pvSans: string[];
  /** Board (0x88) after 0..n principal-variation moves. */
  boards: Uint8Array[];
  mate: boolean;
  rootSide: number;
}

interface Step {
  from: number;
  to: number;
  /** True when the root side is the one moving. */
  ours: boolean;
}

function buildTree(fen: string, trace: ApexTrace): Tree {
  const n = trace.count;
  const kids = new Uint16Array(n);
  let maxPly = 1;
  for (let i = 1; i < n; i++) {
    if (!(trace.flags[i] & FLAG_NULL)) kids[trace.parent[i]]++;
    if (trace.ply[i] > maxPly) maxPly = trace.ply[i];
  }
  const hasChild = new Uint8Array(n);
  for (let i = 1; i < n; i++) hasChild[trace.parent[i]] = 1;

  const skipped = new Uint16Array(n);
  const skippedCum = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    if (trace.legal[i] !== 255) skipped[i] = Math.max(0, trace.legal[i] - kids[i]);
    skippedCum[i + 1] = skippedCum[i] + skipped[i];
  }

  // Angular layout: a node's wedge is proportional to the leaves beneath it,
  // plus a sliver for the moves it never searched. Children keep the order the
  // engine first tried them in.
  const phantom = (i: number) => (skipped[i] ? Math.min(skipped[i], 30) * 0.06 + 0.25 : 0);
  const weight = new Float64Array(n);
  const childTotal = new Float64Array(n);
  for (let i = n - 1; i >= 1; i--) {
    weight[i] = Math.max(weight[i], 1) + phantom(i);
    weight[trace.parent[i]] += weight[i];
    childTotal[trace.parent[i]] += weight[i];
  }
  const theta = new Float32Array(n);
  const stubTheta = new Float32Array(n);
  const a0 = new Float64Array(n);
  const a1 = new Float64Array(n);
  const cursor = new Float64Array(n);
  a0[0] = cursor[0] = -Math.PI / 2;
  a1[0] = a0[0] + Math.PI * 2;
  for (let i = 1; i < n; i++) {
    const parent = trace.parent[i];
    const span = ((a1[parent] - a0[parent]) * weight[i]) / (childTotal[parent] + (parent ? phantom(parent) : 0));
    a0[i] = cursor[parent];
    a1[i] = a0[i] + span;
    cursor[parent] = a1[i];
    cursor[i] = a0[i];
    theta[i] = (a0[i] + a1[i]) / 2;
  }
  for (let i = 1; i < n; i++) stubTheta[i] = (cursor[i] + a1[i]) / 2;

  // Final principal variation → node ids.
  const childOf = new Map<number, number>();
  for (let i = 1; i < n; i++) {
    if (!(trace.flags[i] & FLAG_NULL)) childOf.set(trace.parent[i] * 65536 + trace.move[i], i);
  }
  const lastPass = trace.iterations[trace.iterations.length - 1];
  const pv: number[] = [];
  if (lastPass) {
    let node = 0;
    for (const raw of lastPass.pv) {
      const next = childOf.get(node * 65536 + raw);
      if (next === undefined) break;
      pv.push(next);
      node = next;
    }
  }
  const onPv = new Uint8Array(n);
  for (const node of pv) onPv[node] = 1;

  // Leaf colour: how the line scored for the root side, against the engine's
  // first (depth-1) read of the position.
  const baseline = trace.iterations.length ? trace.iterations[0].score : 0;
  const style = new Uint8Array(n);
  for (let i = 1; i < n; i++) {
    if (trace.flags[i] & FLAG_NULL) {
      style[i] = 9;
    } else if (onPv[i] && lastPass && apexMate(lastPass.score) > 0) {
      style[i] = 7;
    } else if (hasChild[i]) {
      style[i] = trace.ply[i] <= 2 ? 0 : trace.flags[i] & FLAG_QUIESCENCE ? 10 : 1;
    } else {
      const forRoot = trace.ply[i] % 2 === 1 ? trace.score[i] : -trace.score[i];
      // Mate-range values off the principal variation are window bounds, not results.
      const delta = apexMate(forRoot) ? 0 : forRoot - baseline;
      style[i] = delta < -300 ? 2 : delta < -80 ? 3 : delta < 80 ? 4 : delta < 300 ? 5 : 6;
    }
  }

  // Scroll pacing: each pass gets a share that grows with the square root of
  // its size, so the small early passes are visible and the big ones don't crawl.
  const passEnd = trace.iterations.map((pass) => pass.nodeCount - 1);
  if (!passEnd.length || passEnd[passEnd.length - 1] < n - 1) passEnd.push(n - 1);
  const passShare: number[] = [];
  let total = 0;
  passEnd.forEach((end, i) => {
    total += Math.sqrt(Math.max(1, end - (i ? passEnd[i - 1] : 0)));
    passShare.push(total);
  });
  for (let i = 0; i < passShare.length; i++) passShare[i] /= total;

  const root = new Position(fen);
  const rootSide = root.side;
  const boards = [root.board.slice()];
  const pvSans: string[] = [];
  for (const node of pv) {
    const move = decodeMove(trace.move[node]);
    const m = root.findMove(move.from, move.to, move.promo, move.castling);
    if (!m) break;
    pvSans.push(root.san(m));
    root.make(m);
    if (boards.length <= MAX_PLAYED) boards.push(root.board.slice());
  }
  const mate = pvSans.length > 0 && pvSans.length <= MAX_PLAYED && root.inCheck() && root.legalMoves().length === 0;

  return { trace, maxPly, theta, stubTheta, skipped, skippedCum, style, passEnd, passShare, pv, pvSans, boards, mate, rootSide };
}

interface Layout {
  W: number;
  H: number;
  dpr: number;
  size: number;
  cx: number;
  cy: number;
  x: Float32Array;
  y: Float32Array;
  stubX: Float32Array;
  stubY: Float32Array;
  rings: Path2D[];
  ringLabels: Array<{ x: number; y: number; text: string }>;
}

const PIECE_IDS = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

/** Recolours the sprite's twelve pieces to the site palette and rasterises them. */
async function loadPieces(): Promise<Map<number, HTMLImageElement>> {
  const response = await fetch('/engine/pieces.svg');
  const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  const serializer = new XMLSerializer();
  const pieces = new Map<number, HTMLImageElement>();
  const jobs: Promise<void>[] = [];
  for (const color of [WHITE, BLACK]) {
    for (let type = 1; type <= 6; type++) {
      const group = doc.querySelector(`[id="${color === WHITE ? 'w' : 'b'}${PIECE_IDS[type]}"]`);
      if (!group) continue;
      let markup = serializer.serializeToString(group);
      markup =
        color === WHITE
          ? markup.replace(/#FFFFFF/gi, '#eef3ff').replace(/#000000/gi, '#0c1220')
          : markup
              .replace(/stroke="#000000"/gi, 'stroke="#7fb0ff"')
              .replace(/fill="#000000"/gi, 'fill="#0a0f1c"')
              .replace(/#FFFFFF/gi, '#7fb0ff');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="200" height="200">${markup}</svg>`;
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      jobs.push(
        image.decode().then(
          () => {
            pieces.set(color | type, image);
          },
          () => undefined,
        ),
      );
    }
  }
  await Promise.all(jobs);
  return pieces;
}

export default function EngineHero() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const depthRef = useRef<HTMLSpanElement>(null);
  const nodesRef = useRef<HTMLSpanElement>(null);
  const prunedRef = useRef<HTMLSpanElement>(null);
  const bestRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const creditRef = useRef<HTMLSpanElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Reduced motion: no pinned track; the finished search is shown as a still.
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const copy = copyRef.current;
    const ctx = canvas?.getContext('2d');
    if (!track || !stage || !canvas || !copy || !ctx) return;

    const { fen, depth } = ENGINE_POSITION;
    const rootPosition = new Position(fen);
    const flip = rootPosition.side === BLACK;
    const settled = document.createElement('canvas');
    const settledCtx = settled.getContext('2d');
    if (!settledCtx) return;

    let disposed = false;
    let tree: Tree | null = null;
    let layout: Layout | null = null;
    let pieces: Map<number, HTMLImageElement> | null = null;
    let drawnK = 0;
    let shownK = 0;
    let progress = reduced ? P_COMMIT : 0;
    let dirty = true;
    let hover = -1;
    let raf = 0;
    let lastFrame = performance.now();
    const hud = { depth: '', nodes: '', pruned: '', best: '', line: '' };
    let described: { node: number; sans: string[]; steps: Step[] } | null = null;

    /* ---------------------------------------------------------------- */
    /* Lines of play                                                     */
    /* ---------------------------------------------------------------- */

    const pathTo = (node: number) => {
      const path: number[] = [];
      for (let at = node; at > 0; at = tree!.trace.parent[at]) path.push(at);
      return path.reverse();
    };

    /** Notation and board arrows for the line ending at `node`. */
    const describe = (node: number) => {
      if (described && described.node === node) return described;
      const { trace, rootSide } = tree!;
      const position = new Position(fen);
      const sans: string[] = [];
      const steps: Step[] = [];
      for (const at of pathTo(node)) {
        if (trace.flags[at] & FLAG_NULL) {
          sans.push('--');
          position.makeNull();
          continue;
        }
        const move = decodeMove(trace.move[at]);
        const m = position.findMove(move.from, move.to, move.promo, move.castling);
        if (!m) break;
        sans.push(position.san(m));
        steps.push({ from: moveFrom(m), to: moveTo(m), ours: position.side === rootSide });
        position.make(m);
      }
      described = { node, sans, steps };
      return described;
    };

    /* ---------------------------------------------------------------- */
    /* Layout                                                            */
    /* ---------------------------------------------------------------- */

    const measure = () => {
      const bounds = stage.getBoundingClientRect();
      const W = Math.round(bounds.width);
      const H = Math.round(bounds.height);
      if (!W || !H) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const copyBounds = copy.getBoundingClientRect();
      // Match the CSS breakpoint (viewport width), not the stage width.
      const compact = !window.matchMedia('(min-width: 1024px)').matches;

      let size: number;
      let cx: number;
      let cy: number;
      let aL: number;
      let aR: number;
      let bT: number;
      let bB: number;
      if (compact) {
        const top = copyBounds.bottom - bounds.top;
        const free = H - top;
        size = Math.max(150, Math.min(W * 0.5, free * 0.46));
        cx = W / 2;
        cy = top + free / 2 + 4;
        aL = aR = W / 2 - 6;
        bT = cy - top + 6;
        bB = H - cy - 8;
      } else {
        const left = copyBounds.right - bounds.left;
        const free = W - left;
        size = Math.max(200, Math.min(420, H * 0.42, free * 0.34));
        cx = left + free / 2;
        cy = H / 2;
        aL = aR = free / 2 - 30;
        bT = bB = H / 2 - 14;
      }
      const h0 = (size / 2) * 1.17;
      aL = Math.max(aL, h0 * 1.25);
      aR = Math.max(aR, h0 * 1.25);
      bT = Math.max(bT, h0 * 1.25);
      bB = Math.max(bB, h0 * 1.25);

      // Rings are scaled superellipses: nearly square hugging the board,
      // rounder as they open out to fill the stage.
      const point = (theta: number, t: number): [number, number] => {
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const a = h0 + ((c > 0 ? aR : aL) - h0) * t;
        const b = h0 + ((s > 0 ? bB : bT) - h0) * t;
        const power = 6 - 3.6 * Math.min(1, t);
        const r = Math.pow(Math.pow(Math.abs(c) / a, power) + Math.pow(Math.abs(s) / b, power), -1 / power);
        return [cx + r * c, cy + r * s];
      };
      const maxPly = tree ? tree.maxPly : depth;
      const ringT = (ply: number) => (ply <= 0 ? 0 : 0.08 + 0.92 * Math.pow((ply - 1) / Math.max(1, maxPly - 1), 0.82));

      const count = tree ? tree.trace.count : 1;
      const x = new Float32Array(count);
      const y = new Float32Array(count);
      const stubX = new Float32Array(count);
      const stubY = new Float32Array(count);
      x[0] = cx;
      y[0] = cy;
      if (tree) {
        const { trace, theta, stubTheta, skipped } = tree;
        for (let i = 1; i < count; i++) {
          const ply = trace.ply[i];
          const [px, py] = point(theta[i], ringT(ply));
          x[i] = px;
          y[i] = py;
          if (skipped[i]) {
            const reach = ply >= maxPly ? ringT(ply) + 0.03 : ringT(ply) + (ringT(ply + 1) - ringT(ply)) * 0.55;
            const [qx, qy] = point(stubTheta[i], reach);
            stubX[i] = qx;
            stubY[i] = qy;
          }
        }
      }

      const rings: Path2D[] = [];
      const ringLabels: Layout['ringLabels'] = [];
      for (let ply = 1; ply <= maxPly; ply++) {
        const ring = new Path2D();
        for (let step = 0; step <= 160; step++) {
          const [px, py] = point((step / 160) * Math.PI * 2, ringT(ply));
          if (step) ring.lineTo(px, py);
          else ring.moveTo(px, py);
        }
        rings.push(ring);
        if (!compact && (ply === 1 || ply % 4 === 0)) {
          const [lx, ly] = point(-0.5, ringT(ply));
          ringLabels.push({ x: lx, y: ly, text: `ply ${ply}` });
        }
      }

      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      settled.width = canvas.width;
      settled.height = canvas.height;
      drawnK = 0;
      layout = { W, H, dpr, size, cx, cy, x, y, stubX, stubY, rings, ringLabels };
      dirty = true;
    };

    /* ---------------------------------------------------------------- */
    /* Tree layer: every line examined so far                             */
    /* ---------------------------------------------------------------- */

    // Lines are added as scroll advances; scrolling back redraws from the start
    // (additive blending makes draw order irrelevant, so batching by style is safe).
    const drawTreeTo = (k: number) => {
      if (!tree || !layout) return;
      const { trace, style, skipped } = tree;
      const { x, y, stubX, stubY, dpr } = layout;
      if (k < drawnK) {
        settledCtx.setTransform(1, 0, 0, 1, 0, 0);
        settledCtx.clearRect(0, 0, settled.width, settled.height);
        drawnK = 0;
      }
      if (k === drawnK) return;
      settledCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      settledCtx.globalCompositeOperation = 'lighter';
      settledCtx.lineCap = 'round';
      for (let index = 0; index < STYLES.length; index++) {
        settledCtx.strokeStyle = STYLES[index].color;
        settledCtx.lineWidth = STYLES[index].width;
        for (let i = drawnK + 1; i <= k; i++) {
          if (index === STYLE_SKIPPED) {
            if (!skipped[i]) continue;
            settledCtx.beginPath();
            settledCtx.moveTo(x[i], y[i]);
            settledCtx.lineTo(stubX[i], stubY[i]);
            settledCtx.stroke();
          } else if (style[i] === index) {
            const parent = trace.parent[i];
            settledCtx.beginPath();
            settledCtx.moveTo(x[parent], y[parent]);
            settledCtx.lineTo(x[i], y[i]);
            settledCtx.stroke();
          }
        }
      }
      settledCtx.globalCompositeOperation = 'source-over';
      drawnK = k;
    };

    /* ---------------------------------------------------------------- */
    /* Board                                                             */
    /* ---------------------------------------------------------------- */

    const squareXY = (sq: number, L: Layout): [number, number] => {
      const cell = L.size / 8;
      const file = sq & 7;
      const rank = sq >> 4;
      const col = flip ? 7 - file : file;
      const row = flip ? rank : 7 - rank;
      return [L.cx - L.size / 2 + col * cell, L.cy - L.size / 2 + row * cell];
    };

    const drawArrow = (L: Layout, from: number, to: number, rgb: string, alpha: number) => {
      const cell = L.size / 8;
      const [fx, fy] = squareXY(from, L);
      const [tx, ty] = squareXY(to, L);
      const x0 = fx + cell / 2;
      const y0 = fy + cell / 2;
      const x1 = tx + cell / 2;
      const y1 = ty + cell / 2;
      const length = Math.hypot(x1 - x0, y1 - y0) || 1;
      const ux = (x1 - x0) / length;
      const uy = (y1 - y0) / length;
      const head = cell * 0.42;
      const endX = x1 - ux * cell * 0.12;
      const endY = y1 - uy * cell * 0.12;
      const neckX = endX - ux * head;
      const neckY = endY - uy * head;
      ctx.strokeStyle = `rgba(${rgb},${alpha})`;
      ctx.fillStyle = `rgba(${rgb},${alpha})`;
      ctx.lineWidth = cell * 0.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0 + ux * cell * 0.2, y0 + uy * cell * 0.2);
      ctx.lineTo(neckX, neckY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(neckX - uy * head * 0.55, neckY + ux * head * 0.55);
      ctx.lineTo(neckX + uy * head * 0.55, neckY - ux * head * 0.55);
      ctx.closePath();
      ctx.fill();
    };

    const drawBoard = (
      L: Layout,
      board: Uint8Array,
      anim: { from: number; to: number; t: number } | null,
      lastMove: { from: number; to: number } | null,
      arrows: Step[],
      arrowAlpha: number,
      scoreWhite: number,
    ) => {
      const cell = L.size / 8;
      const bx = L.cx - L.size / 2;
      const by = L.cy - L.size / 2;

      // Frame, with a soft accent glow so the tree reads as coming from the board.
      ctx.save();
      ctx.shadowColor = `rgba(${ACCENT},0.4)`;
      ctx.shadowBlur = 34;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(bx - 7, by - 7, L.size + 14, L.size + 14);
      ctx.restore();
      ctx.strokeStyle = `rgba(${ACCENT},0.45)`;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 6.5, by - 6.5, L.size + 13, L.size + 13);

      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? LIGHT_SQUARE : DARK_SQUARE;
          ctx.fillRect(bx + col * cell, by + row * cell, cell + 0.5, cell + 0.5);
        }
      }
      if (lastMove) {
        ctx.fillStyle = `rgba(${ACCENT},0.26)`;
        for (const sq of [lastMove.from, lastMove.to]) {
          const [sx, sy] = squareXY(sq, L);
          ctx.fillRect(sx, sy, cell, cell);
        }
      }

      // A king in check glows red — after the final move this is the mate.
      if (!anim) {
        const probe = new Position(fen);
        probe.board.set(board);
        for (const color of [WHITE, BLACK]) {
          let kingSq = -1;
          for (let sq = 0; sq < 120; sq++) if (!(sq & 0x88) && board[sq] === (color | KING)) kingSq = sq;
          if (kingSq < 0 || !probe.attacked(kingSq, color ^ 8)) continue;
          const [kx, ky] = squareXY(kingSq, L);
          const glow = ctx.createRadialGradient(kx + cell / 2, ky + cell / 2, 0, kx + cell / 2, ky + cell / 2, cell * 0.75);
          glow.addColorStop(0, `rgba(${THREAT},0.85)`);
          glow.addColorStop(1, `rgba(${THREAT},0)`);
          ctx.fillStyle = glow;
          ctx.fillRect(kx, ky, cell, cell);
        }
      }

      ctx.font = `600 ${Math.max(7, cell * 0.2)}px ${MONO}`;
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      for (let i = 0; i < 8; i++) {
        const file = 'abcdefgh'[flip ? 7 - i : i];
        const rank = flip ? i + 1 : 8 - i;
        ctx.fillText(file, bx + i * cell + cell * 0.08, by + L.size - cell * 0.08);
        ctx.fillText(String(rank), bx + L.size - cell * 0.2, by + i * cell + cell * 0.26);
      }

      if (arrowAlpha > 0.01) {
        arrows.slice(0, MAX_ARROWS).forEach((arrow, index) => {
          const strength = [0.82, 0.62, 0.46, 0.36][index] * arrowAlpha;
          drawArrow(L, arrow.from, arrow.to, arrow.ours ? ACCENT : THREAT, strength);
        });
      }

      if (pieces) {
        ctx.imageSmoothingQuality = 'high';
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) {
            sq += 7;
            continue;
          }
          const piece = board[sq];
          if (!piece || (anim && sq === anim.from)) continue;
          const image = pieces.get(piece);
          if (!image) continue;
          const [px, py] = squareXY(sq, L);
          if (anim && sq === anim.to) ctx.globalAlpha = 1 - anim.t;
          ctx.drawImage(image, px, py, cell, cell);
          ctx.globalAlpha = 1;
        }
        if (anim) {
          const image = pieces.get(board[anim.from]);
          const [fx, fy] = squareXY(anim.from, L);
          const [tx, ty] = squareXY(anim.to, L);
          if (image) ctx.drawImage(image, fx + (tx - fx) * anim.t, fy + (ty - fy) * anim.t, cell, cell);
        }
      }

      // Evaluation bar, White's share from the bottom.
      const mate = apexMate(scoreWhite);
      const share = mate ? (mate > 0 ? 1 : 0) : 0.5 + 0.5 * Math.tanh(scoreWhite / 350);
      const barX = bx - 22;
      ctx.fillStyle = '#0a0f1c';
      ctx.fillRect(barX, by, 6, L.size);
      ctx.fillStyle = '#e9effd';
      const whiteHeight = L.size * share;
      if (flip) ctx.fillRect(barX, by, 6, whiteHeight);
      else ctx.fillRect(barX, by + L.size - whiteHeight, 6, whiteHeight);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.strokeRect(barX - 0.5, by - 0.5, 7, L.size + 1);
    };

    /* ---------------------------------------------------------------- */
    /* Frame                                                             */
    /* ---------------------------------------------------------------- */

    const label = (text: string, node: number, L: Layout, color: string, bold = false) => {
      const dx = L.x[node] - L.cx;
      const dy = L.y[node] - L.cy;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      ctx.font = `${bold ? 700 : 600} ${bold ? 12 : 10.5}px ${MONO}`;
      ctx.textAlign = ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center';
      ctx.textBaseline = 'middle';
      const tx = L.x[node] + ux * 9;
      const ty = L.y[node] + uy * 11;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(8,11,20,0.92)';
      ctx.strokeText(text, tx, ty);
      ctx.fillStyle = color;
      ctx.fillText(text, tx, ty);
    };

    const strokeLine = (L: Layout, nodes: number[], color: string, width: number, glow = 0) => {
      if (!nodes.length) return;
      ctx.save();
      if (glow) {
        ctx.shadowColor = `rgba(${ACCENT},0.9)`;
        ctx.shadowBlur = glow;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(L.cx, L.cy);
      for (const node of nodes) ctx.lineTo(L.x[node], L.y[node]);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = color;
      for (const node of nodes) {
        ctx.beginPath();
        ctx.arc(L.x[node], L.y[node], width + 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const setText = (ref: { current: HTMLSpanElement | null }, key: keyof typeof hud, value: string) => {
      if (hud[key] === value || !ref.current) return;
      hud[key] = value;
      ref.current.textContent = value;
    };

    /** Scroll share of the search act → number of lines revealed. */
    const linesAt = (t: number) => {
      const { passEnd, passShare } = tree!;
      if (t <= 0) return 0;
      for (let i = 0; i < passEnd.length; i++) {
        if (t > passShare[i]) continue;
        const from = i ? passEnd[i - 1] : 0;
        const start = i ? passShare[i - 1] : 0;
        return Math.round(from + ((t - start) / (passShare[i] - start)) * (passEnd[i] - from));
      }
      return passEnd[passEnd.length - 1];
    };

    const draw = () => {
      const L = layout;
      if (!L) return;
      const p = progress;
      const searchT = clamp01((p - P_SEARCH) / (P_PRUNE - P_SEARCH));
      const pruneT = clamp01((p - P_PRUNE) / (P_COMMIT - P_PRUNE));
      const commitT = clamp01((p - P_COMMIT) / (P_DONE - P_COMMIT));

      ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
      ctx.clearRect(0, 0, L.W, L.H);

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      for (const ring of L.rings) ctx.stroke(ring);

      let board: Uint8Array = rootPosition.board;
      let anim: { from: number; to: number; t: number } | null = null;
      let lastMove: { from: number; to: number } | null = null;
      let arrows: Step[] = [];
      let arrowAlpha = 1;
      let scoreWhite = 0;
      let k = 0;

      if (tree) {
        const { trace } = tree;
        const last = trace.count - 1;
        k = linesAt(searchT);
        shownK = k;
        const searching = k > 0 && k < last;
        const played = Math.min(tree.boards.length - 1, MAX_PLAYED);
        const q = commitT * played;
        const inspected = k > 0 && commitT === 0 && hover > 0 && hover <= k ? hover : -1;

        drawTreeTo(k);
        if (k > 0) {
          ctx.globalAlpha = 1 - 0.62 * pruneT;
          ctx.drawImage(settled, 0, 0, L.W, L.H);
          ctx.globalAlpha = 1;
        }

        ctx.font = `500 9px ${MONO}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(8,11,20,0.8)';
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        for (const ring of L.ringLabels) {
          ctx.strokeText(ring.text, ring.x + 4, ring.y - 3);
          ctx.fillText(ring.text, ring.x + 4, ring.y - 3);
        }

        if (searching) {
          // The newest lines glow, so the eye can follow where the engine is working.
          const recent = new Path2D();
          const newest = new Path2D();
          for (let i = Math.max(1, k - 220); i <= k; i++) {
            const path = i > k - 60 ? newest : recent;
            path.moveTo(L.x[trace.parent[i]], L.y[trace.parent[i]]);
            path.lineTo(L.x[i], L.y[i]);
          }
          ctx.lineWidth = 0.9;
          ctx.strokeStyle = 'rgba(190,220,255,0.3)';
          ctx.stroke(recent);
          ctx.strokeStyle = 'rgba(226,240,255,0.85)';
          ctx.stroke(newest);
        }

        // The engine's answer as of the last pass it has finished.
        let pass = -1;
        for (let i = 0; i < trace.iterations.length; i++) {
          if (trace.iterations[i].nodeCount - 1 <= k) pass = i;
        }
        const finished = pass >= 0 ? trace.iterations[pass] : null;
        const rootScore = finished ? finished.score : trace.iterations.length ? trace.iterations[0].score : 0;
        scoreWhite = tree.rootSide === WHITE ? rootScore : -rootScore;
        let bestNode = -1;
        if (finished && finished.pv.length) {
          for (let i = 1; i <= k && trace.ply[i] === 1; i++) {
            if (trace.move[i] === finished.pv[0]) bestNode = i;
          }
          if (bestNode < 0) {
            for (let i = 1; i <= k; i++) {
              if (trace.parent[i] === 0 && trace.move[i] === finished.pv[0]) {
                bestNode = i;
                break;
              }
            }
          }
        }
        const bestSan = bestNode > 0 ? describe(bestNode).sans[0] : '';

        const focus = inspected > 0 ? inspected : searching ? k : -1;
        const focusLine = focus > 0 ? describe(focus) : null;
        const focusPath = focus > 0 ? pathTo(focus) : [];
        if (focusPath.length) {
          strokeLine(L, focusPath, inspected > 0 ? 'rgba(255,224,150,0.95)' : 'rgba(255,255,255,0.9)', 1.2);
        }
        if (bestNode > 0 && searching && inspected < 0) label(bestSan, bestNode, L, `rgba(${ACCENT},1)`);
        if (focusLine && focusPath.length) {
          const color = inspected > 0 ? 'rgba(255,232,170,0.98)' : 'rgba(255,255,255,0.92)';
          if (focusPath[0] !== bestNode || inspected > 0) label(focusLine.sans[0], focusPath[0], L, color);
        }

        if (pruneT > 0 && tree.pv.length) {
          const shown = tree.pv.slice(0, tree.pvSans.length);
          ctx.globalAlpha = pruneT;
          strokeLine(L, shown, 'rgba(255,255,255,0.98)', 2.4, 22);
          if (inspected < 0) {
            // Per-move labels when the nodes are far enough apart to read;
            // otherwise the whole line once, at its outer end.
            const labelled = shown.slice(0, 6);
            const crowded = labelled.some((node, i) => {
              const before = i ? labelled[i - 1] : -1;
              const px = before < 0 ? L.cx : L.x[before];
              const py = before < 0 ? L.cy : L.y[before];
              return i > 0 && Math.hypot(L.x[node] - px, L.y[node] - py) < 30;
            });
            if (crowded) label(formatLine(fen, tree.pvSans.slice(0, 6)), labelled[labelled.length - 1], L, '#ffffff', true);
            else labelled.forEach((node, i) => label(tree!.pvSans[i], node, L, '#ffffff', true));
          }
          ctx.globalAlpha = 1;
        }

        // Board: root position while searching, then the line played out.
        const pvSteps = tree.pv.length ? describe(tree.pv[Math.min(tree.pv.length, tree.pvSans.length) - 1]).steps : [];
        if (q > 0) {
          const done = Math.min(played, Math.floor(q));
          board = tree.boards[done];
          if (done < played) anim = { from: pvSteps[done].from, to: pvSteps[done].to, t: easeInOut(q - done) };
          if (done > 0) lastMove = pvSteps[done - 1];
        } else if (focusLine) {
          arrows = focusLine.steps;
        } else if (pruneT > 0) {
          arrows = pvSteps.slice(0, MAX_PLAYED);
          arrowAlpha = pruneT;
        }

        // Readout.
        const passNumber = k >= last ? trace.iterations.length : k > 0 ? trace.iter[k] : 0;
        setText(depthRef, 'depth', String(passNumber));
        setText(nodesRef, 'nodes', formatInt(k >= last ? trace.engineNodes : k > 0 ? trace.stamp[k] : 0));
        setText(prunedRef, 'pruned', formatInt(tree.skippedCum[k + 1] - (k > 0 ? 0 : tree.skippedCum[1])));
        setText(bestRef, 'best', finished && bestSan ? `${bestSan}  ${formatEval(scoreWhite)}` : '—');
        let lineText = 'scroll to start the search';
        if (focusLine) {
          const sans = focusLine.sans.slice(0, 6);
          lineText = formatLine(fen, sans) + (focusLine.sans.length > 6 ? ' …' : '');
        } else if (k >= last) {
          lineText = formatLine(fen, tree.pvSans.slice(0, 8));
        }
        setText(lineRef, 'line', lineText);

        wordRefs.current.forEach((word, i) => {
          if (!word) return;
          const lit = i === 0 ? k > 0 : i === 1 ? pruneT > 0 : commitT > 0;
          word.style.color = lit ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.2)';
        });
      }

      drawBoard(L, board, anim, lastMove, arrows, arrowAlpha, scoreWhite);

      if (tree && tree.mate && commitT > 0.9) {
        ctx.globalAlpha = clamp01((commitT - 0.9) / 0.1);
        ctx.font = `700 11px ${MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(8,11,20,0.95)';
        const text = 'C H E C K M A T E';
        ctx.strokeText(text, L.cx, L.cy + L.size / 2 + 16);
        ctx.fillStyle = `rgb(${THREAT})`;
        ctx.fillText(text, L.cx, L.cy + L.size / 2 + 16);
        ctx.globalAlpha = 1;
      }

      if (cueRef.current) cueRef.current.style.opacity = p < 0.025 && !reduced ? '1' : '0';
      stage.style.cursor = tree && hover > 0 && hover <= k && commitT === 0 ? 'crosshair' : '';
    };

    const readProgress = () => {
      if (reduced) return P_COMMIT;
      const bounds = track.getBoundingClientRect();
      const travel = track.offsetHeight - stage.offsetHeight;
      if (travel <= 0) return 0;
      const pinnedTop = parseFloat(getComputedStyle(stage).top) || 0;
      return clamp01((pinnedTop - bounds.top) / travel);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(now - lastFrame, 120);
      lastFrame = now;
      const target = readProgress();
      if (target !== progress) {
        const next = progress + (target - progress) * (1 - Math.exp(-dt / 55));
        progress = Math.abs(target - next) < 0.0004 ? target : next;
        dirty = true;
      }
      if (dirty) {
        dirty = false;
        draw();
      }
    };

    /* ---------------------------------------------------------------- */
    /* Wiring                                                            */
    /* ---------------------------------------------------------------- */

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(stage);
    resizeObserver.observe(copy);
    measure();

    const intersection = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        lastFrame = performance.now();
        dirty = true;
        raf = requestAnimationFrame(frame);
      }
    });
    intersection.observe(track);

    const onPointerMove = (event: PointerEvent) => {
      if (!tree || !layout || event.pointerType !== 'mouse') return;
      const bounds = stage.getBoundingClientRect();
      const px = event.clientX - bounds.left;
      const py = event.clientY - bounds.top;
      const half = layout.size / 2 + 8;
      let nearest = -1;
      if (Math.abs(px - layout.cx) > half || Math.abs(py - layout.cy) > half) {
        let bestDistance = 12 * 12;
        const limit = Math.min(shownK, tree.trace.count - 1);
        for (let i = 1; i <= limit; i++) {
          const dx = layout.x[i] - px;
          const dy = layout.y[i] - py;
          const distance = dx * dx + dy * dy;
          if (distance < bestDistance) {
            bestDistance = distance;
            nearest = i;
          }
        }
      }
      if (nearest !== hover) {
        hover = nearest;
        dirty = true;
      }
    };
    const onPointerLeave = () => {
      if (hover !== -1) {
        hover = -1;
        dirty = true;
      }
    };
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerleave', onPointerLeave);

    loadPieces().then(
      (loaded) => {
        if (disposed) return;
        pieces = loaded;
        dirty = true;
      },
      () => undefined,
    );

    // Let the first paint happen, then load the engine and search.
    const startTimer = window.setTimeout(() => {
      runApex(fen, depth).then(
        (trace) => {
          if (disposed) return;
          tree = buildTree(fen, trace);
          described = null;
          measure();
          if (creditRef.current) {
            creditRef.current.textContent = `${formatInt(trace.engineNodes)} nodes to depth ${trace.depth} in ${Math.max(1, Math.round(trace.elapsedMs))} ms on this device.`;
          }
        },
        () => {
          if (lineRef.current) lineRef.current.textContent = 'engine failed to load';
        },
      );
    }, 80);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(startTimer);
      resizeObserver.disconnect();
      intersection.disconnect();
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.style.cursor = '';
    };
  }, [reduced]);

  const rowLabel = 'w-[58px] shrink-0 uppercase tracking-[0.16em]';
  const dim = { color: 'rgba(255,255,255,0.34)' } as const;

  return (
    <section
      ref={trackRef}
      id="top"
      aria-labelledby="hero-name"
      className="relative"
      style={{ height: reduced ? undefined : '300svh' }}
    >
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[540px] overflow-hidden">
        <div className="cine-grid absolute inset-0" aria-hidden="true" />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="A chess engine's search tree growing around a chessboard as you scroll, ending with the winning line being played."
        />

        <div className="pointer-events-none relative z-[1] mx-auto flex h-full max-w-[1320px] flex-col px-6 lg:justify-center lg:px-10">
          <div
            ref={copyRef}
            className="pointer-events-auto w-full pt-6 text-center lg:w-[min(40%,480px)] lg:pb-4 lg:pt-0 lg:text-left"
          >
            <p
              className="cine-hero-in text-[11.5px] font-semibold uppercase tracking-[0.22em] lg:text-[12.5px]"
              style={{ color: 'var(--os-accent)' }}
            >
              {RECRUITER_PATH}
            </p>
            <h1
              id="hero-name"
              className="cine-hero-in mt-2 whitespace-nowrap text-[clamp(38px,5.2vw,72px)] font-semibold leading-[1.02] tracking-[-0.03em] lg:mt-3"
              style={{ color: 'rgba(255,255,255,0.95)' }}
            >
              James Wright
            </h1>
            <p
              className="cine-hero-in mx-auto mt-3 max-w-[520px] text-[13px] leading-[1.6] lg:mx-0 lg:mt-4 lg:text-[14px]"
              style={{ color: 'rgba(255,255,255,0.66)' }}
            >
              {HERO_PROOF}
            </p>

            <div className="cine-hero-in mt-4 flex flex-wrap justify-center gap-2 lg:mt-6 lg:justify-start lg:gap-2.5">
              {HERO_CTAS.map((cta) => {
                const isPrimary = cta.tone === 'primary';
                const href = cta.href ?? (cta.id === 'resume' ? PROFILE.resumeHref : (cta.anchor ?? '#'));
                const external = Boolean(cta.href) || cta.id === 'resume';
                return (
                  <a
                    key={cta.id}
                    href={href}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="rounded-lg border px-3.5 py-1.5 text-[13px] font-medium transition-colors lg:px-4 lg:py-2 lg:text-[13.5px]"
                    style={
                      isPrimary
                        ? { background: 'var(--os-accent)', borderColor: 'var(--os-accent)', color: '#08101f' }
                        : {
                            borderColor: 'rgba(255,255,255,0.1)',
                            background: 'rgba(15,17,23,0.72)',
                            color: 'rgba(255,255,255,0.82)',
                          }
                    }
                  >
                    {cta.label}
                  </a>
                );
              })}
            </div>

            <p
              className="mt-5 text-[clamp(19px,2.4vw,30px)] font-semibold leading-none tracking-[-0.02em] lg:mt-9"
              aria-label="Search. Prune. Commit."
            >
              {['Search.', 'Prune.', 'Commit.'].map((word, i) => (
                <span
                  key={word}
                  ref={(node) => {
                    wordRefs.current[i] = node;
                  }}
                  aria-hidden="true"
                  className="mr-[0.32em] inline-block transition-colors duration-300 last:mr-0"
                  style={{ color: 'rgba(255,255,255,0.2)' }}
                >
                  {word}
                </span>
              ))}
            </p>

            <div
              className="mt-3 flex flex-col gap-1 font-mono text-[10.5px] leading-[1.5] lg:mt-5 lg:gap-1.5 lg:text-[11px]"
              style={{ color: 'rgba(255,255,255,0.74)' }}
              aria-hidden="true"
            >
              <div className="hidden lg:flex">
                <span className={rowLabel} style={dim}>
                  Game
                </span>
                <span>
                  {ENGINE_POSITION.label} · {ENGINE_POSITION.sideToMove}
                </span>
              </div>
              <div className="flex justify-center gap-4 lg:justify-start lg:gap-0">
                <span className="flex">
                  <span className={rowLabel} style={dim}>
                    Depth
                  </span>
                  <span className="tabular-nums lg:w-[76px]">
                    <span ref={depthRef}>0</span>
                    <span style={dim}> / {ENGINE_POSITION.depth}</span>
                  </span>
                </span>
                <span className="flex">
                  <span className={rowLabel} style={dim}>
                    Nodes
                  </span>
                  <span ref={nodesRef} className="tabular-nums">
                    0
                  </span>
                </span>
              </div>
              <div className="flex justify-center gap-4 lg:justify-start lg:gap-0">
                <span className="flex">
                  <span className={rowLabel} style={dim}>
                    Pruned
                  </span>
                  <span ref={prunedRef} className="tabular-nums lg:w-[76px]" style={{ color: `rgb(${THREAT})` }}>
                    0
                  </span>
                </span>
                <span className="flex">
                  <span className={rowLabel} style={dim}>
                    Best
                  </span>
                  <span ref={bestRef} className="whitespace-pre tabular-nums" style={{ color: '#9ec1ff' }}>
                    —
                  </span>
                </span>
              </div>
              <div className="hidden lg:flex">
                <span className={rowLabel} style={dim}>
                  Line
                </span>
                <span ref={lineRef} className="tabular-nums">
                  scroll to start the search
                </span>
              </div>
            </div>

            <p
              className="mt-4 hidden max-w-[440px] text-[11.5px] leading-[1.6] lg:block"
              style={{ color: 'rgba(255,255,255,0.4)' }}
            >
              Not a video: this is Apex, my C++ chess engine, compiled to WebAssembly and searching live in your
              browser. <span ref={creditRef} />
            </p>
          </div>
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{ background: 'linear-gradient(180deg, transparent, var(--os-bg))' }}
          aria-hidden="true"
        />

        <div
          ref={cueRef}
          className="pointer-events-none absolute bottom-4 left-1/2 z-[1] -translate-x-1/2 transition-opacity duration-300 lg:left-auto lg:right-10 lg:translate-x-0"
          aria-hidden="true"
        >
          <div
            className="flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.24em]"
            style={{ color: 'rgba(255,255,255,0.42)' }}
          >
            Scroll to search
            <span className="cine-scroll-line" />
          </div>
        </div>
      </div>
    </section>
  );
}
