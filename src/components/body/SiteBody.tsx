'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { EXPERIENCE } from '@/data/experience';
import { PROJECTS } from '@/data/projects';

import About from './About';
import { SectionHead } from './Command';
import Ending from './Ending';
import { ENDING_BG, INDEX_PROJECTS, INK, PAGE_BG, RAIL_SECTIONS, TERMINAL_BG } from './ink';
import ProjectIndex from './ProjectIndex';
import { Background, Proof } from './Proof';
import Rail from './Rail';
import Roles from './Roles';
import { useContinuedGame } from './useContinuedGame';

interface Props {
  /** Length of the experience chart's axis: months from August 2025 to now. */
  axis: number;
  year: number;
  /** The LeetCode block, rendered on the server and only passed when it is switched on. */
  leetcode?: React.ReactNode;
}

/**
 * Everything below the intro. A rail on the left holds the game from the intro,
 * which Apex plays on one move per section, and the scoresheet that navigates
 * the page; the sections on the right are ordinary markup in normal flow; and
 * the page ends by lifting off its last block.
 */
export default function SiteBody({ axis, year, leetcode }: Props) {
  const game = useContinuedGame(RAIL_SECTIONS.length);
  const { sync } = game;
  /** The section being read, as a row of the rail; -1 above the first. */
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const ending = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = root.current;
    const sheet = page.current;
    const last = ending.current;
    if (!body || !sheet || !last) return;
    const marks = Array.from(body.querySelectorAll<HTMLElement>('[data-rail]'));
    let near = false;
    let frame = 0;

    const read = () => {
      frame = 0;
      // If the visitor went back up and played on, the rail's game follows.
      sync();
      const line = window.innerHeight * 0.55;
      let current = -1;
      marks.forEach((mark, i) => {
        if (mark.getBoundingClientRect().top <= line) current = i;
      });
      // The ending is uncovered, not scrolled to: it counts once a good part of it shows.
      if (sheet.getBoundingClientRect().bottom <= window.innerHeight - last.offsetHeight * 0.4) current = RAIL_SECTIONS.length - 1;
      setActive(current);
    };
    const queue = () => {
      if (near && !frame) frame = window.requestAnimationFrame(read);
    };
    // Nothing is measured, and the engine is not asked for anything, until the
    // page is within a screen and a half: the intro's film has the frame to itself.
    const watcher = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        queue();
      },
      { rootMargin: '150% 0px' },
    );
    watcher.observe(body);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      watcher.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sync]);

  return (
    <div ref={root} style={{ background: ENDING_BG, color: INK.body }}>
      <div ref={page} className="relative z-[1] lg:rounded-b-[36px]" style={{ background: PAGE_BG, boxShadow: '0 40px 80px rgba(0,0,0,0.55)' }}>
        {/* The terminal's colour, carried over the fold and let go of gradually. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
          style={{ background: `linear-gradient(180deg, ${TERMINAL_BG} 0%, ${TERMINAL_BG} 16%, rgba(7,11,20,0) 100%)` }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-[1320px] gap-x-14 px-6 lg:grid-cols-[282px_minmax(0,1fr)] lg:px-8">
          <div className="pt-8 max-lg:hidden">
            <Rail game={game} active={active} />
          </div>

          <div className="min-w-0 pb-24 lg:pb-32">
            <About />

            <section id="experience" data-rail className="scroll-mt-6 pt-24" aria-labelledby="experience-h">
              <SectionHead
                id="experience-h"
                command="git log --graph experience/"
                title="Experience"
                note={`${EXPERIENCE.filter((role) => role.status === 'Active').length} roles running side by side. Each bar is labelled with the main project there.`}
              />
              <Roles axis={axis} />
            </section>

            <section id="projects" data-rail className="scroll-mt-6 pt-28" aria-labelledby="projects-h">
              <div className="flex flex-wrap items-end justify-between gap-x-6">
                <SectionHead
                  id="projects-h"
                  command="ls -l projects/"
                  title="Selected work"
                  note={`${INDEX_PROJECTS.length} of ${PROJECTS.length} projects. Click a row for the story, or the arrow for the full write-up.`}
                />
                <Link href="/projects" className="mb-8 text-[13px] font-semibold" style={{ color: '#c7d9ff' }}>
                  All {PROJECTS.length} projects →
                </Link>
              </div>
              <ProjectIndex />
            </section>

            <section id="proof" data-rail className="scroll-mt-6 pt-28" aria-labelledby="proof-h">
              <SectionHead id="proof-h" command="./stats --all" title="Proof" />
              <Proof />
              {leetcode ? (
                <div id="leetcode" className="scroll-mt-6 pt-14">
                  {leetcode}
                </div>
              ) : null}
            </section>

            <section id="background" data-rail className="scroll-mt-6 pt-28" aria-labelledby="background-h">
              <SectionHead id="background-h" command="cat education.txt stack.txt" title="Background" />
              <Background />
            </section>
          </div>
        </div>
        {/* Where "Contact" links land: the end of the page, which brings the whole ending into view. */}
        <span id="contact" className="pointer-events-none absolute bottom-0 left-0 block h-px w-px" aria-hidden="true" />
      </div>

      <div ref={ending} className="ending-reveal">
        <Ending game={game} year={year} />
      </div>
    </div>
  );
}
