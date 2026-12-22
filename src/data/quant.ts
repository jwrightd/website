export interface QuantSignal {
  id: string;
  title: string;
  detail: string;
  projectId?: string;
  /** External proof link (e.g. live rating profile) shown beside the project link. */
  externalHref?: string;
  externalLabel?: string;
}

/** What a quant reader would look for. Every figure is from the resume. */
export const QUANT_SIGNALS: QuantSignal[] = [
  {
    id: 'kalshi-pricing',
    title: 'Real-money trading on Kalshi',
    detail:
      'Executed 315 multi-leg trades and settled 282, with one teammate. Gaussian and Student-t copula pricing for up to 8 correlated markets, within 1.8×10⁻⁴ of a 500K-sample Monte Carlo.',
    projectId: 'kalshi-rfq',
  },
  {
    id: 'kalshi-postmortem',
    title: 'Calibration, and a postmortem that says what went wrong',
    detail:
      'Brier score 0.142, against 0.177 for the base rate, on 282 settled trades, with a 5.5-point overconfidence bias. An 8.9% average entry edge did not survive settlement: adverse selection led to a 10% loss and a 31% maximum drawdown.',
    projectId: 'kalshi-rfq',
  },
  {
    id: 'no-limit',
    title: 'Poker strategy, with bidding under a 1 ms limit',
    detail:
      'For the No Limit bot tournament: Nash push/fold strategies with tournament-equity payoffs for 2 to 8 players and 15 stack sizes, and flop-auction bidding at a 0.46 ms median per turn under a 1 ms limit. Built with one teammate.',
    projectId: 'no-limit-poker',
  },
  {
    id: 'apex',
    title: 'Search and evaluation',
    detail:
      'Apex, a chess engine written from scratch: about 160 Elo from search changes, each kept only after a 500 to 600 game match, and a neural evaluation trained on 5.3M self-play positions.',
    projectId: 'apex',
  },
];

export const QUANT_COURSEWORK = [
  'Probability (Math 230)',
  'Combinatorics (Math 371)',
  'High-Dimensional Data Analysis (Math 465)',
  'Linear Algebra (Math 221)',
  'Advanced Multivariable Calculus (Math 222)',
] as const;

export const QUANT_SUMMARY =
  'Pricing and risk with real money on Kalshi, a postmortem on a 10% loss, tournament poker strategy with bidding under a 1 ms limit, and a chess engine’s search.';
