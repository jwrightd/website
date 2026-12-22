'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Link from 'next/link';
import { useRef } from 'react';

import { TAGLINE } from '@/data/highlights';
import { PROFILE } from '@/data/profile';

import { Command } from './Command';
import { ACCENT, INK } from './ink';

const STATEMENT = 'I build systems and models, then measure whether they actually work.';
const LICHESS_RAPID_URL = 'https://lichess.org/@/jamesw112106/perf/rapid';

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return (
    <motion.span style={{ opacity }} className="reveal-word mr-[0.24em] inline-block">
      {children}
    </motion.span>
  );
}

/**
 * The statement lights up a word at a time as it is scrolled through. The
 * markup is the same for everyone; with reduced motion, or without JavaScript,
 * a rule in globals.css simply keeps every word lit.
 */
function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'start 0.45'] });
  const words = STATEMENT.split(' ');
  return (
    <p ref={ref} className="mt-5 max-w-[860px] text-[clamp(30px,4.3vw,62px)] font-semibold leading-[1.04] tracking-[-0.035em]" style={{ color: INK.bright }}>
      {words.map((word, i) => (
        <Word key={`${word}-${i}`} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {word}
        </Word>
      ))}
    </p>
  );
}

const link = 'underline decoration-[rgba(199,217,255,0.4)] underline-offset-[3px] hover:decoration-current';

/**
 * Where the terminal lets go of the page: its voice for one more line, then the
 * statement, the three results worth knowing first, and what comes next.
 */
export default function About() {
  return (
    <section id="about" aria-label="About" className="scroll-mt-6 pt-7">
      <Command>cat about.md</Command>
      <Statement />
      <p className="mt-6 max-w-[640px] text-[17px] leading-[1.55]" style={{ color: INK.body }}>
        {TAGLINE}
      </p>

      <ul className="mt-10 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-3" style={{ borderColor: INK.line }}>
        <li>
          <p className="text-[19px] font-semibold tracking-[-0.01em]" style={{ color: INK.bright }}>
            23,400+ connections/s
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            Burst throughput through a Rust acceptor for the{' '}
            <Link href="/projects/stingar-honeypot" className={link} style={{ color: '#c7d9ff' }}>
              STINGAR honeypot
            </Link>{' '}
            at Forewarned, up from 3,600, with failures cut from 40% to 0
          </p>
        </li>
        <li>
          <p className="text-[19px] font-semibold tracking-[-0.01em]" style={{ color: INK.bright }}>
            Second author, bioRxiv
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            <Link href="/projects/mingl" className={link} style={{ color: '#c7d9ff' }}>
              MINGL
            </Link>
            , an open-source package for spatial-omics analysis · Hickey Lab
          </p>
        </li>
        <li>
          <p className="text-[19px] font-semibold tracking-[-0.01em]" style={{ color: INK.bright }}>
            USCF Candidate Master
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            <a href={LICHESS_RAPID_URL} target="_blank" rel="noopener noreferrer" className={link} style={{ color: '#c7d9ff' }}>
              Peaked in the top 100 in the world in Lichess rapid (2538)
            </a>{' '}
            · wrote{' '}
            <Link href="/projects/apex" className={link} style={{ color: '#c7d9ff' }}>
              Apex
            </Link>
            , the engine in the intro
          </p>
        </li>
      </ul>

      <p className="mt-8 flex items-baseline gap-3 text-[14.5px] leading-[1.5]" style={{ color: INK.body }}>
        <span className="relative top-[-1px] h-2 w-2 shrink-0 rounded-full" style={{ background: ACCENT }} aria-hidden="true" />
        {PROFILE.nextRole}
      </p>
    </section>
  );
}
