'use client';

import Link from 'next/link';
import { useState } from 'react';

import { PROFILE } from '@/data/profile';

import { Command } from './Command';
import { evalText } from './game';
import { INK } from './ink';
import MiniBoard from './MiniBoard';
import type { ContinuedGame } from './useContinuedGame';

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard
          ?.writeText(PROFILE.email)
          .then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          })
          .catch(() => undefined);
      }}
      className="rounded-full border px-5 py-3"
      style={{ borderColor: 'rgba(255,255,255,0.18)', color: INK.bright }}
    >
      <span aria-live="polite">{copied ? 'Copied' : 'Copy email'}</span>
    </button>
  );
}

/**
 * The last thing on the page. The page lifts off it rather than scrolling to
 * it, and the game that ran down the rail ends here, with the move handed back.
 */
export default function Ending({ game, year }: { game: ContinuedGame; year: number }) {
  const { line, status } = game;
  const final = line.frames.length - 1;
  const look = line.looks[final];
  const lastPly = line.plies[line.plies.length - 1];
  const whiteToMove = lastPly ? !lastPly.white : line.base.split(' ')[1] !== 'b';

  let verdict: React.ReactNode = null;
  if (line.end) verdict = line.end === 'checkmate' ? 'Checkmate. The game is over.' : 'Stalemate. The game is over.';
  else if (status === 'ready' && look)
    verdict = (
      <>
        {whiteToMove ? 'White' : 'Black'} to move. Apex would play <span style={{ color: INK.bright }}>{look.best}</span>
        <span className="block" style={{ color: INK.dim }}>
          eval {evalText(look)} · depth {look.depth}
        </span>
      </>
    );
  else if (status === 'thinking') verdict = 'Apex is thinking…';

  return (
    <footer className="mx-auto grid max-w-[1320px] items-end gap-x-12 gap-y-10 px-6 pb-9 pt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-8 lg:pt-20">
      <div className="min-w-0">
        <Command>{'mail -s "hello" james'}</Command>
        <h2 className="mt-3 text-[clamp(64px,11.5vw,184px)] font-semibold leading-[0.88] tracking-[-0.055em]" style={{ color: INK.bright }}>
          Your move.
        </h2>
        <p className="mt-6 max-w-[620px] text-[16px] leading-[1.6]" style={{ color: INK.body }}>
          {PROFILE.contactLine}
        </p>
        <p className="mt-2 max-w-[620px] text-[14px] leading-[1.6]" style={{ color: INK.dim }}>
          {PROFILE.nextRole}
        </p>
        <div className="mt-7 flex flex-wrap gap-3 text-[14.5px] font-semibold">
          <a href={`mailto:${PROFILE.email}`} className="rounded-full px-6 py-3" style={{ background: 'var(--os-accent)', color: '#08101f' }}>
            {PROFILE.email}
          </a>
          <CopyEmail />
          <a
            id="resume"
            href={PROFILE.resumeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border px-5 py-3"
            style={{ borderColor: 'rgba(255,255,255,0.18)', color: INK.bright }}
          >
            Resume (PDF)
          </a>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border px-5 py-3"
            style={{ borderColor: 'rgba(255,255,255,0.18)', color: INK.bright }}
          >
            LinkedIn
          </a>
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border px-5 py-3"
            style={{ borderColor: 'rgba(255,255,255,0.18)', color: INK.bright }}
          >
            GitHub
          </a>
        </div>
        <p className="mt-10 text-[12px]" style={{ color: INK.faint }}>
          © {year} {PROFILE.name} ·{' '}
          <Link href="/story" className="underline decoration-[rgba(255,255,255,0.3)] underline-offset-[3px] hover:text-white">
            The same work as a chess film
          </Link>{' '}
          ·{' '}
          <a href="/llms.txt" className="underline decoration-[rgba(255,255,255,0.3)] underline-offset-[3px] hover:text-white">
            AI agents, read this first
          </a>
        </p>
      </div>

      <div className="max-lg:order-first">
        <MiniBoard
          key={line.base}
          frame={line.frames[final]}
          square={38}
          label={`The position the game on this page ends in${line.plies.length ? `, after ${line.plies.map((ply) => ply.san).join(' ')}` : ''}`}
        />
        <p className="mt-3 min-h-[40px] max-w-[304px] font-mono text-[12px] leading-[1.65]" style={{ color: INK.body }}>
          {verdict}
        </p>
        <a href="#top" className="mt-2 inline-block text-[13px] font-medium" style={{ color: '#c7d9ff' }}>
          Play it out against Apex ↑
        </a>
      </div>
    </footer>
  );
}
