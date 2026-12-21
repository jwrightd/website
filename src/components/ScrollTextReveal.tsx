import { POSITIONING, TAGLINE } from '@/data/highlights';

import SimpleSectionReveal from './SimpleSectionReveal';

const LICHESS_RAPID_URL = 'https://lichess.org/@/jamesw112106/perf/rapid';

/** The terminal's colours (src/components/hero), so its session reads on into the page. */
const TERMINAL_BG = '#070b14';
const DIM = 'rgba(226,232,245,0.48)';
const BRIGHT = '#ffffff';
const ACCENT = '#86b4ff';

const SECTIONS = ['projects', 'experience', 'quant', 'skills', 'background', 'contact'];

/** One line of the session, printed on the page rather than in the terminal. */
function Prompt({ command, className = '' }: { command: string; className?: string }) {
  return (
    <p className={`font-mono text-[11.5px]/[18px] lg:text-[13px]/[20px] ${className}`} aria-hidden="true">
      <span style={{ color: DIM }}>
        <span className="hidden lg:inline">visitor@jameswright.dev </span>~ ${' '}
      </span>
      <span style={{ color: BRIGHT }}>{command}</span>
    </p>
  );
}

/**
 * The positioning statement between the intro and the stats cards, on one
 * screen so a skimming recruiter reaches the proof points quickly.
 *
 * It is also where the terminal lets go of the page. The intro ends in a
 * terminal, so this section carries on in its voice: the same background,
 * fading into the page's; the same left edge; and two more prompts, one that
 * prints the statement and one that lists the sections below as links.
 */
export default function ScrollTextReveal() {
  return (
    <section id="about" aria-label="Focus" className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
        style={{ background: `linear-gradient(180deg, ${TERMINAL_BG} 0%, ${TERMINAL_BG} 18%, rgba(7,11,20,0) 100%)` }}
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1100px] px-6 pb-12 pt-6">
        <Prompt command="cat about.md" />
        <SimpleSectionReveal>
          <p
            className="mt-5 max-w-[900px] text-[clamp(26px,4.2vw,46px)] font-semibold leading-[1.14] tracking-[-0.02em]"
            style={{ color: 'rgba(255,255,255,0.93)' }}
          >
            I build software at the edge of machine learning, data, and systems.
          </p>
          <p className="mt-4 text-[clamp(12px,1.4vw,14.5px)] tracking-[0.04em]" style={{ color: 'rgba(255,255,255,0.45)' }}>
            {POSITIONING}
          </p>

          <div className="mt-9 grid max-w-[920px] gap-8 sm:grid-cols-2">
            <div>
              <p
                className="text-[clamp(17px,2vw,21px)] font-semibold leading-[1.3] tracking-[-0.01em]"
                style={{ color: 'rgba(255,255,255,0.88)' }}
              >
                Chess-trained intuition. Engineering-first execution.
              </p>
              <p className="mt-3 text-[clamp(12px,1.3vw,13.5px)] tracking-[0.03em]" style={{ color: 'rgba(255,255,255,0.45)' }}>
                USCF Candidate Master ·{' '}
                <a
                  href={LICHESS_RAPID_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-[rgba(199,217,255,0.4)] underline-offset-2"
                  style={{ color: '#c7d9ff' }}
                >
                  Peak top 100 Lichess rapid (2538)
                </a>
              </p>
            </div>
            <div>
              <p
                className="text-[clamp(17px,2vw,21px)] font-semibold leading-[1.3] tracking-[-0.01em]"
                style={{ color: 'rgba(255,255,255,0.88)' }}
              >
                {TAGLINE}
              </p>
              <p className="mt-3 text-[clamp(12px,1.3vw,13.5px)] tracking-[0.03em]" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Four concurrent campus roles · Code+, DIIG, Duke AML, Hickey Lab
              </p>
            </div>
          </div>
        </SimpleSectionReveal>

        <Prompt command="ls" className="mt-10" />
        <nav aria-label="Sections of this page" className="mt-1 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11.5px]/[18px] lg:text-[13px]/[20px]">
          {SECTIONS.map((name) => (
            <a
              key={name}
              href={`#${name}`}
              className="underline decoration-[rgba(134,180,255,0.42)] underline-offset-[3px] hover:decoration-current"
              style={{ color: ACCENT }}
            >
              {name}/
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
