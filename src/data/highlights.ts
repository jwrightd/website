import { PROFILE } from '@/data/profile';

export interface Stat {
  id: string;
  /** The figure, exactly as the resume writes it. */
  display: string;
  label: string;
  featured?: boolean;
}

/** One-line positioning shown directly under the name. */
export const POSITIONING = 'Duke Mathematics + Computer Science · Software engineering and machine learning';

/** One-line proof shown directly under the name. */
export const HERO_PROOF = 'Incoming Palantir intern · SWE intern at Forewarned · bioRxiv second author';

/** Short tagline for the line under the opening statement. */
export const TAGLINE =
  'A honeypot that takes about 3,500 hits a day, a chess engine written from scratch, and a co-developed open-source package behind a bioRxiv preprint.';

/**
 * "By the numbers", for the Proof section: figures the rest of the home page does not already give.
 * The honeypot's throughput, Apex's speed, MINGL's accuracy and the prizes are told where the work is.
 * Every figure is from the resume.
 */
export const STATS: Stat[] = [
  {
    id: 'lookup',
    display: '10 µs',
    label: 'Per-command lookups, down from 10 ms, after parsing handlers once and indexing them · STINGAR honeypot',
    featured: true,
  },
  {
    id: 'apex-threads',
    display: '+255 Elo',
    label: '8 search threads against 1, ±76 over 80 games · Apex chess engine',
    featured: true,
  },
  {
    id: 'gpa',
    display: '4.0',
    label: 'GPA · Mathematics and Computer Science, Duke',
    featured: true,
  },
  { id: 'leetcode', display: '460+', label: 'LeetCode problems solved' },
  { id: 'zetamac', display: '134', label: 'Zetamac arithmetic high score' },
];

export const FEATURED_STATS = STATS.filter((stat) => stat.featured);
export const MORE_STATS = STATS.filter((stat) => !stat.featured);

export interface HeroCta {
  id: string;
  label: string;
  /** One word, for a phone, where all four have to share a row. */
  shortLabel?: string;
  /** Where on the page the button goes. */
  anchor?: string;
  /** External or file href (resume, mailto). */
  href?: string;
  tone: 'primary' | 'secondary';
}

export const HERO_CTAS: HeroCta[] = [
  { id: 'resume', label: 'View Resume', shortLabel: 'Resume', anchor: '#resume', href: '/resume.pdf', tone: 'primary' },
  { id: 'projects', label: 'Browse Projects', shortLabel: 'Projects', anchor: '#projects', tone: 'secondary' },
  { id: 'github', label: 'GitHub', href: PROFILE.githubUrl, tone: 'secondary' },
  { id: 'contact', label: 'Contact', anchor: '#contact', tone: 'secondary' },
];

/** No class year: the site states no graduation date. */
export const RECRUITER_PATH = 'Duke Math + CS \u00b7 Software & ML';
