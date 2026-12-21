'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { HERO_CTAS, HERO_PROOF, RECRUITER_PATH } from '@/data/highlights';
import { PROFILE } from '@/data/profile';
import { apexBestMove } from '@/lib/apex';

import ApexTerminal, { type GameState, type TerminalHandle } from './ApexTerminal';
import { START_FEN } from './apex-log';
import { shareGame } from './game-link';

/**
 * The landing intro. The name, the pitch and the links are plain markup and are
 * there on the first frame. Behind them is a chessboard on a desk, live against
 * Apex; scrolling lifts a knight out of that game, sends it into the monitor,
 * and follows it in, where the monitor turns out to be a real terminal.
 *
 * Three ways to show it:
 *   film   the scroll film, about four screens long.
 *   still  reduced motion: one screen with the board, playable, and the
 *          terminal as an ordinary block under it. Nothing is driven by scroll.
 *   flat   no WebGL, or the 3D code failed to load: the copy, then the terminal.
 *
 * All of three.js is in ./desk-scene, loaded after first paint.
 */

type Mode = 'film' | 'still' | 'flat';

const REDUCED = '(prefers-reduced-motion: reduce)';
const watchReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const isReduced = () => window.matchMedia(REDUCED).matches;
const notReduced = () => false;

/** Below the sticky site header, which is 56px tall. */
const STAGE_HEIGHT = 'h-[calc(100svh-56px)] min-h-[560px]';

export default function DeskHero() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLParagraphElement>(null);
  const evalRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const techRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const termWrapRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<TerminalHandle>(null);
  /** The game as the terminal sees it; the scene keeps it up to date. */
  const game = useRef<GameState>({ fen: START_FEN, moves: '', search: null });

  const reduced = useSyncExternalStore(watchReduced, isReduced, notReduced);
  const [failed, setFailed] = useState(false);
  const mode: Mode = failed ? 'flat' : reduced ? 'still' : 'film';

  // The page below reads the game too: the board in its rail plays on from here.
  useEffect(() => {
    shareGame(game.current);
    return () => shareGame(null);
  }, []);

  // The scene: fetched on its own, so three.js never holds up the copy.
  useEffect(() => {
    if (mode === 'flat') return;
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    import('./desk-scene')
      .then(({ mountDeskScene }) => {
        if (cancelled) return;
        stop = mountDeskScene({
          track,
          stage,
          canvas,
          copy: copyRef.current,
          eyebrow: eyebrowRef.current,
          status: statusRef.current,
          line: lineRef.current,
          stats: statsRef.current,
          evalBar: evalRef.current,
          reset: resetRef.current,
          tech: techRef.current,
          hint: hintRef.current,
          terminal: mode === 'film' ? termWrapRef.current : null,
          handle: () => termRef.current,
          game: game.current,
          still: mode === 'still',
        });
      })
      // No WebGL, or the code did not arrive: the page carries on without the scene.
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [mode]);

  // Without the film the terminal is an ordinary block, live from the start.
  useEffect(() => {
    if (mode === 'film') return;
    termRef.current?.setLive(true);
    termRef.current?.start();
  }, [mode]);

  // With no scene there is no game, so the terminal still opens on a real search.
  useEffect(() => {
    if (mode !== 'flat') return;
    let cancelled = false;
    const state = game.current;
    apexBestMove(START_FEN, 12)
      .then((reply) => {
        if (cancelled || !reply) return;
        state.search = { fen: START_FEN, label: 'startpos', reply };
        termRef.current?.sync();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const film = mode === 'film';
  const flat = mode === 'flat';

  return (
    <>
      <section
        ref={trackRef}
        id="top"
        aria-labelledby="hero-name"
        className="desk-track relative"
        style={{ height: film ? '500svh' : undefined }}
      >
        <div
          ref={stageRef}
          className={`desk-stage overflow-hidden ${flat ? 'relative' : `${film ? 'sticky top-14' : 'relative'} ${STAGE_HEIGHT}`}`}
        >
          {!flat && (
            <canvas
              key={mode}
              ref={canvasRef}
              className="desk-js absolute inset-0 h-full w-full cursor-pointer"
              role="img"
              aria-label="A chessboard on a desk beside a monitor. Click a white piece, then a square, to play against Apex."
            />
          )}

          <div ref={copyRef}>
            {!flat && (
              <>
                <div
                  className="desk-js pointer-events-none absolute inset-0 lg:hidden"
                  style={{ background: 'linear-gradient(180deg, rgba(7,9,14,0.94) 0%, rgba(7,9,14,0.8) 34%, rgba(7,9,14,0) 56%)' }}
                  aria-hidden="true"
                />
                <div
                  className="desk-js pointer-events-none absolute inset-0 hidden lg:block"
                  style={{ background: 'linear-gradient(90deg, rgba(7,9,14,0.92) 0%, rgba(7,9,14,0.7) 32%, rgba(7,9,14,0) 58%)' }}
                  aria-hidden="true"
                />
              </>
            )}
            <div
              className={
                flat
                  ? 'relative mx-auto max-w-[1100px] px-6 py-16'
                  : 'desk-copy pointer-events-none absolute left-6 right-6 top-6 z-[1] max-w-[440px] lg:left-10 lg:right-auto lg:top-1/2 lg:-translate-y-1/2'
              }
            >
              <p className="cine-hero-in text-[11.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--os-accent)' }}>
                {RECRUITER_PATH}
              </p>
              <h1
                id="hero-name"
                className="cine-hero-in mt-2 whitespace-nowrap text-[clamp(36px,5vw,68px)] font-semibold leading-[1.02] tracking-[-0.03em]"
                style={{ color: 'rgba(255,255,255,0.95)' }}
              >
                {PROFILE.name}
              </h1>
              <p className="cine-hero-in mt-3 max-w-[520px] text-[13px] leading-[1.6] lg:text-[14px]" style={{ color: 'rgba(255,255,255,0.68)' }}>
                {HERO_PROOF}
              </p>
              <div className="cine-hero-in pointer-events-auto mt-4 flex flex-wrap gap-2">
                {HERO_CTAS.map((cta) => {
                  const href = cta.href ?? (cta.id === 'resume' ? PROFILE.resumeHref : (cta.anchor ?? '#'));
                  const external = Boolean(cta.href) || cta.id === 'resume';
                  return (
                    <a
                      key={cta.id}
                      href={href}
                      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors sm:px-3.5"
                      style={
                        cta.tone === 'primary'
                          ? { background: 'var(--os-accent)', borderColor: 'var(--os-accent)', color: '#08101f' }
                          : { borderColor: 'rgba(255,255,255,0.12)', background: 'rgba(15,17,23,0.72)', color: 'rgba(255,255,255,0.82)' }
                      }
                    >
                      {cta.shortLabel ? (
                        <>
                          <span className="sm:hidden">{cta.shortLabel}</span>
                          <span className="hidden sm:inline">{cta.label}</span>
                        </>
                      ) : (
                        cta.label
                      )}
                    </a>
                  );
                })}
              </div>

              {!flat && (
                <div
                  className="desk-js pointer-events-auto relative mt-6 max-w-[400px] font-mono text-[11.5px] leading-[1.6]"
                  style={{ color: 'rgba(255,255,255,0.72)' }}
                >
                  <p ref={eyebrowRef} className="uppercase tracking-[0.2em]" style={{ color: 'var(--os-accent)' }}>
                    Play my chess engine
                  </p>
                  <div className="mt-2 grid text-[13px]" style={{ color: 'rgba(255,255,255,0.92)' }}>
                    <p ref={statusRef} className="transition-opacity duration-300" style={{ gridArea: '1 / 1' }} aria-live="polite">
                      Setting up the board…
                    </p>
                    <p ref={lineRef} className="transition-opacity duration-300" style={{ gridArea: '1 / 1', opacity: 0 }} />
                  </div>
                  <p ref={statsRef} className="mt-1 tabular-nums">
                    Make a move to see what the engine does with it.
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: '#1b2336' }} aria-hidden="true">
                    <div ref={evalRef} className="h-full transition-[width] duration-500" style={{ width: '50%', background: '#e9effd' }} />
                  </div>
                  {/* On a phone the button moves up beside the heading, so the copy stays clear of the board. */}
                  <div className="mt-3 flex min-h-[32px] items-center gap-3 max-sm:absolute max-sm:-top-1 max-sm:right-0 max-sm:mt-0 max-sm:min-h-0">
                    <button
                      ref={resetRef}
                      type="button"
                      className="shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11.5px]"
                      style={{ borderColor: 'rgba(255,255,255,0.16)', color: 'rgba(255,255,255,0.8)' }}
                    >
                      New game
                    </button>
                    <span ref={techRef} className="max-sm:hidden" style={{ color: 'rgba(255,255,255,0.4)' }}>
                      Apex · C++ → WebAssembly · in this tab
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {!flat && (
            <p
              ref={hintRef}
              className="desk-js pointer-events-none absolute bottom-6 right-6 font-mono text-[11px] uppercase tracking-[0.2em] lg:right-10"
              style={{ color: 'rgba(255,255,255,0.6)' }}
              aria-hidden="true"
            >
              {film ? 'Make a move · then scroll' : 'Make a move'}
            </p>
          )}

          {film && (
            <div
              ref={termWrapRef}
              className="desk-js absolute inset-0 z-[2] origin-top-left"
              style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none', willChange: 'transform, opacity' }}
            >
              <ApexTerminal ref={termRef} game={game} />
            </div>
          )}
        </div>

        {/* Where "Terminal" links land: the end of the film, with the terminal filling the stage. */}
        {film && (
          <span
            id="terminal"
            className={`desk-js pointer-events-none absolute bottom-0 left-0 block w-px ${STAGE_HEIGHT}`}
            aria-hidden="true"
          />
        )}
      </section>

      {!film && (
        <div
          id="terminal"
          className="relative h-[min(calc(100svh-56px),720px)] min-h-[460px] border-y"
          style={{ borderColor: 'rgba(255,255,255,0.07)' }}
        >
          <ApexTerminal ref={termRef} game={game} />
        </div>
      )}
    </>
  );
}
