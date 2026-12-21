'use client';

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The line that draws itself down the page as it scrolls, bright in the open
 * gutters and ghosted where it crosses a content block.
 *
 * It is built so that a scroll step repaints almost nothing. An earlier
 * version drew one page-tall path through an SVG mask with a drop-shadow, and
 * Safari re-rasterised that whole area in software on every step: the page
 * below the intro scrolled at about three frames a second there. So:
 *
 *   - the route is cut into short pieces, and only the piece under the tip
 *     changes on a scroll step, so only its small box is repainted;
 *   - the ghosting over content is worked out once as lengths along each
 *     piece and drawn with dashes, not with a mask;
 *   - the glow is a wide faint stroke, not a filter;
 *   - nothing page-sized is ever faded as a group.
 */

type Point = [number, number];
type Cubic = [Point, Point, Point, Point];
/** A stretch of a piece, as distances along it. */
type Span = [number, number];

// Organic S-curve weaving between the content gutters, as fractions of the
// section's width/height. The path is rebuilt in real pixel coordinates from a
// ResizeObserver, so lengths along it and points on it share one space.
const START: Point = [0.58, 0];
const SEGMENTS: Array<[Point, Point, Point]> = [
  [[0.86, 0.038], [0.92, 0.074], [0.7, 0.108]],
  [[0.48, 0.142], [0.12, 0.158], [0.1, 0.2]],
  [[0.08, 0.244], [0.4, 0.266], [0.6, 0.3]],
  [[0.8, 0.334], [0.92, 0.366], [0.78, 0.404]],
  [[0.64, 0.442], [0.18, 0.452], [0.12, 0.496]],
  [[0.07, 0.536], [0.34, 0.56], [0.52, 0.596]],
  [[0.7, 0.632], [0.88, 0.66], [0.8, 0.7]],
  [[0.72, 0.74], [0.26, 0.75], [0.16, 0.792]],
  [[0.07, 0.83], [0.3, 0.856], [0.46, 0.892]],
  [[0.62, 0.928], [0.7, 0.962], [0.56, 1]],
];

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** One cubic as the two cubics that trace its first and second half. */
function halve([p0, c1, c2, p3]: Cubic): [Cubic, Cubic] {
  const a = mid(p0, c1);
  const b = mid(c1, c2);
  const c = mid(c2, p3);
  const d = mid(a, b);
  const e = mid(b, c);
  const m = mid(d, e);
  return [
    [p0, a, d, m],
    [m, e, c, p3],
  ];
}

/** The route in pixels, as short pieces in drawing order: four to each curve. */
function buildPieces(w: number, h: number): string[] {
  const px = ([fx, fy]: Point): Point => [fx * w, fy * h];
  const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const pieces: string[] = [];
  let from = px(START);
  for (const [c1, c2, p] of SEGMENTS) {
    for (const half of halve([from, px(c1), px(c2), px(p)])) {
      for (const [a, b, c, d] of halve(half)) pieces.push(`M ${at(a)} C ${at(b)}, ${at(c)}, ${at(d)}`);
    }
    from = px(p);
  }
  return pieces;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Piece {
  /** Where this piece starts along the whole route, and how long it is. */
  start: number;
  length: number;
  /** The stretches in the open, and the stretches over a content block. */
  bright: Span[];
  dim: Span[];
  path: SVGPathElement;
  glow: SVGPathElement;
  line: SVGPathElement;
  faint: SVGPathElement;
  /** How much of it is drawn right now; -1 before the first draw. */
  shown: number;
}

// How visible the trail is while crossing a content block. Kept near-invisible:
// a bright streak over text reads as a rendering bug.
const DIM_OPACITY = 0.1;
const DIM_PAD = 18;
/** How finely each piece is checked against the content blocks, in pixels. */
const STEP = 4;
/** Dashes that show nothing: no dash, then a gap longer than any piece. */
const HIDDEN = '0 100000';

/** Show only what lies inside `spans`, and only as far as `upTo` along the piece. */
function setDashes(path: SVGPathElement, spans: Span[], upTo: number) {
  const parts: number[] = [];
  let first = 0;
  let cursor = 0;
  for (const [a, b] of spans) {
    if (a >= upTo) break;
    const end = Math.min(b, upTo);
    if (parts.length) parts.push(a - cursor);
    else first = a;
    parts.push(end - a);
    cursor = end;
  }
  if (!parts.length) {
    path.setAttribute('stroke-dasharray', HIDDEN);
    path.setAttribute('stroke-dashoffset', '0');
    return;
  }
  parts.push(100000);
  path.setAttribute('stroke-dasharray', parts.map((n) => n.toFixed(1)).join(' '));
  // A negative offset starts the pattern that far along the path.
  path.setAttribute('stroke-dashoffset', (-first).toFixed(1));
}

export default function ScrollPath() {
  const prefersReducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [geometry, setGeometry] = useState<{ w: number; h: number; rects: Rect[] } | null>(null);
  const layout = useRef<{ total: number; pieces: Piece[] } | null>(null);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start 0.72', 'end 0.92'],
  });
  const pathLength = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    mass: 0.4,
    restDelta: 0.001,
  });

  // Measure the section size and the content blocks the trail should ghost
  // through. Blocks live in the sibling content column, so rects are relative
  // to this wrapper (which is inset-0 of the same parent).
  useEffect(() => {
    const node = wrapperRef.current;
    const host = node?.parentElement;
    if (!node || !host) return;
    const measure = () => {
      const base = node.getBoundingClientRect();
      const rects: Rect[] = [];
      host.querySelectorAll('section > *').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        rects.push({
          x: r.left - base.left - DIM_PAD,
          y: r.top - base.top - DIM_PAD,
          w: r.width + DIM_PAD * 2,
          h: r.height + DIM_PAD * 2,
        });
      });
      setGeometry({ w: base.width, h: base.height, rects });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const dotX = useMotionValue(0);
  const dotY = useMotionValue(0);
  // Target visibility for the dot: ghosted while it travels over content.
  const dotDim = useMotionValue(1);

  /** Draw the route as far as the scroll has reached, and put the dot on its tip. */
  const sync = useCallback(() => {
    const current = layout.current;
    if (!current || !current.pieces.length) return;
    const progress = prefersReducedMotion ? 1 : Math.min(1, Math.max(0, pathLength.get()));
    const drawn = current.total * progress;
    let tip = current.pieces[0];
    for (const piece of current.pieces) {
      if (drawn >= piece.start) tip = piece;
      const local = Math.min(piece.length, Math.max(0, drawn - piece.start));
      // Every piece but the one under the tip is already as it should be.
      if (local === piece.shown) continue;
      piece.shown = local;
      setDashes(piece.line, piece.bright, local);
      setDashes(piece.glow, piece.bright, local);
      setDashes(piece.faint, piece.dim, local);
    }
    const along = Math.min(tip.length, Math.max(0, drawn - tip.start));
    const point = tip.path.getPointAtLength(along);
    dotX.set(point.x);
    dotY.set(point.y);
    dotDim.set(tip.dim.some(([a, b]) => along >= a && along <= b) ? 0.12 : 1);
  }, [prefersReducedMotion, pathLength, dotX, dotY, dotDim]);
  useMotionValueEvent(pathLength, 'change', sync);

  // Once the pieces are in the page at a new size: measure each one, find
  // where it crosses a content block, and draw the ghost of the route ahead.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !geometry) {
      layout.current = null;
      return;
    }
    const overContent = (p: DOMPoint) =>
      geometry.rects.some((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    const pieces: Piece[] = [];
    let start = 0;
    svg.querySelectorAll<SVGGElement>('g[data-piece]').forEach((group) => {
      const [path, glow, line, faint] = Array.from(group.children) as SVGPathElement[];
      const length = path.getTotalLength();
      const bright: Span[] = [];
      const dim: Span[] = [];
      let from = 0;
      let over = overContent(path.getPointAtLength(0));
      for (let at = STEP; at < length; at += STEP) {
        const next = overContent(path.getPointAtLength(at));
        if (next === over) continue;
        (over ? dim : bright).push([from, at]);
        from = at;
        over = next;
      }
      (over ? dim : bright).push([from, length]);
      setDashes(path, bright, length);
      pieces.push({ start, length, bright, dim, path, glow, line, faint, shown: -1 });
      start += length;
    });
    layout.current = { total: start, pieces };
    sync();
  }, [geometry, sync]);

  const dotDimSmooth = useSpring(dotDim, { stiffness: 170, damping: 26 });
  const dotEndsFade = useTransform(pathLength, [0, 0.015, 0.985, 1], [0, 1, 1, 0]);
  const dotOpacity = useTransform(() => dotEndsFade.get() * dotDimSmooth.get());

  const pieces = geometry ? buildPieces(geometry.w, geometry.h) : null;

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    >
      {pieces && geometry && (
        <svg ref={svgRef} className="h-full w-full" fill="none">
          <defs>
            {/* In page pixels, so the colour runs down the whole route and not down each piece. */}
            <linearGradient id="scroll-path-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={geometry.h}>
              <stop offset="0" stopColor="#f4f7ff" stopOpacity="0.75" />
              <stop offset="0.55" stopColor="#dde4f2" stopOpacity="0.6" />
              <stop offset="1" stopColor="#e8dcb8" stopOpacity="0.5" />
            </linearGradient>
          </defs>
          {/* Each piece, back to front: the faint ghost of the route ahead, the
              glow, the drawn line, and the drawn line where it crosses content.
              All start hidden; the dashes are set once the pieces are measured. */}
          {pieces.map((d, index) => (
            <g key={index} data-piece="">
              <path d={d} stroke="rgba(255,255,255,0.07)" strokeWidth={1} strokeDasharray={HIDDEN} />
              <path d={d} stroke="rgba(190,210,255,0.09)" strokeWidth={7} strokeDasharray={HIDDEN} />
              <path d={d} stroke="url(#scroll-path-gradient)" strokeWidth={1.6} strokeDasharray={HIDDEN} />
              <path
                d={d}
                stroke="url(#scroll-path-gradient)"
                strokeOpacity={DIM_OPACITY}
                strokeWidth={1.6}
                strokeDasharray={HIDDEN}
              />
            </g>
          ))}
        </svg>
      )}
      {pieces && !prefersReducedMotion && (
        <motion.div
          className="absolute left-0 top-0 -ml-1 -mt-1 h-2 w-2 rounded-full"
          style={{
            // Moved with a transform, so following the tip never causes layout.
            x: dotX,
            y: dotY,
            opacity: dotOpacity,
            background: '#ffffff',
            boxShadow: '0 0 14px 3px rgba(220,232,255,0.65)',
          }}
        />
      )}
    </div>
  );
}
