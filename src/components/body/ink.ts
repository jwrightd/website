import { PROJECTS } from '@/data/projects';
import type { Project } from '@/types';

/** The terminal's background (src/components/hero), which the page fades out of. */
export const TERMINAL_BG = '#070b14';
export const PAGE_BG = '#0b0c0f';
/** What shows behind the page once it lifts off the ending. */
export const ENDING_BG = '#10131b';
export const ACCENT = '#86b4ff';

export const INK = {
  bright: 'rgba(255,255,255,0.94)',
  body: 'rgba(255,255,255,0.66)',
  dim: 'rgba(255,255,255,0.44)',
  faint: 'rgba(255,255,255,0.26)',
  line: 'rgba(255,255,255,0.09)',
} as const;

/** The one figure a skimming reader should take from each project. All from src/data. */
export interface Headline {
  figure: string;
  caption: string;
}

const HEADLINES: Record<string, Headline> = {
  saynario: { figure: 'Winner', caption: 'HackPrinceton 2026 · Best Use of ElevenLabs' },
  mingl: { figure: 'bioRxiv', caption: 'Named co-author · scverse package' },
  datacrawl: { figure: 'Winner', caption: 'HackDuke 2026 · Best Use of Solana' },
  'adni-ncde': { figure: 'MAE ~7', caption: 'Validation error · next-visit ADAS-13' },
  chessvision: { figure: '90%+', caption: 'Move detection, live, any board angle' },
  chessengine: { figure: '~1500', caption: 'Elo on Lichess · C++ and Python' },
  'fake-news-detection': { figure: '99.5%', caption: 'Test accuracy · WELFake benchmark' },
  co2ldown: { figure: 'Shipped', caption: 'Chrome extension · per-action carbon' },
};

export function headline(project: Project): Headline {
  return HEADLINES[project.id] ?? { figure: project.status, caption: project.proof };
}

const LEAD_IDS = ['saynario', 'mingl', 'datacrawl', 'adni-ncde'];

/** The four flagships first, then everything else in the order the data lists it. */
export const INDEX_PROJECTS: Project[] = [
  ...LEAD_IDS.flatMap((id) => PROJECTS.filter((project) => project.id === id)),
  ...PROJECTS.filter((project) => !LEAD_IDS.includes(project.id)),
];

const SHORT_NAMES: Record<string, string> = {
  'adni-ncde': 'ADNI Neural CDE',
  chessengine: 'Chess Engines',
};

/** A name short enough for display type. */
export function shortName(project: Project) {
  return SHORT_NAMES[project.id] ?? project.name;
}

export function cover(project: Project) {
  return project.media?.[0] ?? null;
}

export const TONE: Record<Project['proofTone'], string> = {
  winner: '#f5c451',
  published: '#7dd3a8',
  research: '#86b4ff',
  systems: '#86b4ff',
  vision: '#c4a1ff',
  engine: '#f59e7a',
  sustainability: '#7dd3a8',
};

/** The project each role produced, where one has a write-up (experience pid → project id). */
export const ROLE_PROJECT: Record<string, string> = { '003': 'adni-ncde', '004': 'mingl' };

/** The page's sections, in order: one row of the rail's scoresheet each. */
export const RAIL_SECTIONS = [
  { id: 'experience', title: 'Experience' },
  { id: 'projects', title: 'Selected work' },
  { id: 'proof', title: 'Proof' },
  { id: 'background', title: 'Background' },
  { id: 'contact', title: 'Your move' },
] as const;
