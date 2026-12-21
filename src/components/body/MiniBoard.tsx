'use client';

import { motion, useReducedMotion } from 'framer-motion';

import type { Frame } from './game';

/** Filled glyphs for both sides (coloured in CSS), forced to text rather than emoji. */
const GLYPH = ['', '♟', '♞', '♝', '♜', '♛', '♚'];
const LIGHT = '#8898b8';
const DARK = '#46557a';
const EASE = [0.16, 1, 0.3, 1] as const;

/** A flat board that shows one frame of a game and slides the pieces to the next. */
export default function MiniBoard({ frame, square, label }: { frame: Frame; square: number; label: string }) {
  const still = useReducedMotion();
  const move = still ? { duration: 0 } : { duration: 0.42, ease: EASE };
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-md"
      style={{
        width: square * 8,
        height: square * 8,
        // a8, top left, is a light square.
        background: `conic-gradient(${DARK} 90deg, ${LIGHT} 0 180deg, ${DARK} 0 270deg, ${LIGHT} 0) 0 0 / 25% 25%`,
      }}
      role="img"
      aria-label={label}
    >
      {[0, 1].map((end) => (
        <motion.span
          key={end}
          className="absolute left-0 top-0"
          style={{ width: square, height: square, background: 'rgba(255,208,74,0.5)' }}
          initial={false}
          animate={{
            x: frame.last ? (frame.last[end] % 8) * square : 0,
            y: frame.last ? Math.floor(frame.last[end] / 8) * square : 0,
            opacity: frame.last ? 1 : 0,
          }}
          transition={{ duration: 0 }}
          aria-hidden="true"
        />
      ))}
      {frame.pieces.map((piece) => (
        <motion.span
          key={piece.id}
          className="absolute left-0 top-0 select-none text-center"
          style={{
            width: square,
            height: square,
            fontSize: Math.round(square * 0.83),
            lineHeight: `${square}px`,
            color: piece.white ? '#ffffff' : '#0b0d13',
            textShadow: piece.white ? '0 0 1px #141a2a, 0 1px 2px rgba(0,0,0,0.7)' : '0 1px 0 rgba(255,255,255,0.16)',
          }}
          initial={false}
          animate={{ x: (piece.square % 8) * square, y: Math.floor(piece.square / 8) * square, opacity: piece.gone ? 0 : 1 }}
          transition={move}
          aria-hidden="true"
        >
          {`${GLYPH[piece.kind]}\uFE0E`}
        </motion.span>
      ))}
    </div>
  );
}
