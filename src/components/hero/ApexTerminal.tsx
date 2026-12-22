'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  type RefObject,
} from 'react';

import { EDUCATION } from '@/data/education';
import { EXPERIENCE } from '@/data/experience';
import { HERO_PROOF, RECRUITER_PATH } from '@/data/highlights';
import { CONTACT_METHODS, PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { SKILLS } from '@/data/skills';
import { apexBestMove } from '@/lib/apex';
import { Position } from '@/lib/chess-rules';

import {
  START_FEN,
  TONES,
  checkFen,
  echo,
  formatSearch,
  logBlock,
  promptFor,
  type Line,
  type SearchRecord,
  type Seg,
} from './apex-log';

/**
 * The terminal the intro ends in, and the interactive side of the site. It
 * opens on the search behind Apex's last move, runs two commands on its own,
 * and then takes clicks or typing. Nothing here needs typing: every command is
 * also a button.
 */

export const TERMINAL_BG = '#070b14';
export const TERMINAL_BAR = '#0d1322';
export const TERMINAL_TITLE = 'james wright · apex terminal';
export const TERMINAL_DOTS = ['#ff5f57', '#febc2e', '#28c840'];

/** Printed once, under the opening search. */
const ABOUT_APEX: Line = [{ text: '# Apex is my C++ chess engine, compiled to WebAssembly. That search ran in this tab.', tone: 'dim' }];
const CHIP = { background: 'rgba(13,19,34,0.94)', borderColor: 'rgba(134,180,255,0.3)', color: '#cfe0ff' } as const;

const DEPTH = 12;
const MAX_DEPTH = 14;
/** The first few of the home page's index; `projects` links to the rest. */
const FEATURED = PROJECTS.filter((project) => project.featured).slice(0, 6);
const BUTTONS = ['projects', 'experience', 'apex', 'whoami', 'resume', 'contact', 'help'];
const NAMES = ['apex', 'cat', 'cd', 'clear', 'contact', 'exit', 'experience', 'help', 'ls', 'projects', 'resume', 'skills', 'whoami'];

/** The parts of the page under the terminal, by the name a visitor would type. */
const SECTIONS: Array<[name: string, id: string]> = [
  ['about', 'about'],
  ['projects', 'projects'],
  ['experience', 'experience'],
  ['quant', 'quant'],
  ['research', 'research'],
  ['skills', 'skills'],
  ['background', 'background'],
  ['contact', 'contact'],
];

/** Scroll the page to one of its sections. False when this page has no such section. */
function jumpTo(id: string): boolean {
  const target = document.getElementById(id);
  if (!target) return false;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  return true;
}

/** The live game, kept by the scene and read here when a command needs it. */
export interface GameState {
  /** The position on the board now. */
  fen: string;
  /** The game so far, such as "1.e4 Nc6". Empty before the first move. */
  moves: string;
  /** The search behind Apex's last move, or its look at the starting position. */
  search: SearchRecord | null;
}

export interface TerminalHandle {
  /** Re-read the game after a move or a new game. */
  sync(): void;
  /** Run the opening commands. Does nothing the second time. */
  start(): void;
  /** Whether the terminal is the page, or still a picture on the monitor. */
  setLive(live: boolean): void;
}

export interface TerminalMetrics {
  width: number;
  height: number;
  /** Heights of the title bar and the button row. */
  bar: number;
  footer: number;
  /** Where the first line of text starts, from the terminal's top-left corner. */
  x: number;
  y: number;
  cols: number;
  charWidth: number;
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
}

let ruler: CanvasRenderingContext2D | null = null;

/** The terminal's layout, read from the page, so the monitor can be painted to match. */
export function measureTerminal(host: HTMLElement): TerminalMetrics | null {
  const root = host.matches('[data-term="root"]') ? host : host.querySelector<HTMLElement>('[data-term="root"]');
  const bar = root?.querySelector<HTMLElement>('[data-term="bar"]');
  const body = root?.querySelector<HTMLElement>('[data-term="body"]');
  const footer = root?.querySelector<HTMLElement>('[data-term="footer"]');
  if (!root || !bar || !body || !footer || !root.offsetWidth) return null;
  const style = getComputedStyle(body);
  const fontSize = parseFloat(style.fontSize);
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler || !fontSize) return null;
  ruler.font = `${fontSize}px ${style.fontFamily}`;
  const charWidth = ruler.measureText('0000000000').width / 10;
  const left = parseFloat(style.paddingLeft) || 0;
  const rightPad = parseFloat(style.paddingRight) || 0;
  return {
    width: root.offsetWidth,
    height: root.offsetHeight,
    bar: bar.offsetHeight,
    footer: footer.offsetHeight,
    x: body.offsetLeft + left,
    y: body.offsetTop + (parseFloat(style.paddingTop) || 0),
    cols: Math.max(24, Math.floor((body.clientWidth - left - rightPad) / charWidth)),
    charWidth,
    fontSize,
    lineHeight: parseFloat(style.lineHeight) || fontSize * 1.5,
    fontFamily: style.fontFamily,
  };
}

// ── What the commands print ────────────────────────────────────────────────

const spaces = (n: number) => ' '.repeat(Math.max(0, n));

function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && line.length + 1 + word.length > width) {
      out.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) out.push(line);
  return out;
}

const HELP: Array<[label: string, about: string, run?: string]> = [
  ['whoami', 'who this is'],
  ['projects', 'selected work (also: ls)'],
  ['cat <name>', 'one project in detail', 'cat saynario'],
  ['experience', 'where I have worked'],
  ['skills', 'languages and tools'],
  ['apex', 'run my engine on this game'],
  ['apex <fen>', 'or on any position', 'apex startpos'],
  ['apex log', 'the search behind its last move'],
  ['resume', 'open the résumé (PDF)'],
  ['contact', 'email, GitHub, LinkedIn'],
  ['cd <section>', 'jump to that part of the page', 'cd'],
  ['exit', 'leave for the page below'],
  ['clear', 'clear the screen'],
];

const helpLines = (): Line[] =>
  HELP.map(([label, about, run]) => [
    { text: label, run: run ?? label },
    { text: spaces(14 - label.length) + about, tone: 'text' },
  ]);

/** From a command's summary to the full section further down the page. */
const below = (id: string, ...rest: Seg[]): Line => [
  { text: '↓ ', tone: 'dim' },
  { text: `jump to the ${id} section`, href: `#${id}` },
  ...rest,
];

/** How many rows of the screen some lines take once the long ones wrap. */
const rowsOf = (lines: Line[], cols: number) =>
  lines.reduce((rows, line) => rows + Math.max(1, Math.ceil(line.reduce((n, seg) => n + seg.text.length, 0) / cols)), 0);

function goLines(query: string): Line[] {
  const named = (name: string): Seg => ({ text: name, run: `cd ${name}` });
  const list = SECTIONS.flatMap(([name], i): Seg[] => (i ? [{ text: '  ', tone: 'dim' }, named(name)] : [named(name)]));
  const wanted = query.toLowerCase().replace(/^[#~./]+/, '').replace(/\/$/, '');
  if (query === '..' || query === '-') return leaveLines();
  if (!wanted) return [[{ text: 'usage: cd <section>', tone: 'dim' }], list];
  const section = ['top', 'home', 'board'].includes(wanted)
    ? (['the board', 'top'] as const)
    : (SECTIONS.find(([name]) => name === wanted) ?? SECTIONS.find(([name]) => name.startsWith(wanted)));
  if (!section) return [[{ text: `cd: ${query}: no such section. Try one of these:`, tone: 'warn' }], list];
  if (!jumpTo(section[1])) return [[{ text: `cd: ${section[0]} is not on this page`, tone: 'warn' }]];
  return [
    [
      { text: '→ ', tone: 'dim' },
      { text: section[0], href: `#${section[1]}` },
    ],
  ];
}

function leaveLines(): Line[] {
  if (!jumpTo('about')) return [[{ text: 'exit: there is nothing below the terminal on this page', tone: 'warn' }]];
  return [
    [
      { text: 'The terminal stays here. ', tone: 'dim' },
      { text: 'The rest of the site is below ↓', href: '#about' },
    ],
  ];
}

const whoLines = (cols: number): Line[] => [
  // On one line where it fits; a narrow screen would leave the last word on its own.
  ...(cols >= 56
    ? [
        [
          { text: PROFILE.name, tone: 'bright' },
          { text: ` · ${RECRUITER_PATH}`, tone: 'text' },
        ] satisfies Line,
      ]
    : [[{ text: PROFILE.name, tone: 'bright' }] satisfies Line, [{ text: RECRUITER_PATH, tone: 'text' }] satisfies Line]),
  [{ text: HERO_PROOF, tone: 'text' }],
  // The line above already names Palantir; this one adds what it does not.
  [{ text: `${PROFILE.location} · U.S. citizen`, tone: 'dim' }],
];

function projectLines(cols: number): Line[] {
  const nameWidth = Math.max(...FEATURED.map((project) => project.id.length)) + 2;
  const out: Line[] = [];
  for (const project of FEATURED) {
    const name: Seg = { text: project.id, href: `/projects/${project.id}` };
    const gap = spaces(nameWidth - project.id.length);
    if (cols < 72) {
      // Too narrow for the sentence: the short status instead.
      const status = project.status.length > cols - nameWidth ? `${project.status.slice(0, cols - nameWidth - 1)}…` : project.status;
      out.push([name, { text: gap + status, tone: 'text' }]);
      continue;
    }
    wrap(project.outcome, cols - nameWidth).forEach((part, i) => {
      out.push(i === 0 ? [name, { text: gap + part, tone: 'text' }] : [{ text: spaces(nameWidth) + part, tone: 'text' }]);
    });
  }
  out.push(
    below('projects', ...(cols >= 56 ? ([{ text: '  ·  ', tone: 'dim' }, { text: 'write-ups', href: '/projects' }] satisfies Seg[]) : [])),
  );
  return out;
}

function projectDetail(query: string): Line[] {
  const wanted = query.toLowerCase().replace(/^projects\//, '').replace(/\/$/, '').replace(/\.md$/, '');
  const named = (text: string): Seg => ({ text, run: `cat ${text}` });
  if (!wanted) {
    const names = PROJECTS.flatMap((project, i): Seg[] => (i ? [{ text: '  ', tone: 'dim' }, named(project.id)] : [named(project.id)]));
    return [[{ text: 'usage: cat <name>', tone: 'dim' }], names];
  }
  const project =
    PROJECTS.find((item) => item.id === wanted) ??
    PROJECTS.find((item) => item.id.startsWith(wanted)) ??
    PROJECTS.find((item) => item.name.toLowerCase().includes(wanted));
  if (!project) {
    return [
      [
        { text: `cat: ${query}: no such project. `, tone: 'warn' },
        { text: 'projects', run: 'projects' },
        { text: ' lists them.', tone: 'dim' },
      ],
    ];
  }
  const links: Seg[] = [{ text: 'case study', href: `/projects/${project.id}` }];
  for (const link of project.links) links.push({ text: '  ·  ', tone: 'dim' }, { text: `${link.label} ↗`, href: link.href });
  const out: Line[] = [
    [
      { text: project.name, tone: 'bright' },
      { text: ` · ${project.status}`, tone: 'dim' },
    ],
    [{ text: project.outcome, tone: 'text' }],
    [
      { text: 'stack  ', tone: 'dim' },
      { text: project.techStack.slice(0, 6).join(' · '), tone: 'text' },
    ],
  ];
  if (project.myContribution) {
    out.push([
      { text: 'mine   ', tone: 'dim' },
      { text: project.myContribution, tone: 'text' },
    ]);
  }
  out.push([{ text: 'links  ', tone: 'dim' }, ...links]);
  return out;
}

function experienceLines(): Line[] {
  const out: Line[] = [];
  EXPERIENCE.forEach((role, i) => {
    if (i) out.push([]);
    out.push(
      [
        { text: role.role, tone: 'bright' },
        { text: ` · ${role.organization}`, tone: 'text' },
        { text: `  ${role.period}`, tone: 'dim' },
      ],
      [{ text: role.focus, tone: 'text' }],
    );
  });
  out.push([], below('experience'));
  return out;
}

function skillLines(cols: number): Line[] {
  const labelWidth = Math.max(...SKILLS.map((group) => group.category.length)) + 2;
  const out: Line[] = [];
  for (const group of SKILLS) {
    // Too narrow for two columns: the category goes on a line of its own.
    if (cols < 56) {
      out.push([{ text: group.category, tone: 'dim' }], [{ text: group.items.join(' · '), tone: 'text' }]);
      continue;
    }
    wrap(group.items.join(' · '), cols - labelWidth).forEach((part, i) => {
      out.push([
        { text: i === 0 ? group.category + spaces(labelWidth - group.category.length) : spaces(labelWidth), tone: 'dim' },
        { text: part, tone: 'text' },
      ]);
    });
  }
  out.push(below('skills'));
  return out;
}

const contactLines = (): Line[] => [
  ...CONTACT_METHODS.filter((method) => method.id !== 'resume').map(
    (method): Line => [
      { text: method.label.toLowerCase() + spaces(10 - method.label.length), tone: 'dim' },
      { text: method.address, href: method.href },
    ],
  ),
  below('contact'),
];

function resumeLines(opened: boolean): Line[] {
  const school = EDUCATION[0];
  return [
    [
      { text: `${PROFILE.resumeLabel} ↗`, href: PROFILE.resumeHref },
      { text: opened ? '  opened in a new tab' : '  click to open', tone: 'dim' },
    ],
    [{ text: `${school.institution} · ${school.program}`, tone: 'text' }],
  ];
}

function complete(value: string): string | null {
  const parts = value.split(/\s+/);
  if (parts.length === 1) {
    const hits = NAMES.filter((name) => name.startsWith(parts[0].toLowerCase()));
    return hits.length === 1 ? `${hits[0]} ` : null;
  }
  if (parts.length === 2 && (parts[0] === 'cat' || parts[0] === 'open')) {
    const hits = PROJECTS.filter((project) => project.id.startsWith(parts[1].toLowerCase()));
    return hits.length === 1 ? `${parts[0]} ${hits[0].id}` : null;
  }
  if (parts.length === 2 && parts[0] === 'cd') {
    const hits = SECTIONS.filter(([name]) => name.startsWith(parts[1].toLowerCase()));
    return hits.length === 1 ? `cd ${hits[0][0]}` : null;
  }
  return null;
}

// ── Rendering ──────────────────────────────────────────────────────────────

const LINK = 'underline decoration-[rgba(134,180,255,0.42)] underline-offset-[3px] hover:decoration-current';

function Segment({ seg, onRun }: { seg: Seg; onRun: (command: string) => void }) {
  const color = TONES[seg.tone ?? (seg.href || seg.run ? 'accent' : 'text')];
  if (seg.run) {
    const command = seg.run;
    return (
      <button type="button" onClick={() => onRun(command)} className={`${LINK} decoration-dotted`} style={{ color }}>
        {seg.text}
      </button>
    );
  }
  if (seg.href?.startsWith('#')) {
    const id = seg.href.slice(1);
    return (
      <a
        href={seg.href}
        className={LINK}
        style={{ color }}
        onClick={(event) => {
          if (jumpTo(id)) event.preventDefault();
        }}
      >
        {seg.text}
      </a>
    );
  }
  if (seg.href) {
    if (seg.href.startsWith('/') && !seg.href.includes('.')) {
      return (
        <Link href={seg.href} className={LINK} style={{ color }}>
          {seg.text}
        </Link>
      );
    }
    const newTab = /^https?:/.test(seg.href) || seg.href.endsWith('.pdf');
    return (
      <a href={seg.href} className={LINK} style={{ color }} {...(newTab ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {seg.text}
      </a>
    );
  }
  return <span style={{ color }}>{seg.text}</span>;
}

function Row({ line, onRun, fixed = false, entry }: { line: Line; onRun: (command: string) => void; fixed?: boolean; entry?: number }) {
  return (
    <div data-entry={entry} className={fixed ? 'overflow-hidden whitespace-pre' : 'whitespace-pre-wrap break-words'}>
      {line.length ? line.map((seg, i) => <Segment key={i} seg={seg} onRun={onRun} />) : '\u00a0'}
    </div>
  );
}

interface Entry {
  id: number;
  line: Line;
}

export default function ApexTerminal({ game, ref }: { game: RefObject<GameState>; ref?: Ref<TerminalHandle> }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [cols, setCols] = useState(80);
  const [record, setRecord] = useState<SearchRecord | null>(null);
  const [showLog, setShowLog] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [value, setValue] = useState('');
  /** A command being typed out for the visitor, before it runs. */
  const [ghost, setGhost] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [live, setLive] = useState(false);

  // The runner works across renders, so its state lives in refs.
  const colsRef = useRef(80);
  const entriesRef = useRef<Entry[]>([]);
  const logShown = useRef(true);
  const nextId = useRef(1);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const hurry = useRef(false);
  const calm = useRef(false);
  const alive = useRef(true);
  const started = useRef(false);
  const timers = useRef<number[]>([]);
  const history = useRef<string[]>([]);
  const historyAt = useRef(-1);
  /** The first line of the command being answered, so a long answer is read from its start. */
  const block = useRef<number | null>(null);
  /** Reading back: the output scrolls under the pointer. Otherwise the page does. */
  const reading = useRef(false);

  useEffect(() => {
    alive.current = true;
    calm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pendingTimers = timers.current;
    return () => {
      alive.current = false;
      pendingTimers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // Fires once on observe, then on every change of size.
    const observer = new ResizeObserver(() => {
      const metrics = measureTerminal(root);
      if (!metrics || metrics.cols === colsRef.current) return;
      colsRef.current = metrics.cols;
      setCols(metrics.cols);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const push = useCallback((...lines: Line[]) => {
    if (!alive.current) return;
    entriesRef.current = [...entriesRef.current, ...lines.map((line) => ({ id: nextId.current++, line }))];
    setEntries(entriesRef.current);
  }, []);

  // Where the output is scrolled to changes on scroll, not on render, so it lives on the DOM.
  const setReading = useCallback((on: boolean) => {
    reading.current = on;
    if (scrollRef.current) scrollRef.current.style.overflowY = on ? 'auto' : 'hidden';
    rootRef.current?.toggleAttribute('data-reading', on);
  }, []);

  const toPrompt = useCallback(() => {
    setReading(false);
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [setReading]);

  const readBack = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight + 2) return;
    setReading(true);
    el.scrollTop = Math.max(0, el.scrollTop - el.clientHeight * 0.8);
  }, [setReading]);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    rootRef.current?.toggleAttribute('data-above', el.scrollTop > 2);
    // Back at the last line: the page takes the wheel again.
    if (reading.current && el.scrollTop + el.clientHeight >= el.scrollHeight - 2) setReading(false);
  }, [setReading]);

  /** A pause for effect: skipped once the visitor is waiting on a command of their own. */
  const wait = useCallback((ms: number) => {
    if (hurry.current || calm.current || !alive.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      timers.current.push(window.setTimeout(resolve, ms));
    });
  }, []);

  const apex = useCallback(
    async (args: string[]): Promise<Line[]> => {
      const width = colsRef.current;
      const rest = [...args];
      let depth = DEPTH;
      const at = rest.findIndex((arg) => arg === 'depth' || arg === '-d' || arg === '--depth');
      if (at >= 0) {
        const asked = Number(rest[at + 1]);
        if (!Number.isInteger(asked) || asked < 1) return [[{ text: 'apex: depth takes a whole number, such as "apex depth 14"', tone: 'warn' }]];
        depth = Math.min(asked, MAX_DEPTH);
        rest.splice(at, 2);
      }
      const what = rest.join(' ');
      const state = game.current;
      if (what === 'log' || what === 'last') return logBlock(state.search, width).slice(1);

      let fen = state.fen;
      let label = state.moves || 'startpos';
      if (what === 'startpos' || what === 'start') {
        fen = START_FEN;
        label = 'startpos';
      } else if (what) {
        const checked = checkFen(what);
        if ('error' in checked) {
          return [
            [{ text: `apex: ${checked.error}`, tone: 'warn' }],
            [
              { text: 'try ', tone: 'dim' },
              { text: 'apex startpos', run: 'apex startpos' },
              { text: ', or paste a FEN after "apex"', tone: 'dim' },
            ],
          ];
        }
        fen = checked.fen;
        label = fen.split(' ').slice(0, 4).join(' '); // the move counters say nothing about the position
      }
      const position = new Position(fen);
      if (!position.legalMoves().length) {
        return [[{ text: position.inCheck() ? 'apex: that is checkmate, so there is no move to find' : 'apex: that is stalemate, so there is no move to find', tone: 'warn' }]];
      }
      const reply = await apexBestMove(fen, depth).catch(() => null);
      if (!reply) return [[{ text: 'apex: the engine failed to load', tone: 'warn' }]];
      const out = formatSearch({ fen, label, reply }, width, width >= 72 ? 8 : 5);
      if (at >= 0 && depth < Number(args[at + 1])) out.push([{ text: `depth is capped at ${MAX_DEPTH} here, to keep the page responsive`, tone: 'dim' }]);
      return out;
    },
    [game],
  );

  const execute = useCallback(
    async (text: string): Promise<Line[]> => {
      const [first, ...args] = text.split(/\s+/);
      switch (first.toLowerCase()) {
        case 'help':
        case '?':
          return helpLines();
        case 'whoami':
        case 'about':
          return whoLines(colsRef.current);
        case 'ls':
        case 'projects':
          return projectLines(colsRef.current);
        case 'cat':
        case 'open':
          return projectDetail(args.join(' '));
        case 'apex':
          return apex(args);
        case 'contact':
        case 'email':
          return contactLines();
        case 'resume':
        case 'cv':
          return resumeLines(window.open(PROFILE.resumeHref, '_blank', 'noopener') !== null);
        case 'experience':
        case 'work':
          return experienceLines();
        case 'skills':
        case 'stack':
          return skillLines(colsRef.current);
        case 'cd':
        case 'goto':
        case 'go':
          return goLines(args.join(' '));
        case 'exit':
        case 'quit':
        case 'logout':
        case 'q':
          return leaveLines();
        case 'clear':
        case 'cls':
          entriesRef.current = [];
          logShown.current = false;
          setEntries([]);
          setShowLog(false);
          return [];
        default:
          return [
            [
              { text: `${first}: command not found. `, tone: 'warn' },
              { text: 'help', run: 'help' },
              { text: ' lists what works.', tone: 'dim' },
            ],
          ];
      }
    },
    [apex],
  );

  /** Commands run one after another; `auto` ones are typed out first. */
  const submit = useCallback(
    (raw: string, how: 'typed' | 'auto') => {
      const text = raw.trim();
      if (pending.current > 0) hurry.current = true;
      pending.current++;
      queue.current = queue.current
        .then(async () => {
          block.current = null;
          toPrompt();
          if (how === 'auto') {
            for (let i = 1; i <= text.length; i++) {
              if (!alive.current) return;
              setGhost(text.slice(0, i));
              await wait(24 + Math.random() * 36);
            }
            await wait(200);
            setGhost(null);
          }
          const line = echo(text, colsRef.current);
          if (entriesRef.current.length || logShown.current) push([], line);
          else push(line);
          block.current = nextId.current - 1;
          if (!text) return;
          if (history.current[history.current.length - 1] !== text) history.current.push(text);
          for (const out of await execute(text)) {
            push(out);
            await wait(16);
          }
        })
        .catch(() => undefined)
        .then(() => {
          pending.current--;
          if (pending.current === 0) hurry.current = false;
        });
    },
    [execute, push, toPrompt, wait],
  );

  useImperativeHandle(
    ref,
    () => ({
      sync() {
        setRecord(game.current.search);
      },
      start() {
        if (started.current) return;
        started.current = true;
        // The opening commands may run before the first resize report, so measure now.
        const metrics = rootRef.current ? measureTerminal(rootRef.current) : null;
        if (metrics && metrics.cols !== colsRef.current) {
          colsRef.current = metrics.cols;
          setCols(metrics.cols);
        }
        queue.current = queue.current.then(() => wait(450));
        // A short screen has room for one opening command, and the hero has already said who this is.
        const width = colsRef.current;
        const rows = metrics && scrollRef.current ? Math.floor((scrollRef.current.clientHeight - 32) / metrics.lineHeight) : Infinity;
        const log = logShown.current ? rowsOf([...logBlock(game.current.search, width), ABOUT_APEX], width) : 0;
        const listing = 2 + rowsOf(projectLines(width), width);
        if (log + 2 + rowsOf(whoLines(width), width) + listing + 2 <= rows) submit('whoami', 'auto');
        submit('ls projects/', 'auto');
      },
      setLive(on: boolean) {
        setLive(on);
        if (!on) inputRef.current?.blur();
      },
    }),
    [game, submit, wait],
  );

  // Typing anywhere goes to the prompt while the terminal is the page.
  useEffect(() => {
    if (!live) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.length !== 1 || event.key === ' ' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      const bounds = rootRef.current?.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (!bounds || bounds.top > middle || bounds.bottom < middle) return;
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [live]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || reading.current) return;
    // An answer taller than the screen is read from its first line, not its last.
    const first = block.current === null ? null : el.querySelector<HTMLElement>(`[data-entry="${block.current}"]`);
    const top = first ? first.offsetTop - el.offsetTop - 12 : 0;
    if (first && el.scrollHeight - top > el.clientHeight) {
      setReading(true);
      el.scrollTop = top;
    } else {
      el.scrollTop = el.scrollHeight;
    }
    rootRef.current?.toggleAttribute('data-above', el.scrollTop > 2);
  }, [entries, ghost, showLog, record, cols, setReading]);

  const log = useMemo(() => logBlock(record, cols), [record, cols]);
  const shown = ghost ?? value;

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const past = history.current;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (ghost !== null) return;
      historyAt.current = -1;
      setValue('');
      submit(value, 'typed');
    } else if (event.key === 'ArrowUp' && past.length) {
      event.preventDefault();
      historyAt.current = Math.min(historyAt.current + 1, past.length - 1);
      setValue(past[past.length - 1 - historyAt.current]);
    } else if (event.key === 'ArrowDown' && past.length) {
      event.preventDefault();
      historyAt.current = Math.max(historyAt.current - 1, -1);
      setValue(historyAt.current < 0 ? '' : past[past.length - 1 - historyAt.current]);
    } else if (event.key === 'Tab' && !event.shiftKey && value.trim()) {
      const done = complete(value);
      if (done) {
        event.preventDefault();
        setValue(done);
      }
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      submit('clear', 'typed');
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      readBack();
    } else if (event.key === 'PageDown' && scrollRef.current) {
      event.preventDefault();
      scrollRef.current.scrollTop += scrollRef.current.clientHeight * 0.8;
    } else if (event.key === 'Escape') {
      toPrompt();
    }
  };

  const onBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!live || (event.target as HTMLElement).closest('a, button, input')) return;
    if (!window.getSelection()?.isCollapsed) return;
    // On a touch screen only the prompt itself should bring up the keyboard.
    if (window.matchMedia('(pointer: coarse)').matches) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  const run = useCallback((command: string) => submit(command, 'auto'), [submit]);

  return (
    <div
      ref={rootRef}
      data-term="root"
      data-live={live ? '' : undefined}
      className="relative flex h-full w-full flex-col font-mono"
      style={{ background: TERMINAL_BG }}
    >
      <style>
        {'@keyframes term-blink{0%,55%{opacity:1}56%,100%{opacity:0}}@media (prefers-reduced-motion:reduce){.term-cursor{animation:none!important}}' +
          '.term-chip{display:none}[data-live][data-above]:not([data-reading])>.term-chip-up,[data-live][data-reading]>.term-chip-down{display:block}'}
      </style>
      <div
        data-term="bar"
        className="flex h-[38px] shrink-0 items-center gap-3 border-b px-4 text-[11.5px] lg:px-5"
        style={{ background: TERMINAL_BAR, borderColor: 'rgba(255,255,255,0.07)', color: TONES.dim }}
      >
        <span className="flex gap-[7px]" aria-hidden="true">
          {TERMINAL_DOTS.map((dot) => (
            <span key={dot} className="h-[10px] w-[10px] rounded-full" style={{ background: dot }} />
          ))}
        </span>
        <span className="truncate">{TERMINAL_TITLE}</span>
        <a
          href="#about"
          className="ml-auto whitespace-nowrap transition-colors hover:text-[#cfe0ff]"
          onClick={(event) => {
            if (jumpTo('about')) event.preventDefault();
          }}
        >
          <span className="hidden sm:inline">keep scrolling, or </span>exit<span className="hidden sm:inline"> to the rest of the site</span> ↓
        </a>
      </div>

      {/* The page scrolls under the pointer; the output scrolls only once it is asked to. */}
      <button type="button" onClick={readBack} className="term-chip term-chip-up absolute right-4 top-[46px] z-[1] rounded-md border px-2.5 py-1 text-[11.5px]" style={CHIP}>
        ↑ earlier output
      </button>
      <button type="button" onClick={toPrompt} className="term-chip term-chip-down absolute right-4 top-[46px] z-[1] rounded-md border px-2.5 py-1 text-[11.5px]" style={CHIP}>
        ↓ back to the prompt
      </button>

      {/* The gutter is reserved up front: a scrollbar appearing later would narrow lines already laid out. */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-hidden [scrollbar-gutter:stable]"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.18) transparent' }}
        onClick={onBodyClick}
        onScroll={onScroll}
      >
        {/* The same column as the page below, so the text lines up with it. */}
        <div data-term="body" className="mx-auto w-full max-w-[1100px] px-6 pb-4 pt-4 text-[11.5px]/[18px] lg:text-[13px]/[20px]">
          <div role="log" aria-live="polite">
            {showLog && (
              <>
                {log.map((line, i) => (
                  <Row key={i} line={line} onRun={run} fixed />
                ))}
                <Row line={ABOUT_APEX} onRun={run} />
              </>
            )}
            {entries.map((entry) => (
              <Row key={entry.id} entry={entry.id} line={entry.line} onRun={run} />
            ))}
          </div>
          <div className={`flex ${entries.length || showLog ? 'mt-[18px] lg:mt-[20px]' : ''}`}>
            <span className="shrink-0 whitespace-pre" style={{ color: TONES.dim }}>
              {promptFor(cols)}
            </span>
            <span className="relative block h-[18px] min-w-0 flex-1 lg:h-[20px]">
              <input
                ref={inputRef}
                value={shown}
                readOnly={ghost !== null}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={onKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                aria-label="Terminal command"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="go"
                // 16px keeps iOS from zooming the page on focus; it is scaled back down to the terminal's size.
                className="absolute left-0 top-0 block h-[25px] w-[139.13%] origin-top-left scale-[0.71875] bg-transparent p-0 text-[16px] leading-[25px] outline-none lg:h-[20px] lg:w-full lg:scale-100 lg:text-[13px] lg:leading-[20px]"
                style={{ color: TONES.bright, caretColor: TONES.accent }}
              />
              {!focused && (
                <span
                  aria-hidden="true"
                  className="term-cursor pointer-events-none absolute top-[2px] h-[14px] w-[1ch] lg:h-[16px]"
                  style={{ left: `${shown.length}ch`, background: TONES.accent, animation: 'term-blink 1.1s steps(1) infinite' }}
                />
              )}
            </span>
          </div>
        </div>
      </div>

      <div data-term="footer" className="shrink-0 border-t" style={{ background: TERMINAL_BAR, borderColor: 'rgba(255,255,255,0.07)' }}>
        <div className="mx-auto flex w-full max-w-[1100px] flex-wrap items-center gap-1.5 px-6 py-2.5">
          <span className="mr-1 text-[11px] uppercase tracking-[0.16em]" style={{ color: TONES.dim }}>
            Run
          </span>
          {BUTTONS.map((command) => (
            <button
              key={command}
              type="button"
              onClick={() => run(command)}
              className="rounded-md border px-2.5 py-1 text-[12px] transition-colors hover:bg-[rgba(134,180,255,0.14)]"
              style={{ borderColor: 'rgba(134,180,255,0.3)', color: '#cfe0ff' }}
            >
              {command}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
