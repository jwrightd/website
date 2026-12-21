'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Link from 'next/link';
import { useRef } from 'react';

import { TAGLINE } from '@/data/highlights';
import { PROFILE } from '@/data/profile';

import { Command } from './Command';
import { ACCENT, INK } from './ink';

const STATEMENT = 'I build software at the edge of machine learning, data, and systems.';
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
 * statement, the three results worth knowing first, and what James is looking for.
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
            Two hackathon wins
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            <Link href="/projects/saynario" className={link} style={{ color: '#c7d9ff' }}>
              Saynario
            </Link>{' '}
            at HackPrinceton 2026 ·{' '}
            <Link href="/projects/datacrawl" className={link} style={{ color: '#c7d9ff' }}>
              DataCrawl
            </Link>{' '}
            at HackDuke 2026
          </p>
        </li>
        <li>
          <p className="text-[19px] font-semibold tracking-[-0.01em]" style={{ color: INK.bright }}>
            bioRxiv co-author
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            <Link href="/projects/mingl" className={link} style={{ color: '#c7d9ff' }}>
              MINGL
            </Link>
            , a scverse package for spatial proteomics · Hickey Lab
          </p>
        </li>
        <li>
          <p className="text-[19px] font-semibold tracking-[-0.01em]" style={{ color: INK.bright }}>
            USCF Candidate Master
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.55]" style={{ color: INK.dim }}>
            <a href={LICHESS_RAPID_URL} target="_blank" rel="noopener noreferrer" className={link} style={{ color: '#c7d9ff' }}>
              Peak top 100 Lichess rapid (2538)
            </a>{' '}
            · wrote the engine in the intro
          </p>
        </li>
      </ul>

      <p className="mt-8 flex items-baseline gap-3 text-[14.5px] leading-[1.5]" style={{ color: INK.body }}>
        <span className="relative top-[-1px] h-2 w-2 shrink-0 rounded-full" style={{ background: ACCENT }} aria-hidden="true" />
        {PROFILE.availability}
      </p>
    </section>
  );
}
