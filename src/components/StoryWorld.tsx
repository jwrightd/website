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
    eyebrow: 'Duke Math + CS ’28 · Software & ML',
    title: 'James Wright',
    body: 'USCF Candidate Master · peak top-100 Lichess rapid (2538). I build software at the edge of machine learning, data, and systems.',
    tags: ['Candidate Master', '2× hackathon winner', 'bioRxiv co-author'],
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
    body: 'Saynario — HackPrinceton winner. MINGL — published bioRxiv co-author. DataCrawl — Best Use of Solana. ADNI forecasting with Neural CDEs.',
    tags: ['Voice AI', 'Spatial proteomics', 'Neural CDEs'],
  },
  {
    id: 'calculation',
    label: 'The Calculation',
    still: '/story/assets/poster_3.webp',
    clip: '/story/assets/vid/leg_3.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Quant / ML',
    title: 'Search, pruning, calculation.',
    body: 'Self-built chess engines in C++ and Python (~1500 Elo), Neural CDEs on irregular clinical time series, 15M-row health-data pipelines.',
    tags: ['C++ · Python', 'Neural CDE', '15M rows'],
    linger: 0.45,
  },
  {
    id: 'promotion',
    label: 'The Promotion',
    still: '/story/assets/poster_4.webp',
    clip: '/story/assets/vid/leg_4.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Experience',
    title: 'Four roles. One trajectory.',
    body: 'Code+ SWE on STINGAR cyberdefense · DIIG data analyst · Duke AML · Hickey Lab — seeking Summer 2027 SWE / quant internships.',
    tags: ['Code+ · STINGAR', 'DIIG', 'Summer 2027'],
  },
  {
    id: 'yourmove',
    label: 'Your Move',
    still: '/story/assets/poster_5.webp',
    clip: '/story/assets/vid/leg_5.mp4',
    accent: '#4f8ef7',
    eyebrow: 'Endgame',
    title: 'Your move.',
    body: 'Durham, NC · US citizen, authorized to work in the US. Open to Summer 2027 SWE and quant internships.',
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
        ['--sw-ink-soft' as string]: 'rgba(255,255,255,0.48)',
        ['--sw-accent' as string]: '#4f8ef7',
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
