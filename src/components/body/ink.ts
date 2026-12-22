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
  // Every step of grey that carries words clears 4.5:1 on the page and on the ending.
  body: 'rgba(255,255,255,0.78)',
  dim: 'rgba(255,255,255,0.64)',
  faint: 'rgba(255,255,255,0.52)',
  line: 'rgba(255,255,255,0.09)',
} as const;

/** The one figure a skimming reader should take from each project, as the project's data gives it. */
export function headline(project: Project) {
  return project.headline;
}

/** The home page lists the projects marked for it, in the order the data lists them. */
export const INDEX_PROJECTS: Project[] = PROJECTS.filter((project) => project.featured);

/** A name short enough for display type. */
export function shortName(project: Project) {
  return project.shortName ?? project.name;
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
  quant: '#7dd3a8',
};

/** The project each role produced, where one has a write-up (experience pid → project id). */
export const ROLE_PROJECT: Record<string, string> = { '001': 'stingar-honeypot', '002': 'mingl', '003': 'adni-ncde' };

/** The page's sections, in order: one row of the rail's scoresheet each. */
export const RAIL_SECTIONS = [
  { id: 'experience', title: 'Experience' },
  { id: 'projects', title: 'Selected work' },
  { id: 'proof', title: 'Proof' },
  { id: 'background', title: 'Background' },
  { id: 'contact', title: 'Your move' },
] as const;
