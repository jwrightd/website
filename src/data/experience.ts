import type { Experience } from '@/types';

/** In the order the resume lists them. Every figure here is from the resume. */
export const EXPERIENCE: Experience[] = [
  {
    pid: '000',
    role: 'Incoming Forward Deployed Infrastructure Engineer Intern',
    organization: 'Palantir Technologies',
    location: 'New York, NY',
    status: 'Incoming',
    focus: 'New York, NY.',
    period: 'Summer 2027',
  },
  {
    pid: '001',
    role: 'Software Engineer Intern',
    organization: 'Forewarned',
    location: 'Durham, NC',
    status: 'Active',
    focus:
      'Built an adaptive honeypot for STINGAR, a cyberdefense platform used by 70+ universities, that gives believable, protocol-correct answers to attacker commands it has never seen, across 7 protocols. It is live on Duke’s network, with about 1,000 deployments and 3,500 hits a day.',
    period: 'May 2026 – Present',
    tag: 'STINGAR honeypot',
    highlights: [
      'Raised burst throughput from 3,600 to 23,400+ connections/s and cut failures from 40% to 0 with a Rust acceptor',
      'Served 87.4% of a replayed attack workload with no LLM call, cutting latency from 170–3,500 ms to 2–11 ms',
      'Captured traffic on every unused TCP port with an eBPF socket-lookup program that leaves the host’s services alone',
      'Shipped self-updating releases with canary gates, health checks and automatic rollback',
    ],
  },
  {
    pid: '002',
    role: 'Research Assistant',
    organization: 'Hickey Lab, Duke Biomedical Engineering',
    location: 'Durham, NC',
    status: 'Active',
    focus:
      'Co-develop and maintain MINGL, an open-source Python package for spatial-omics analysis (v0.1.0 on PyPI). Second author on its bioRxiv preprint, now under peer review.',
    period: 'September 2025 – Present',
    tag: 'MINGL',
    highlights: [
      'Raised held-out neighborhood-recovery accuracy from 62% to 82% on a 646K-cell dataset by replacing the diagonal Gaussian with count-based models',
      'Implemented 5 probabilistic emission models and tested them on 4.6M+ cells from 3 datasets',
      'Replaced per-cell multiprocessing with batched NumPy scoring to end stalls on Windows, and wrote 70 tests',
    ],
  },
  {
    pid: '003',
    role: 'Data Science Director',
    organization: 'Duke Applied Machine Learning',
    location: 'Durham, NC',
    status: 'Active',
    focus:
      'Help direct data science at Duke’s largest AI/ML club (250+ members, 70+ data scientists, 40+ projects). Previously ML Engineer and Principal Engineer.',
    period: 'September 2025 – Present',
    tag: 'Alzheimer’s forecasting',
    highlights: [
      'Built a Neural Controlled Differential Equation model in JAX and Diffrax to forecast ADAS-Cog13 scores in Alzheimer’s patients from irregularly timed visits',
      'Benchmarked it on patient-disjoint splits: next-visit test R² of −0.22 (linear), 0.69 (Neural CDE) and 0.73 (LSTM)',
      'Wrote the preprocessing that aligned 6,720 MRI DICOM slices with clinical records into 221 visits across 33 patients',
    ],
  },
  {
    pid: '004',
    role: 'Project Manager',
    organization: 'Duke Impact Investing Group',
    location: 'Durham, NC',
    status: 'Active',
    focus:
      'Lead a 3-analyst team for Book Harvest, a Durham children’s literacy nonprofit, analyzing four years of website traffic, Google Analytics demographics and Facebook and Instagram activity. Previously Data Analyst.',
    period: 'September 2025 – Present',
    tag: 'Book Harvest',
    highlights: [
      'For Gradient Health, built a Parquet search pipeline over a 15M+ row de-identified patient dataset, mapping 1,000+ ICD-10 codes to cases',
      'For HayhaBots, ran RoBERTa and VADER sentiment analysis on 4,000+ Discord messages to support growth recommendations',
      'Set the Book Harvest project plan, collected the raw exports, and built an image-metrics dataset from the nonprofit’s social posts',
    ],
  },
  {
    pid: '005',
    role: 'Tech Team',
    organization: 'HackDuke',
    location: 'Durham, NC',
    status: 'Active',
    focus: 'Help maintain hackduke.org, the site for Duke’s annual social-good hackathon; shipped the 2026–27 team page.',
    period: 'October 2026 – Present',
    tag: 'hackduke.org',
  },
];
