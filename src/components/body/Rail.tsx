'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { PROFILE } from '@/data/profile';

import { RAIL_DEPTH, evalShare, evalText, rowText } from './game';
import { ACCENT, INK, RAIL_SECTIONS } from './ink';
import MiniBoard from './MiniBoard';
import { useStepped, type ContinuedGame } from './useContinuedGame';

const SQUARE = 30;

/**
 * The left rail: the game from the intro, played on by Apex one move per
 * section; the scoresheet, which doubles as the page's navigation; and the two
 * links a recruiter wants, always in reach.
 */
export default function Rail({ game, active }: { game: ContinuedGame; active: number }) {
  const still = useReducedMotion() ?? false;
  const { line, status, fromVisitor } = game;
  const last = line.frames.length - 1;
  const shown = Math.min(useStepped(Math.min((active + 1) * 2, last), still), last);
  const look = line.looks[shown];
  const ended = line.end && shown === last ? line.end : null;

  let reading: React.ReactNode;
  if (status === 'offline') reading = 'engine unavailable';
  else if (ended) reading = ended;
  else if (look)
    reading = (
      <>
        eval <span style={{ color: INK.bright }}>{evalText(look)}</span> · depth {look.depth}
      </>
    );
  else reading = status === 'waiting' ? `Apex · depth ${RAIL_DEPTH}` : 'Apex is thinking…';

  return (
    <aside className="sticky top-[88px] pb-10" aria-label="The game, and the sections of this page">
      <div className="flex gap-3">
        {/* Evaluation bar: White's share, from the engine's own score. */}
        <div className="relative w-[10px] overflow-hidden rounded-sm" style={{ background: '#1a1d26', height: SQUARE * 8 }} aria-hidden="true">
          <motion.div
            className="absolute inset-0 origin-bottom"
            style={{ background: '#f3f5f9' }}
            initial={false}
            animate={{ scaleY: evalShare(look) }}
            transition={still ? { duration: 0 } : { duration: 0.5, ease: 'easeOut' }}
          />
        </div>
        <MiniBoard
          key={line.base}
          frame={line.frames[shown]}
          square={SQUARE}
          label={
            shown === 0
              ? `Chess board: ${fromVisitor ? 'your game from the intro' : 'the starting position'}`
              : `Chess board after ${line.plies.slice(0, shown).map((ply) => ply.san).join(' ')}`
          }
        />
      </div>
      <p className="mt-2.5 pl-[22px] font-mono text-[11.5px]" style={{ color: INK.dim }} aria-live="off">
        {reading}
      </p>
      <p className="mt-1 pl-[22px] text-[12px] leading-[1.45]" style={{ color: INK.faint }}>
        {fromVisitor ? 'Your game, played on by Apex.' : 'Apex against itself, live in this tab.'} One move per section.
      </p>

      <nav className="mt-5" aria-label="Sections">
        <ol className="flex flex-col">
          {RAIL_SECTIONS.map((section, i) => {
            const on = i === active;
            const played = i <= active;
            const moves = rowText(line, i);
            return (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={on ? 'location' : undefined}
                  className="grid grid-cols-[112px_minmax(0,1fr)] items-baseline gap-2 rounded-md px-2 py-[7px] transition-colors hover:bg-[rgba(255,255,255,0.05)]"
                  style={{
                    background: on ? 'rgba(134,180,255,0.14)' : undefined,
                    color: on ? '#fff' : played ? INK.body : INK.dim,
                  }}
                >
                  <span className="truncate font-mono text-[12px]" style={{ color: on ? ACCENT : played ? INK.dim : INK.faint }}>
                    {moves || (status === 'ready' || status === 'offline' ? '—' : '· · ·')}
                  </span>
                  <span className="truncate text-[13.5px] font-medium">{section.title}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-6 flex gap-2 text-[13px] font-semibold">
        <a
          href={PROFILE.resumeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg px-4 py-2.5"
          style={{ background: 'var(--os-accent)', color: '#08101f' }}
        >
          Resume
        </a>
        <a href={`mailto:${PROFILE.email}`} className="rounded-lg border px-4 py-2.5" style={{ borderColor: 'rgba(255,255,255,0.16)', color: INK.bright }}>
          Email
        </a>
        <a
          href={PROFILE.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border px-4 py-2.5"
          style={{ borderColor: 'rgba(255,255,255,0.16)', color: INK.bright }}
        >
          GitHub
        </a>
      </div>
    </aside>
  );
}
