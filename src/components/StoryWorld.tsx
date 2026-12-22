'use client';

import { useEffect, useRef } from 'react';
import { PROFILE } from '@/data/profile';

declare global {
  interface Window {
    mountScrollWorld?: (container: HTMLElement, config: unknown) => void;
  }
}

const SECTIONS = [
  {
    id: 'opening',
    label: 'The Opening',
    still: '/story/assets/poster_1.webp',
    clip: '/story/assets/vid/leg_1.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Duke Math + CS · Software & ML',
    title: 'James Wright',
    body: 'USCF Candidate Master · peaked in the top 100 in the world in Lichess rapid (2538). I build systems and models, then measure whether they actually work.',
    tags: ['Candidate Master', '2 hackathon prizes', 'bioRxiv second author'],
    scroll: 1.7,
    linger: 0.4,
  },
  {
    id: 'middlegame',
    label: 'The Middlegame',
    still: '/story/assets/poster_2.webp',
    clip: '/story/assets/vid/leg_2.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Selected Work',
    title: 'The middlegame is where I live.',
    body: 'An adaptive honeypot for STINGAR, deployed on Duke’s network. MINGL: second author on bioRxiv. Saynario and DataCrawl: two hackathon prizes. Alzheimer’s forecasting with Neural CDEs.',
    tags: ['Honeypots', 'Spatial omics', 'Neural CDEs'],
  },
  {
    id: 'calculation',
    label: 'The Calculation',
    still: '/story/assets/poster_3.webp',
    clip: '/story/assets/vid/leg_3.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Quant / ML',
    title: 'Search, pruning, calculation.',
    body: 'Apex, a chess engine written from scratch (37.4M nodes/s on 14 threads). With one teammate: a real-money Kalshi bot with copula pricing, and a poker bot with Nash push/fold strategies for No Limit, the tournament run by Sequoia, Citadel Securities and OpenAI.',
    tags: ['C++', 'Copula pricing', 'Game theory'],
    linger: 0.45,
  },
  {
    id: 'promotion',
    label: 'The Promotion',
    still: '/story/assets/poster_4.webp',
    clip: '/story/assets/vid/leg_4.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Experience',
    title: 'Five roles. One trajectory.',
    body: 'Software Engineer Intern at Forewarned on STINGAR · Research Assistant, Hickey Lab · Data Science Director, Duke Applied Machine Learning · Project Manager, Duke Impact Investing Group · HackDuke Tech Team. Next: Palantir, Summer 2027.',
    tags: ['Forewarned · STINGAR', 'Hickey Lab', 'Palantir 2027'],
  },
  {
    id: 'yourmove',
    label: 'Your Move',
    still: '/story/assets/poster_5.webp',
    clip: '/story/assets/vid/leg_5.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Endgame',
    title: 'Your move.',
    body: 'Durham, NC · U.S. citizen. Incoming Forward Deployed Infrastructure Engineer Intern at Palantir, Summer 2027.',
    tags: [],
    cta: {
      primary: { label: 'View Resume', href: PROFILE.resumeHref },
      secondary: { label: 'Contact', href: '/#contact' },
    },
    scroll: 1.6,
    linger: 0.5,
  },
];

export default function StoryWorld({ embedded = false }: { embedded?: boolean }) {
  const wrapperRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    // The engine is a classic script exposing window.mountScrollWorld; it builds its
    // own DOM/CSS inside the container and has no unmount API, so mount at most once.
    const mount = () => {
      if (mountedRef.current || !containerRef.current || !window.mountScrollWorld) return;
      mountedRef.current = true;
      window.mountScrollWorld(containerRef.current, {
        ...(embedded ? { nav: false } : { brand: { name: 'James Wright', href: '/' } }),
        hint: 'scroll to play',
        diveScroll: 1.5,
        crossfade: 0.15,
        sections: SECTIONS,
        connectors: [],
      });
    };

    if (window.mountScrollWorld) {
      mount();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-scroll-world]');
    if (existing) {
      existing.addEventListener('load', mount);
      return () => existing.removeEventListener('load', mount);
    }
    const script = document.createElement('script');
    script.src = '/story/scrub-engine.js';
    script.dataset.scrollWorld = 'true';
    script.addEventListener('load', mount);
    document.head.appendChild(script);
    return () => script.removeEventListener('load', mount);
  }, [embedded]);

  useEffect(() => {
    if (!embedded) return;
    // The engine paints on fixed, full-viewport layers sized by its in-flow track.
    // Embedded in the landing page those layers must release once the film's scroll
    // band is spent, or they would sit over every section below; past the boundary
    // the finale has already faded to the page background, so a short opacity
    // transition hands off invisibly. Scrolling back up restores the film.
    const wrapper = wrapperRef.current;
    const film = containerRef.current;
    const skip = skipRef.current;
    if (!wrapper || !film) return;
    let hidden = false;
    const update = () => {
      const rect = wrapper.getBoundingClientRect();
      const done = rect.bottom <= window.innerHeight + 4;
      if (done !== hidden) {
        hidden = done;
        film.style.opacity = done ? '0' : '1';
        film.style.visibility = done ? 'hidden' : 'visible';
      }
      if (skip) {
        const nearEnd = rect.bottom < window.innerHeight * 1.6;
        skip.style.opacity = done || nearEnd ? '0' : '1';
        skip.style.pointerEvents = done || nearEnd ? 'none' : 'auto';
      }
    };
    film.style.transition = 'opacity 0.25s ease';
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [embedded]);

  const skipToContent = () => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    window.scrollTo({ top: wrapper.offsetTop + wrapper.offsetHeight, behavior: 'auto' });
  };

  const film = (
    <div
      ref={containerRef}
      style={{
        ['--sw-bg' as string]: '#0f0f11',
        ['--sw-ink' as string]: 'rgba(255,255,255,0.85)',
        ['--sw-ink-soft' as string]: 'rgba(255,255,255,0.72)',
        ['--sw-accent' as string]: '#4f8ef7',
        // The engine draws for a light page unless told otherwise.
        ['--sw-panel' as string]: 'rgba(12,14,20,0.78)',
        ['--sw-tag-ink' as string]: '#dbe7ff',
        ['--sw-tag-bg' as string]: 'rgba(20,28,46,0.82)',
        ['--sw-on-ink' as string]: '#08101f',
        ['--sw-on-accent' as string]: '#08101f',
      }}
    />
  );

  if (!embedded) return film;

  return (
    <section
      ref={wrapperRef}
      id="top"
      aria-label="Intro film"
      className="story-embed"
      // isolation caps every fixed engine layer inside this stacking context, so the
      // site's sticky header (z-10 in the page context) always paints and stays
      // clickable above the film.
      style={{ position: 'relative', zIndex: 0, isolation: 'isolate' }}
    >
      <style>{'.story-embed .sw-topbar,.story-embed .sw-scrollbar{display:none}'}</style>
      {film}
      <button
        ref={skipRef}
        type="button"
        onClick={skipToContent}
        className="fixed bottom-7 left-6 z-[125] rounded-full border px-4 py-2 text-[10.5px] font-medium uppercase tracking-[0.22em] backdrop-blur-md transition-opacity hover:text-white"
        style={{
          borderColor: 'rgba(255,255,255,0.12)',
          background: 'rgba(10,14,22,0.5)',
          color: 'rgba(255,255,255,0.6)',
        }}
      >
        Skip intro
      </button>
    </section>
  );
}
