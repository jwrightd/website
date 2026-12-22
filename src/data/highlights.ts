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

/** "By the numbers": proof points a reader can take in at a glance. Every figure is from the resume. */
export const STATS: Stat[] = [
  {
    id: 'acceptor',
    display: '23,400+',
    label: 'Burst connections/s through a Rust acceptor, up from 3,600, with failures cut from 40% to 0 · STINGAR honeypot',
    featured: true,
  },
  {
    id: 'no-llm',
    display: '87.4%',
    label: 'Of a replayed attack workload served with no LLM call · STINGAR honeypot',
    featured: true,
  },
  {
    id: 'apex-nps',
    display: '37.4M',
    label: 'Nodes/s on 14 threads, scaled from 5.5M · Apex chess engine',
    featured: true,
  },
  {
    id: 'mingl-accuracy',
    display: '62 → 82%',
    label: 'Held-out neighborhood-recovery accuracy on 646K cells · MINGL',
    featured: true,
  },
  {
    id: 'hackathons',
    display: '2',
    label: 'Hackathon prizes · Best Use of ElevenLabs at HackPrinceton 2026 (Saynario), Best Use of Solana at HackDuke 2026 (DataCrawl, a team app)',
    featured: true,
  },
  {
    id: 'gpa',
    display: '4.0',
    label: 'GPA · Mathematics and Computer Science, Duke',
    featured: true,
  },
  // Only figures the columns below do not already state: the trades, the tournament placing and the chess rankings live there.
  { id: 'honeypot-hits', display: '3,500', label: 'Hits a day, with about 1,000 deployments · STINGAR honeypot' },
  { id: 'chessvision-map', display: '97.8%', label: 'mAP across 14 classes, YOLOv11 piece detector · ChessVision, co-built' },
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
