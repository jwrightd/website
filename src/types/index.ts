export interface ProjectLink {
  label: string;
  href: string;
  kind: 'github' | 'demo' | 'devpost' | 'writeup' | 'paper' | 'live';
}

export type ProjectBadge =
  | 'Winner'
  | 'Preprint'
  | 'Research'
  | 'Systems'
  | 'ML'
  | 'Quant'
  | 'Data Pipeline'
  | 'Computer Vision'
  | 'Chess Engine';

export interface ProjectMedia {
  src: string;
  alt: string;
  caption?: string;
  type?: 'image' | 'video';
  poster?: string;
  /**
   * For a chart or figure: its own shape as a CSS aspect ratio ('2507 / 905'). It is then shown
   * whole, with its caption, instead of being cropped to the 16:10 frame a screenshot gets.
   */
  aspect?: string;
}

export interface Project {
  id: string;
  name: string;
  /** A name short enough for the display type of the home page's index. */
  shortName?: string;
  /** What it is, in one plain line, for a reader who has never heard of it. */
  what: string;
  /** When it was built, as the resume dates it. */
  period: string;
  category: string;
  status: string;
  /** The one figure a skimming reader should take away, and what it is. */
  headline: { figure: string; caption: string };
  outcome: string;
  proof: string;
  proofTone: 'winner' | 'published' | 'research' | 'systems' | 'vision' | 'engine' | 'quant';
  badges?: ProjectBadge[];
  /** Listed in the home page's index; the rest are on /projects. */
  featured?: boolean;
  summary: string;
  overview: string;
  problem: string;
  approach: string[];
  technicalChallenge: string;
  result: string;
  techStack: string[];
  links: ProjectLink[];
  media?: ProjectMedia[];
  /** Personal scope on collaborative repos — shown in case studies. */
  myContribution?: string;
}

export interface Experience {
  pid: string;
  role: string;
  organization: string;
  location?: string;
  /** Incoming: accepted, with a start date still ahead. */
  status: 'Active' | 'Completed' | 'Incoming';
  focus: string;
  period: string;
  /** What the role's bar is labelled with on the time chart: the main thing built there. */
  tag?: string;
  highlights?: string[];
}

export interface Skill {
  category: string;
  items: string[];
}

export interface EducationEntry {
  id: string;
  institution: string;
  location: string;
  program: string;
  /** Left out for schools: the site states no graduation date. */
  period?: string;
  coursework?: string[];
}

export interface AchievementEntry {
  id: string;
  label: string;
  detail: string;
  /** External proof link (e.g. live rating profile). */
  href?: string;
  hrefLabel?: string;
  /** Screenshot evidence rendered inside the achievement card. */
  proofImage?: {
    src: string;
    alt: string;
    caption?: string;
  };
}

export interface NeetCodeProblem {
  slug: string;
  name: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface LeetCodeTopicProgress {
  topic: string;
  solved: number;
  total: number;
}

export interface LeetCodeProgress {
  totalRepoSolved: number;
  neetcodeSolved: number;
  neetcodeTotal: number;
  percent: number;
  byTopic: LeetCodeTopicProgress[];
  byDifficulty: Record<'Easy' | 'Medium' | 'Hard', number>;
  lastSynced: string | null;
}

export interface ContactMethod {
  id: 'email' | 'github' | 'linkedin' | 'resume';
  label: string;
  address: string;
  href: string;
  iconName: string;
  dot: string;
  subject: string;
  body: string;
  actionLabel: string;
  copyValue?: string;
}
