import type { AchievementEntry } from '@/types';

export const ACHIEVEMENTS: AchievementEntry[] = [
  {
    id: 'mingl-preprint',
    label: 'Second author, MINGL preprint',
    detail:
      'Van Batavia, K., Wright, J., Chen, A., Li, Y., Hickey, J. W. “MINGL Quantifies Borders, Gradients, and Heterogeneity in Multicellular Tissue Organization.” bioRxiv, 2026. Now under peer review.',
    href: 'https://www.biorxiv.org/content/10.64898/2026.03.24.713296v1',
    hrefLabel: 'Read the preprint',
  },
  {
    id: 'hackathons',
    label: 'Two hackathon prizes',
    detail:
      'Best Use of ElevenLabs at HackPrinceton 2026 (Saynario) and Best Use of Solana at HackDuke 2026 (DataCrawl, a team app). Both are MLH prizes.',
  },
  {
    id: 'no-limit',
    label: '51st of 231 teams, No Limit',
    detail:
      'Boston regional of No Limit, a bot-building tournament run by Sequoia, Citadel Securities and OpenAI (November 2026), with one teammate.',
  },
  {
    id: 'uscf-cm',
    label: 'USCF Candidate Master',
    detail:
      'Peak USCF 2167 and peak FIDE 1986. Peaked at #41 in the U.S. for age 18 (June 2025). Won 3 national team championships, finished national runner-up twice, and won 6 state championships, including Virginia College State Champion (March 2026).',
  },
  {
    id: 'imc-academy',
    label: 'IMC US Chess Academy finalist',
    detail:
      'Selected as a top 24 finalist of about 1,500 for IMC’s 2026 US Chess Academy; played an exhibition match against Magnus Carlsen and Fabiano Caruana.',
  },
  {
    id: 'chess-online',
    label: 'Online chess rankings',
    detail: 'Top 100 in the world in Lichess rapid (peak 2538, December 2025) and top 0.04% in Chess.com blitz.',
    href: 'https://lichess.org/@/jamesw112106/perf/rapid',
    hrefLabel: 'Lichess profile',
    proofImage: {
      src: '/proof/lichess-top100.png',
      alt: 'Lichess rapid statistics showing rating 2538 and worldwide rank 100',
      caption: 'Lichess rapid at peak · rank 100 worldwide',
    },
  },
  {
    id: 'chess-tournaments',
    label: 'Tournament results',
    detail:
      'Won the Cherry Blossom Classic U2000 with a perfect 9/9 and beat an International Master in round 1 of the 2023 North American Junior U20; both were covered in The Washington Times. Placed 12th of 237 at SuperNationals VIII (May 2025) and 12th at the 2024 National 12th Grade Championship.',
  },
];
