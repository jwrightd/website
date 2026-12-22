import type { Project } from '@/types';

/**
 * Every project, in the order the site shows them. The facts come from James's resumes:
 * each write-up was drafted from them and then checked against them claim by claim.
 * Private repositories are not linked.
 */
export const PROJECTS: Project[] = [
  {
    id: 'stingar-honeypot',
    name: 'Adaptive Honeypot for STINGAR',
    shortName: 'STINGAR Honeypot',
    period: 'Forewarned · May 2026 – Present',
    category: 'Security infrastructure',
    status: 'Deployed on Duke’s network',
    headline: { figure: '23,400+', caption: 'Connections/s burst throughput, up from 3,600' },
    outcome: 'Raised burst throughput from 3,600 to 23,400+ connections/s and served 87.4% of a replayed attack workload with no LLM call, cutting latency from 170–3,500 ms to 2–11 ms.',
    proof: 'About 1,000 deployments',
    proofTone: 'systems',
    badges: ['Systems'],
    featured: true,
    summary: 'Internship work at Forewarned: an adaptive honeypot for STINGAR (70+ universities) that answers attacker commands it has never seen across 7 protocols.',
    overview:
      'Internship work at Forewarned (Software Engineer Intern, May 2026 to present): an adaptive Cowrie-based honeypot for STINGAR, a cyberdefense platform used by 70+ universities. It gives believable, protocol-correct answers to attacker commands it has never seen across 7 protocols (SSH, Telnet, HTTP, FTP, SMTP, SMB, RDP). It is deployed on Duke’s network, with about 1,000 deployments and 3,500 hits a day.',
    problem:
      'A honeypot has to pass for a real machine: it must answer commands it has never seen, correctly for the protocol and without the timing or banner mismatches that give it away. It also has to keep accepting connections when they arrive in bursts.',
    approach: [
      'Used a two-tier LLM pipeline (a fast model answers live, a larger model refines, validates and caches the response) and designed a 6-tier response funnel: exact, family, semantic, predictive prewarm, bounded generation, template.',
      'Added a connection acceptor in Rust (SO_REUSEPORT listeners, SCM_RIGHTS socket handoff, rendezvous hashing) in front of a pool of Python workers.',
      'Wrote an eBPF sk_lookup program that captures traffic on every unused TCP port while leaving the host’s own services alone, and built a front door that fingerprints opening bytes and puts all 7 protocols behind one endpoint.',
      'Profiled adaptive mode under load and moved blocking polls off the event loop. Parsing handlers once and indexing them cut per-command lookups from 10 ms to 10 μs; batching events cut sidecar traffic from 3,319 requests to 204.',
      'Built a fleet release pipeline where canaries gate promotion and updates roll back automatically when health checks fail, and provisioned a campus testbed on GCP in Terraform with isolated VPCs and a hard billing kill switch.',
    ],
    technicalChallenge:
      'Staying believable to an attacker who is looking for tells: an adversarial LLM agent that probes timing and banner mismatches found 7 fingerprinting tells, all since removed, and took the realism test suite from 25% to 100%.',
    result:
      'Deployed on Duke’s network, with about 1,000 deployments and 3,500 hits a day. On 4 cores, the Rust acceptor took an 8,192-connection burst from 3,500–3,700/s with 39–40% failures to 23,400–24,100/s with none, at 66 ms p99 connect time. The 6-tier response funnel served 87.4% of a replayed attack workload with no LLM call, cutting latency from 170–3,500 ms to 2–11 ms per hit.',
    techStack: ['Rust', 'Python', 'eBPF', 'Cowrie', 'Two-tier LLM pipeline', 'SO_REUSEPORT', 'Rendezvous hashing', 'PROXY protocol', 'Terraform', 'GCP'],
    links: [],
    media: [],
  },
  {
    id: 'apex',
    name: 'Apex Chess Engine',
    shortName: 'Apex',
    period: '2026',
    category: 'Chess engine',
    status: 'Built from scratch',
    headline: { figure: '37.4M', caption: 'Nodes/s on 14 threads, scaled from 5.5M' },
    outcome: 'Scaled multithreaded search from 5.5M to 37.4M nodes/s on 14 threads and gained about 160 Elo from search changes, each kept only after a 500 to 600 game match.',
    proof: '37.4M nodes/s on 14 threads',
    proofTone: 'engine',
    badges: ['Chess Engine', 'Systems', 'ML'],
    featured: true,
    summary: 'A UCI chess engine built from scratch in C++, with multithreaded search and a neural evaluation (NNUE) trained on 5.3M self-play positions.',
    overview:
      'Apex is a UCI chess engine built from scratch in C++, with multithreaded search that scales from 5.5M to 37.4M nodes/s on 14 threads and a neural evaluation (NNUE) trained on 5.3M self-play positions. The search changes that added about 160 Elo were each kept only after a 500 to 600 game match, and ProbCut was reverted when it measured neutral. It is also the engine a visitor can play at the top of this site, compiled from C++ to WebAssembly and running in the browser tab.',
    problem:
      'A chess engine has to generate legal moves without error, search as many positions as it can in the time it has, and evaluate the positions it reaches. A change to search or evaluation can make it weaker as well as stronger, so each one has to be measured in games.',
    approach: [
      'Built a UCI engine from scratch: magic bitboards, legal move generation, principal variation search, null-move and late-move pruning, and a shared transposition table.',
      'Made the search multithreaded.',
      'Kept each search change only after a 500 to 600 game match (correction history, continuation history, singular extensions), and reverted ProbCut when it measured neutral.',
      'Trained a neural evaluation (NNUE) on 5.3M self-play positions, with C++ inference checked bit for bit against Python.',
    ],
    technicalChallenge:
      'Each search change was kept only after a 500 to 600 game match: ProbCut measured neutral and was reverted, and more data closed the neural evaluation’s 96 Elo gap to parity with the hand-tuned evaluation.',
    result:
      'Search scaled from 5.5M to 37.4M nodes/s on 14 threads, and 8 threads beat 1 by 255 ± 76 Elo over 80 games. Search changes gained about 160 Elo (correction history +54, continuation history +51, singular extensions +34), while ProbCut measured neutral and was reverted. Move generation passed 24 of 24 perft suites, including Chess960, and more data closed the neural evaluation’s 96 Elo gap to parity with the hand-tuned evaluation.',
    techStack: ['C++', 'PyTorch', 'Python', 'UCI', 'Lichess Bot API', 'WebAssembly', 'NNUE', 'Magic bitboards', 'Principal variation search'],
    links: [
      { label: 'Play it on this site', href: 'https://jameswright.dev/#top', kind: 'live' },
    ],
    media: [],
  },
  {
    id: 'kalshi-rfq',
    name: 'Kalshi RFQ Bot',
    period: 'May 2026 – June 2026',
    category: 'Real-money trading system',
    status: 'Concluded, postmortem written',
    headline: { figure: '315', caption: 'Real-money trades with one teammate, 282 settled' },
    outcome: 'With one teammate, executed 315 real-money multi-leg trades and settled 282 (Brier 0.142, against 0.177 for the base rate); adverse selection led to a 10% loss and a 31% drawdown.',
    proof: 'Brier 0.142 vs base-rate 0.177',
    proofTone: 'quant',
    badges: ['Quant', 'Systems'],
    featured: true,
    summary: 'A real-money trading system built with one teammate: copula pricing for correlated markets, a risk engine, and an automated scan-to-settle loop.',
    overview:
      'The Kalshi RFQ Bot was a real-money trading system, built with one teammate, that executed 315 multi-leg trades and settled 282 through an automated scan, score, risk-check, execute and settle loop. It priced up to 8 correlated markets with Gaussian and Student-t copulas, and its risk engine combined per-trade, per-leg and per-event caps, half-Kelly sizing and an equity stop. Calibration was measured on the 282 settled trades afterwards, and the postmortem reports a 10% loss and a 31% maximum drawdown.',
    problem:
      'The fair price of a trade with several correlated legs depends on a joint probability, not on each market priced alone. An edge at entry counts only if it survives to settlement.',
    approach: [
      'Built the real-money trading system with one teammate: an automated scan, score, risk-check, execute and settle loop with full P&L reconciliation that executed 315 multi-leg trades and settled 282.',
      'Wrote Gaussian and Student-t copula pricing for up to 8 correlated markets, within 1.8×10⁻⁴ of a 500K-sample Monte Carlo across 6 configurations.',
      'Estimated correlations from three sources (settled outcomes, sportsbook parlay prices and 277 category priors), using Higham’s algorithm to keep the matrix positive semidefinite.',
      'Built a risk engine with per-trade, per-leg and per-event caps, half-Kelly sizing and an equity stop that halted trading when equity fell below a set floor; held quote acceptance to 18.9% against a 20% target.',
      'Measured calibration on the 282 settled trades (Brier score 0.142, against 0.177 for the base rate) and wrote the postmortem.',
    ],
    technicalChallenge:
      'An 8.9% average entry edge did not survive settlement: adverse selection led to a 10% loss and a 31% maximum drawdown.',
    result:
      'The system executed 315 multi-leg trades and settled 282, with quote acceptance held to 18.9% against a 20% target. The 8.9% average entry edge did not survive settlement, and adverse selection led to a 10% loss and a 31% maximum drawdown. On the 282 settled trades the Brier score was 0.142, against 0.177 for the base rate, with a 5.5-point overconfidence bias (28.6% predicted, 23.1% realized).',
    techStack: ['Python', 'NumPy', 'SciPy', 'WebSockets', 'SQLite', 'Docker', 'Gaussian and Student-t copulas', 'Monte Carlo', 'Higham’s algorithm', 'Half-Kelly sizing'],
    myContribution:
      'Built the system with one teammate. Wrote the Gaussian and Student-t copula pricing, estimated correlations from three sources, built the risk engine, measured calibration on the 282 settled trades and wrote the postmortem.',
    links: [],
    media: [],
  },
  {
    id: 'mingl',
    name: 'MINGL',
    period: 'Hickey Lab · September 2025 – Present',
    category: 'Spatial-omics package',
    status: 'Preprint under peer review',
    headline: { figure: '82%', caption: 'Held-out neighborhood-recovery accuracy, from 62%' },
    outcome: 'Raised held-out neighborhood-recovery accuracy from 62% to 82% on a 646K-cell dataset by adding count-based models; second author on the bioRxiv preprint.',
    proof: 'Second author · bioRxiv preprint',
    proofTone: 'published',
    badges: ['Preprint', 'Research'],
    featured: true,
    summary: 'MINGL is an open-source, scverse-style Python package for spatial-omics analysis, co-developed in the Hickey Lab at Duke Biomedical Engineering.',
    overview:
      'MINGL is an open-source, scverse-style Python package for spatial-omics analysis (v0.1.0, on PyPI as mingle-hl), co-developed and maintained in the Hickey Lab at Duke Biomedical Engineering. Its bioRxiv preprint, ‘MINGL Quantifies Borders, Gradients, and Heterogeneity in Multicellular Tissue Organization’, is now under peer review, with James Wright as second author. The modeling work is measured: 5 probabilistic emission models tested on 4.6M+ cells from 3 datasets, held-out neighborhood-recovery accuracy raised from 62% to 82% on a 646K-cell dataset, and a benchmark of 7 methods on 30 simulated tissues.',
    problem:
      'Spatial-omics data records where each cell sits in a tissue, which raises the question of how cells group into neighborhoods and where those neighborhoods border each other. The diagonal Gaussian emission model reached 62% held-out neighborhood-recovery accuracy on a 646K-cell dataset and 67% on a 2.5M-cell intestine dataset, and neighborhood counts changed between runs (17 in one, 6 to 10 in another).',
    approach: [
      'Implemented 5 probabilistic emission models (diagonal and full-covariance Gaussian, multinomial, Dirichlet-multinomial, logistic-normal) and tested them on 4.6M+ cells from 3 datasets.',
      'Replaced the diagonal Gaussian with count-based models, raising held-out neighborhood-recovery accuracy from 62% to 82% on a 646K-cell dataset and from 67% to 82% on a 2.5M-cell intestine dataset.',
      'Built a benchmark of 7 methods on 30 simulated tissues; the logistic-normal model found borders better than the shipped model in all 30 (AUROC 0.929 against 0.872).',
      'Traced irreproducible neighborhood counts (17 in one run, 6 to 10 in another) to k-means depending on input row order, and fixed it with a canonical ordering.',
      'Replaced a multiprocessing scorer that sent one task per cell with batched NumPy blocks, ending stalls on Windows, and wrote 70 tests, the API documentation and the packaging.',
    ],
    technicalChallenge:
      'Neighborhood counts were irreproducible (17 in one run, 6 to 10 in another); the cause was traced to k-means depending on input row order and fixed with a canonical ordering.',
    result:
      'Held-out neighborhood-recovery accuracy rose from 62% to 82% on a 646K-cell dataset and from 67% to 82% on a 2.5M-cell intestine dataset, and log loss fell from 4.91 to 0.59 and from 2.85 to 0.61. On 30 simulated tissues, the logistic-normal model found borders better than the shipped model in all 30 (AUROC 0.929 against 0.872). MINGL v0.1.0, co-developed in the Hickey Lab, is on PyPI as mingle-hl, and the bioRxiv preprint (second author) is now under peer review.',
    techStack: ['Python', 'NumPy', 'scverse-style package', 'PyPI', 'Probabilistic emission models', 'Dirichlet-multinomial', 'Logistic-normal', 'k-means'],
    myContribution:
      'Co-develop and maintain MINGL in the Hickey Lab at Duke Biomedical Engineering; second author on the bioRxiv preprint (Van Batavia, K., Wright, J., Chen, A., Li, Y., Hickey, J. W.). Implemented the 5 probabilistic emission models, tested them on 4.6M+ cells from 3 datasets, and replaced the diagonal Gaussian with count-based models. Replaced the per-cell multiprocessing scorer with batched NumPy blocks, traced the irreproducible neighborhood counts to k-means depending on input row order and fixed it with a canonical ordering, built the benchmark of 7 methods on 30 simulated tissues, and wrote 70 tests, the API documentation and the packaging. Now extending the coordinate tools to 3D.',
    links: [
      { label: 'bioRxiv', href: 'https://www.biorxiv.org/content/10.64898/2026.03.24.713296v1', kind: 'paper' },
      { label: 'Lab repo (HickeyLab)', href: 'https://github.com/HickeyLab/Mingl', kind: 'github' },
    ],
    media: [
      { src: '/projects/mingl-main.png', alt: 'The MINGL package banner: a pufferfish mascot beside the package name', caption: 'The MINGL package banner.', type: 'image' },
    ],
  },
  {
    id: 'saynario',
    name: 'Saynario',
    period: 'April 2026',
    category: 'Voice language app',
    status: 'HackPrinceton 2026 prize winner',
    headline: { figure: 'Winner', caption: 'HackPrinceton 2026 · Best Use of ElevenLabs' },
    outcome: 'Won Best Use of ElevenLabs at HackPrinceton 2026 for a voice app that teaches languages through live roleplay, with a median of about 3.7 s from end of speech to audio.',
    proof: 'Winner · Best Use of ElevenLabs',
    proofTone: 'winner',
    badges: ['Winner', 'Systems'],
    featured: true,
    summary: 'Voice app where learners practice a language through live roleplay, built on a Whisper, Claude and ElevenLabs pipeline over WebSockets.',
    overview:
      'Saynario is a voice app where learners practice a language through live roleplay, and it won Best Use of ElevenLabs at HackPrinceton 2026. Its Whisper, Claude and ElevenLabs pipeline over WebSockets had a median of about 3.7 s from end of speech to audio. A Gemini coach updates a learner profile and writes the next practice scenario.',
    problem:
      'Practicing a spoken language takes a partner who answers out loud. In a voice app, every second of delay before the reply makes the exchange feel less like a conversation.',
    approach: [
      'Built the Whisper, Claude and ElevenLabs pipeline over WebSockets.',
      'Synthesized sentences concurrently and reordered playback in the browser.',
      'Added a Gemini coach that updates a learner profile and writes the next practice scenario.',
      'Wrote 40 tests.',
    ],
    technicalChallenge:
      'Sentences were synthesized concurrently and playback was reordered in the browser, cutting time to first audio by 16–20%.',
    result:
      'Won Best Use of ElevenLabs at HackPrinceton 2026, an MLH prize. The pipeline’s median from end of speech to audio was about 3.7 s. Synthesizing sentences concurrently and reordering playback in the browser cut time to first audio by 16–20%.',
    techStack: ['React', 'FastAPI', 'WebSockets', 'Claude', 'Gemini', 'Whisper', 'ElevenLabs', 'Docker'],
    links: [
      { label: 'Devpost', href: 'https://devpost.com/software/saynario', kind: 'devpost' },
      { label: 'GitHub', href: 'https://github.com/jwrightd/Saynario', kind: 'github' },
      { label: 'Demo Video', href: 'https://www.youtube.com/watch?v=Je2w8DHKhnI', kind: 'demo' },
    ],
    media: [
      { src: '/projects/saynario-scene.png', alt: 'A Saynario roleplay: ordering lunch in Paris, in French, with a waiter named Pierre', caption: 'A Saynario roleplay conversation.', type: 'image' },
    ],
  },
  {
    id: 'datacrawl',
    name: 'DataCrawl',
    period: 'March 2026',
    category: 'Multi-agent data app',
    status: 'HackDuke 2026 prize winner',
    headline: { figure: 'Winner', caption: 'HackDuke 2026 · Best Use of Solana' },
    outcome: 'Won Best Use of Solana at HackDuke 2026 with a team app that turns plain-English requests into validated financial datasets using an orchestrator and 6 agents.',
    proof: 'Winner · Best Use of Solana',
    proofTone: 'winner',
    badges: ['Winner', 'Data Pipeline', 'Systems'],
    featured: true,
    summary: 'Team app that turns plain-English requests into validated financial datasets, using an orchestrator and 6 agents.',
    overview:
      'DataCrawl is a team app that turns plain-English requests into validated financial datasets, using an orchestrator and 6 agents. It won Best Use of Solana at HackDuke 2026, an MLH prize. The parts worth a look are the controls around the agents: cooperative cancellation for long runs, a scraper-writing agent that repairs its own code from the errors, and schema and row-count checks that override the LLM’s verdict.',
    problem:
      'Turning a plain-English request into a usable dataset means finding sources, writing scrapers and checking what comes back. When LLM agents do that work, runs can take a long time, generated code can fail, and a model’s own verdict on its output cannot be taken on trust.',
    approach: [
      'Used an orchestrator and 6 agents to turn plain-English requests into validated financial datasets, in a team app.',
      'Built cooperative cancellation for long agent runs, with task tracking and cleanup that stops running subprocesses.',
      'Built a scraper-writing agent that runs its own code and repairs it from the errors.',
      'Built schema and row-count checks that override the LLM’s verdict.',
      'Added human approval steps for plans, paid sources and checkout, and encrypted storage for project secrets.',
    ],
    technicalChallenge:
      'Control over the agents: stopping a long run together with its running subprocesses, repairing a scraper from its own errors, and letting schema and row-count checks override the LLM’s verdict.',
    result:
      'Won Best Use of Solana at HackDuke 2026, an MLH prize, with a team app.',
    techStack: ['Python', 'TypeScript', 'React', 'FastAPI', 'LangGraph', 'Gemini', 'Firebase', 'Stripe', 'Solana'],
    myContribution:
      'On a team app, built cooperative cancellation for long agent runs, with task tracking and cleanup that stops running subprocesses. Also built a scraper-writing agent that runs its own code and repairs it from the errors, and schema and row-count checks that override the LLM’s verdict. Added human approval steps for plans, paid sources and checkout, and encrypted storage for project secrets.',
    links: [
      { label: 'Live site', href: 'https://datacrawl.vercel.app', kind: 'live' },
      { label: 'Team repo', href: 'https://github.com/Aarushvinod/DataCrawl', kind: 'github' },
    ],
    media: [
      { src: '/projects/datacrawl-main.png', alt: 'DataCrawl orchestration interface', caption: 'The DataCrawl interface during a run.', type: 'image' },
    ],
  },
  {
    id: 'no-limit-poker',
    name: 'No Limit Poker Bot',
    shortName: 'No Limit Bot',
    period: 'November 2026',
    category: 'Tournament poker bot',
    status: '51st of 231 teams',
    headline: { figure: '51st of 231', caption: 'Team finish in the Boston regional of No Limit' },
    outcome: 'Placed 51st of 231 teams in the Boston regional of No Limit, a bot-building tournament run by Sequoia, Citadel Securities and OpenAI, with one teammate.',
    proof: '51st of 231 teams · No Limit',
    proofTone: 'quant',
    badges: ['Quant'],
    featured: true,
    summary: 'A Python poker bot built with one teammate for No Limit, a bot-building tournament run by Sequoia, Citadel Securities and OpenAI.',
    overview:
      'No Limit Poker Bot placed 51st of 231 teams in the November 2026 Boston regional of No Limit, a bot-building tournament run by Sequoia, Citadel Securities and OpenAI. Built in Python with one teammate, the project includes solved Nash push/fold strategies and best responses to how the expected field actually plays. Its bidding for the event’s surprise flop-auction rule ran at a 0.46 ms median per auction turn under a 1 ms limit.',
    problem:
      'Tournament poker is a game of hidden information, played against opponents whose strategies are not known in advance. This event also had a surprise flop-auction rule, and the bidding for it had to fit under a 1 ms limit per auction turn.',
    approach: [
      'Solved Nash push/fold strategies with tournament-equity payoffs for 2 to 8 players and 15 stack sizes.',
      'Computed best responses to how the expected field actually plays, after solving the Nash strategies.',
      'Added bidding for the event’s surprise flop-auction rule.',
      'Built the rehearsal engine, a table replay viewer and an ablation harness that tests features on opponents held out from tuning.',
    ],
    technicalChallenge:
      'Bidding for the event’s surprise flop-auction rule had to run under a 1 ms limit: the median auction turn took 0.46 ms.',
    result:
      'Placed 51st of 231 teams in the Boston regional of No Limit, with one teammate. The flop-auction bidding ran at a 0.46 ms median per auction turn under a 1 ms limit. Across 2,000 simulated tables, bidding was worth 3.3 more points per table than not bidding.',
    techStack: ['Python', 'Game theory', 'Monte Carlo simulation'],
    myContribution:
      'Built with one teammate. Solved the Nash push/fold strategies, computed best responses to how the expected field actually plays, added the flop-auction bidding, and built the rehearsal engine, table replay viewer and ablation harness.',
    links: [],
    media: [],
  },
  {
    id: 'adni-ncde',
    name: 'Alzheimer’s Forecasting with Neural CDEs',
    shortName: 'Alzheimer’s NCDE',
    period: 'Duke Applied Machine Learning',
    category: 'Clinical forecasting model',
    status: 'Benchmarked against linear and LSTM baselines',
    headline: { figure: '0.69', caption: 'Next-visit test R², Neural CDE (LSTM 0.73)' },
    outcome: 'Reached a next-visit test R² of 0.69 with a Neural CDE forecasting ADAS-Cog13 scores, against −0.22 for a linear baseline and 0.73 for an LSTM baseline, which scored higher.',
    proof: 'Neural CDE R² 0.69 · LSTM 0.73',
    proofTone: 'research',
    badges: ['Research', 'ML'],
    featured: true,
    summary: 'Neural Controlled Differential Equation model in JAX and Diffrax that forecasts ADAS-Cog13 scores in Alzheimer’s patients from irregularly timed visits.',
    overview:
      'A Neural Controlled Differential Equation model in JAX and Diffrax forecasts ADAS-Cog13 scores in Alzheimer’s patients from irregularly timed visits, with a multimodal version that has a CNN encoder for MRI. It was benchmarked against linear and LSTM baselines on patient-disjoint splits. On next-visit test R² the LSTM baseline scored higher than the Neural CDE (0.73 against 0.69), and adding MRI did not improve the tabular model.',
    problem:
      'The patient visits are irregularly timed, so each history is an unevenly spaced series. The problem was to forecast ADAS-Cog13 scores at upcoming visits from that history, and to check whether adding MRI improves the tabular model.',
    approach: [
      'Built a Neural Controlled Differential Equation model in JAX and Diffrax to forecast ADAS-Cog13 scores in Alzheimer’s patients from irregularly timed visits.',
      'Built a multimodal version with a CNN encoder for MRI, and found that adding MRI did not improve the tabular model.',
      'Wrote the preprocessing that aligned 6,720 MRI DICOM slices with clinical records into 221 visits across 33 patients.',
      'Benchmarked the model against linear and LSTM baselines on patient-disjoint splits: next-visit test R² was −0.22 (linear), 0.69 (Neural CDE) and 0.73 (LSTM).',
      'Forecast 1 to 3 visits ahead, with test R² of 0.69, 0.60 and 0.21.',
    ],
    technicalChallenge:
      'The visits were irregularly timed, and the preprocessing had to align 6,720 MRI DICOM slices with clinical records into 221 visits across 33 patients.',
    result:
      'Next-visit test R² was −0.22 for the linear baseline, 0.69 for the Neural CDE and 0.73 for the LSTM baseline, so the LSTM baseline scored higher than the Neural CDE. Forecasting 1 to 3 visits ahead gave test R² of 0.69, 0.60 and 0.21. Adding MRI did not improve the tabular model.',
    techStack: ['JAX', 'Diffrax', 'Neural CDE', 'CNN encoder', 'LSTM baseline', 'DICOM'],
    links: [],
    media: [],
  },
  {
    id: 'clash-rl',
    name: 'clash-rl',
    period: 'December 2026',
    category: 'Game AI research',
    status: 'Simulator, parser and planner',
    headline: { figure: '95.4%', caption: 'Recall reading game bases from 49 labelled screenshots' },
    outcome: 'Attack plans for all six top-level test bases won at least 197 of 200 replays; PPO agents memorized single maps but barely beat random play on new ones.',
    proof: 'Won at least 197 of 200 replays',
    proofTone: 'research',
    badges: ['Research', 'ML', 'Computer Vision'],
    featured: true,
    summary: 'A simulator for a tower-attack strategy game, with a screenshot parser that rebuilds a base from an image, an attack planner and PPO agents.',
    overview:
      'clash-rl is a simulator for a tower-attack strategy game, with a screenshot parser that rebuilds a base from an image and a planner that searches for a winning attack. The simulator was checked against 11,731 reference stats and 281 sourced behavior facts, with 550+ tests. The PPO result was negative: agents trained on 1 to 1,000 maps memorized single maps but barely beat random play on new ones.',
    problem:
      'Finding a winning attack on a given base takes a simulator that agrees with the game it models, a way to get the base into that simulator, and a plan that still wins when the traps are hidden. For a learned agent there is a further question: whether what it learns on some maps carries over to new ones.',
    approach: [
      'Built a simulator for a tower-attack strategy game and checked it against 11,731 reference stats and 281 sourced behavior facts, with 550+ tests.',
      'Wrote a screenshot parser that rebuilds a base from an image: 94.5% precision and 95.4% recall on 49 labelled screenshots, each parsed with its own examples held out.',
      'Wrote a planner that searches for a winning attack and tunes it on randomized hidden traps; its plans for all six top-level test bases won at least 197 of 200 replays.',
      'Trained PPO agents on 1 to 1,000 maps and showed they memorized single maps but barely beat random play on new ones.',
    ],
    technicalChallenge:
      'Generalization was the hard part: PPO agents trained on 1 to 1,000 maps memorized single maps but barely beat random play on new ones.',
    result:
      'The screenshot parser reached 94.5% precision and 95.4% recall on 49 labelled screenshots, each parsed with its own examples held out. The planner’s attack plans for all six top-level test bases won at least 197 of 200 replays. The PPO agents memorized single maps but barely beat random play on new ones.',
    techStack: ['Python', 'PyTorch', 'Gymnasium', 'PPO', 'Computer vision'],
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/clash-rl', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'nba-halftime',
    name: 'NBA Tracking and Halftime Forecasts',
    shortName: 'NBA Forecasts',
    period: 'December 2026',
    category: 'Sports forecasting',
    status: 'Halftime model and shot-release detector',
    headline: { figure: '0.4572', caption: 'Halftime log loss (lower is better), vs 0.4700 for score plus Elo' },
    outcome: 'Halftime model beat score plus Elo on 1,230 games (log loss 0.4572 against 0.4700) and 401 from the current season (0.4857 against 0.5119); the gain came from the closing spread.',
    proof: 'Beat score plus Elo · 1,230 games',
    proofTone: 'quant',
    badges: ['Quant', 'ML', 'Computer Vision'],
    featured: true,
    summary: 'A halftime win-probability model for NBA games, a shot-release detector trained on broadcast video, and a test of defender distance in shot forecasts.',
    overview:
      'A halftime win-probability model for NBA games beat score plus Elo on 1,230 games and on 401 games from the current season. The project also has a shot-release detector trained on broadcast video and a test of whether defender distance measured from video improves shot forecasts. Two findings are reported plainly: the gain came from the closing spread, and defender distance measured from video did not improve shot forecasts.',
    problem:
      'A halftime win-probability model is only worth having if it beats a baseline, here score plus Elo. A second question is whether defender distance measured from video improves shot forecasts.',
    approach: [
      'Built a halftime win-probability model and compared it by log loss with score plus Elo on 1,230 games and on 401 games from the current season, then showed the gain came from the closing spread.',
      'Trained a shot-release detector on broadcast video that found the right shooter within 200 ms on 54 of 66 held-out releases.',
      'Tested whether defender distance measured from video improves shot forecasts, and reported that it did not.',
    ],
    technicalChallenge:
      'Separating what helped from what did not: the gain over score plus Elo came from the closing spread, and defender distance measured from video did not improve shot forecasts.',
    result:
      'The halftime model beat score plus Elo on 1,230 games (log loss 0.4572 against 0.4700) and on 401 games from the current season (0.4857 against 0.5119), and the gain came from the closing spread. The shot-release detector found the right shooter within 200 ms on 54 of 66 held-out releases. Defender distance measured from video did not improve shot forecasts.',
    techStack: ['Python', 'XGBoost', 'Computer vision'],
    links: [],
    media: [],
  },
  {
    id: 'chessvision',
    name: 'ChessVision',
    period: 'TJHSST Computer Systems Lab · 2024 – 2025',
    category: 'Computer vision system',
    status: 'Co-built student research',
    headline: { figure: '97.8% mAP', caption: 'YOLOv11 piece detector, across 14 classes' },
    outcome: 'Co-built a system that turns angled footage of an over-the-board chess game into a digital record in real time, with 90%+ move-detection accuracy and 97.8% mAP piece detection.',
    proof: '97.8% mAP · 90%+ move detection',
    proofTone: 'vision',
    badges: ['Computer Vision', 'ML', 'Research'],
    featured: true,
    summary: 'Computer vision system that turns angled footage of an over-the-board chess game into a digital game record in real time.',
    overview:
      'ChessVision turns angled footage of an over-the-board chess game into a digital game record in real time. It was co-built as student research in the Computer Systems Lab at Thomas Jefferson High School for Science and Technology. The system covers the path from video to moves: a YOLOv11 piece detector at 97.8% mAP across 14 classes, board location with PointRend segmentation and OpenCV homography, and a check against legal moves that reached 90%+ move-detection accuracy.',
    problem:
      'A chess game played on a physical board does not record itself. Reading the moves from angled video means finding the board, identifying each piece, placing it on the right square and working out which move was played.',
    approach: [
      'Co-built ChessVision, which turns angled footage of an over-the-board chess game into a digital game record in real time.',
      'Trained vision models, including a YOLOv11 piece detector, on 3 datasets with 5,005 images and 49,882 annotations.',
      'Located the board with PointRend segmentation and OpenCV homography.',
      'Mapped pieces to the 64 squares by largest overlap.',
      'Detected moves by checking frame-to-frame piece counts against the legal moves in the position.',
    ],
    technicalChallenge:
      'The hard part was getting from angled footage to a digital game record in real time: locating the board, assigning pieces to the 64 squares, and telling which move was played by checking frame-to-frame piece counts against the legal moves in the position.',
    result:
      'Move detection reached 90%+ accuracy. The YOLOv11 piece detector reached 97.8% mAP across 14 classes at 3–4 images per second.',
    techStack: ['YOLOv11', 'PointRend segmentation', 'OpenCV', 'Homography'],
    myContribution:
      'Co-built the system as a Student Researcher in the Computer Systems Lab: trained the vision models, located the board with PointRend segmentation and OpenCV homography, mapped pieces to the 64 squares by largest overlap, and checked frame-to-frame piece counts against the legal moves in the position to detect moves.',
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/ChessVision', kind: 'github' },
    ],
    media: [
      { src: '/projects/chessvision-main.png', alt: 'ChessVision board digitization view', caption: 'ChessVision reading a board from angled footage.', type: 'image' },
    ],
  },
  {
    id: 'pmarb',
    name: 'pmarb: Prediction-Market Arbitrage Engine',
    shortName: 'pmarb',
    period: 'June 2026',
    category: 'Arbitrage engine',
    status: 'Paper trading',
    headline: { figure: 'C++20', caption: 'Paper-trading arbitrage engine, Polymarket and Kalshi' },
    outcome: 'Built a paper-trading engine that streams Polymarket and Kalshi order books into one engine thread and prices cross-venue trades net of fees and slippage.',
    proof: 'Paper trading · C++20',
    proofTone: 'quant',
    badges: ['Quant', 'Systems'],
    featured: true,
    summary: 'A C++20 paper-trading engine that streams Polymarket and Kalshi order books and prices cross-venue trades net of fees and slippage.',
    overview:
      'pmarb is a paper-trading engine for arbitrage between two prediction markets, Polymarket and Kalshi. It streams their order books through lock-free single-producer queues into one engine thread and prices cross-venue trades net of fees and slippage. The engine uses integer prices throughout, fills the less liquid leg first, and unwinds automatically when the hedge fails.',
    problem:
      'The same event can be priced differently on two prediction markets, but a price gap is only a trade if it survives fees and slippage. A two-leg trade also carries the risk that one leg fills and the hedge does not.',
    approach: [
      'Streamed Polymarket and Kalshi order books through lock-free single-producer queues into one engine thread.',
      'Priced cross-venue trades net of fees and slippage, using integer prices throughout.',
      'Filled the less liquid leg first and unwound automatically when the hedge failed.',
    ],
    technicalChallenge:
      'A cross-venue trade can fill on one venue and fail on the other: the engine filled the less liquid leg first and unwound automatically when the hedge failed.',
    result:
      'The engine traded on paper: it streamed order books from both venues into one engine thread, priced cross-venue trades net of fees and slippage, and unwound automatically when the hedge failed.',
    techStack: ['C++20', 'CMake', 'GoogleTest', 'SQLite', 'WebSockets', 'Lock-free queues'],
    links: [],
    media: [],
  },
  {
    id: 'stingar-side-projects',
    name: 'STINGAR Side Projects',
    period: 'May 2026 – June 2026',
    category: 'ML and networking',
    status: 'Three side projects',
    headline: { figure: '1.2M', caption: 'Parameters in the encoder-decoder transformer' },
    outcome: 'Built a 1.2M-parameter encoder-decoder transformer, a retrieval pipeline that turns new arXiv papers into short videos, and servers and a load balancer on raw sockets.',
    proof: 'Transformer · retrieval · sockets',
    proofTone: 'systems',
    badges: ['Systems', 'ML'],
    summary: 'Three side projects: a transformer for vulnerability text, a retrieval pipeline that turns new arXiv papers into short videos, and servers on raw sockets.',
    overview:
      'STINGAR Side Projects groups three separate projects: stingar-gpt, stingar-rag and stingar-networking. STINGAR is a cyberdefense platform used by 70+ universities. They cover a 1.2M-parameter encoder-decoder transformer for vulnerability text, a retrieval pipeline that turns new arXiv papers into short videos, and chat, file-transfer and HTTP servers with a load balancer on raw sockets. Between them they touch model code, retrieval and network programming.',
    problem:
      'Three problems, one per project: modeling vulnerability text, turning new arXiv papers into short videos, and serving chat, file transfer and HTTP over raw sockets.',
    approach: [
      'Wrote a 1.2M-parameter encoder-decoder transformer for vulnerability text and a GPT-2 fine-tuning pipeline (stingar-gpt).',
      'Built a retrieval pipeline with query decomposition and cross-encoder reranking that turns new arXiv papers into short videos (stingar-rag).',
      'Wrote chat, file-transfer and HTTP servers and a load balancer on raw sockets (stingar-networking).',
    ],
    technicalChallenge:
      'Three different kinds of work: an encoder-decoder transformer for vulnerability text, retrieval with query decomposition and cross-encoder reranking, and servers and a load balancer on raw sockets.',
    result:
      'Three side projects: a 1.2M-parameter transformer with a GPT-2 fine-tuning pipeline, a retrieval pipeline that turns new arXiv papers into short videos, and chat, file-transfer and HTTP servers with a load balancer on raw sockets. No accuracy or performance results are reported.',
    techStack: ['Python', 'PyTorch', 'GPT-2', 'ChromaDB', 'OpenAI API', 'Cross-encoder reranking', 'Raw sockets'],
    links: [
      { label: 'stingar-gpt', href: 'https://github.com/jwrightd/stingar-gpt', kind: 'github' },
      { label: 'stingar-rag', href: 'https://github.com/jwrightd/stingar-rag', kind: 'github' },
      { label: 'stingar-networking', href: 'https://github.com/jwrightd/stingar-networking', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'image-registration',
    name: 'Medical Image Registration',
    period: 'June 2026',
    category: 'Research reimplementation',
    status: 'Extends a published method',
    headline: { figure: 'SGDIR', caption: 'Published registration method, reimplemented' },
    outcome: 'Reimplemented SGDIR, a published diffeomorphic registration method, and added FiLM and Neural CDE time conditioning, S3-backed data and checkpoints, and Terraform for EC2.',
    proof: 'Reimplemented SGDIR · PyTorch',
    proofTone: 'research',
    badges: ['Research', 'ML'],
    summary: 'A PyTorch reimplementation of SGDIR, a published diffeomorphic registration method, extended with FiLM and Neural CDE time conditioning.',
    overview:
      'Medical Image Registration is a PyTorch reimplementation of SGDIR, a published diffeomorphic registration method. The method itself comes from the published work: the additions here are FiLM and Neural CDE time conditioning, S3-backed data and checkpoints, and Terraform for EC2.',
    problem:
      'Image registration aligns two medical images so that corresponding points line up. A diffeomorphic method does this with a smooth, invertible deformation.',
    approach: [
      'Reimplemented SGDIR, a published diffeomorphic registration method, in PyTorch.',
      'Extended it with FiLM and Neural CDE time conditioning.',
      'Added S3-backed data and checkpoints, and Terraform for EC2.',
    ],
    technicalChallenge:
      'Reimplementing a published diffeomorphic registration method, then extending it with FiLM and Neural CDE time conditioning.',
    result:
      'The result is a reimplementation of SGDIR extended with FiLM and Neural CDE time conditioning, S3-backed data and checkpoints, and Terraform for EC2. No accuracy or benchmark results are claimed.',
    techStack: ['PyTorch', 'SGDIR', 'FiLM', 'Neural CDEs', 'Terraform', 'AWS S3', 'AWS EC2'],
    links: [],
    media: [],
  },
  {
    id: 'college-major-aura',
    name: 'college-major-aura',
    period: 'December 2026',
    category: 'Pairwise ranking study',
    status: 'Three language-model judges',
    headline: { figure: '12,384', caption: 'Pairwise judgments by three language models' },
    outcome: 'Ranked 173 college majors from 12,384 pairwise judgments by three language models, and found one judge picked the first option 66% of the time.',
    proof: 'Protocol committed before data',
    proofTone: 'research',
    badges: ['Research', 'ML'],
    summary: 'A ranking of 173 college majors from 12,384 pairwise judgments by three language models, with a protocol committed before any data was collected.',
    overview:
      'college-major-aura ranked 173 college majors from 12,384 pairwise judgments by three language models. The protocol was committed before any data was collected, and the ranking comes with bootstrap intervals. The analysis also found that one judge picked the first option 66% of the time.',
    problem:
      'A ranking built from pairwise judgments needs a way to combine thousands of comparisons and a way to show how uncertain the result is. It is also only as good as its judges.',
    approach: [
      'Committed the protocol before any data was collected.',
      'Ranked 173 college majors from 12,384 pairwise judgments by three language models, with bootstrap intervals.',
    ],
    technicalChallenge:
      'One of the three language-model judges picked the first option 66% of the time.',
    result:
      'Ranked 173 college majors from 12,384 pairwise judgments, with bootstrap intervals. One judge picked the first option 66% of the time.',
    techStack: ['Python', 'Bradley–Terry models', 'scikit-learn', 'SHAP'],
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/college-major-aura', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'kmeans-pca',
    name: 'K-Means and the PCA Lower Bound',
    period: 'December 2026',
    category: 'Clustering study',
    status: 'Course project',
    headline: { figure: 'Math 465', caption: 'High-Dimensional Data Analysis at Duke' },
    outcome: 'Studied when the PCA lower bound comes close to the k-means objective, for High-Dimensional Data Analysis (Math 465).',
    proof: 'PCA lower bound · k-means',
    proofTone: 'research',
    badges: ['Research', 'ML'],
    summary: 'A course study for High-Dimensional Data Analysis (Math 465) of when the PCA lower bound comes close to the k-means objective.',
    overview:
      'A course study of when the PCA lower bound comes close to the k-means objective, done for High-Dimensional Data Analysis (Math 465). K-means and PCA are two standard methods for unlabeled data, and the study asks when a bound from one comes close to the objective of the other. It used Python, NumPy and scikit-learn.',
    problem:
      'K-means is not guaranteed to find the best clustering, so a lower bound on its objective limits how far a solution can be from the best one. The question here is when the PCA lower bound comes close to that objective.',
    approach: [
      'Studied when the PCA lower bound comes close to the k-means objective, for High-Dimensional Data Analysis (Math 465).',
      'Used Python, NumPy and scikit-learn.',
    ],
    technicalChallenge:
      'The question is when the PCA lower bound comes close to the k-means objective.',
    result:
      'A course study for High-Dimensional Data Analysis (Math 465), done in Python with NumPy and scikit-learn.',
    techStack: ['Python', 'NumPy', 'scikit-learn', 'k-means', 'PCA'],
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/math465-kmeans-pca', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'chainscript',
    name: 'ChainScript',
    period: 'November 2025',
    category: 'Collaborative storytelling app',
    status: 'Reader-verified passages',
    headline: { figure: 'hash-linked', caption: 'Story chain, each passage verified by readers' },
    outcome: 'Built a collaborative storytelling app in which readers verify each passage before it joins a hash-linked story chain.',
    proof: 'Hash-linked · reader-verified',
    proofTone: 'systems',
    badges: ['Systems'],
    summary: 'Collaborative storytelling app in which readers verify each passage before it joins a hash-linked story chain.',
    overview:
      'ChainScript is a collaborative storytelling app. Readers verify each passage before it joins the story, and the story itself is kept as a hash-linked chain.',
    problem:
      'When several people write one story, there has to be a way to decide which passages become part of it.',
    approach: [
      'Built a collaborative storytelling app with React, FastAPI and Firebase.',
      'Made reader verification the gate: readers verify each passage before it joins the hash-linked story chain.',
    ],
    technicalChallenge:
      'The central mechanism is the gate: readers verify each passage before it joins the hash-linked story chain.',
    result:
      'Built in November 2025 with React, FastAPI and Firebase. Readers verify each passage before it joins a hash-linked story chain.',
    techStack: ['React', 'FastAPI', 'Firebase'],
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/ChainScript', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'co2ldown',
    name: 'CO2Ldown',
    period: 'November 2025',
    category: 'Chrome extension and website',
    status: 'Team app',
    headline: { figure: 'Team app', caption: 'Chrome extension front end with Firebase login' },
    outcome: 'Built the Chrome extension front end with Firebase login, and much of the website, for a team app that estimates the carbon cost of online actions.',
    proof: 'Chrome extension · Firebase login',
    proofTone: 'systems',
    badges: ['Systems'],
    summary: 'Team app that estimates the carbon cost of online actions using Gemini function calling, with a Chrome extension and a website.',
    overview:
      'CO2Ldown is a team app that estimates the carbon cost of online actions using Gemini function calling. The contribution covered here is the Chrome extension front end, with Firebase login, and much of the website.',
    problem:
      'The carbon cost of an online action is not something a person sees while taking it. The team’s app estimates that cost.',
    approach: [
      'Built the Chrome extension front end, with Firebase login.',
      'Built much of the website.',
    ],
    technicalChallenge:
      'The work spanned two surfaces of one team app: the Chrome extension front end, with Firebase login, and much of the website.',
    result:
      'Built the Chrome extension front end with Firebase login, and much of the website. The team app they belong to estimates the carbon cost of online actions using Gemini function calling.',
    techStack: ['React', 'FastAPI', 'Python', 'Firebase', 'Gemini', 'Crawl4AI'],
    myContribution:
      'Built the Chrome extension front end with Firebase login, and much of the website, for a team app.',
    links: [
      { label: 'Team repo', href: 'https://github.com/Aarushvinod/CarbonWise', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'fake-news-detection',
    name: 'Fake News Detection',
    period: 'October 2025 – December 2025',
    category: 'Fake news classifier',
    status: 'Team of 6',
    headline: { figure: '99.5%', caption: 'Test accuracy with fine-tuned BERT on WELFake' },
    outcome: 'Fine-tuned BERT to 99.5% test accuracy on the 72,000-article WELFake dataset, in a team of 6.',
    proof: '99.5% test accuracy · WELFake',
    proofTone: 'research',
    badges: ['ML', 'Research'],
    summary: 'Fake news detection on the 72,000-article WELFake dataset in a team of 6, with a fine-tuned BERT model and a random forest baseline.',
    overview:
      'Fake News Detection is a team-of-6 project on the 72,000-article WELFake dataset. The fine-tuned BERT model reached 99.5% test accuracy. The contribution covered here also includes the lemmatization and part-of-speech preprocessing and a random forest baseline.',
    problem:
      'Detecting fake news is a text classification problem: a model reads an article and has to label it.',
    approach: [
      'Fine-tuned BERT to 99.5% test accuracy on the 72,000-article WELFake dataset.',
      'Wrote the lemmatization and part-of-speech preprocessing.',
      'Wrote a random forest baseline.',
    ],
    technicalChallenge:
      'The work combined three pieces on a 72,000-article dataset: fine-tuning BERT, lemmatization and part-of-speech preprocessing, and a random forest baseline.',
    result:
      'Fine-tuned BERT reached 99.5% test accuracy on the 72,000-article WELFake dataset.',
    techStack: ['Python', 'Hugging Face', 'scikit-learn', 'NLTK', 'BERT', 'Random forest'],
    myContribution:
      'In a team of 6, fine-tuned BERT to 99.5% test accuracy on the 72,000-article WELFake dataset. Also wrote the lemmatization and part-of-speech preprocessing and a random forest baseline.',
    links: [
      { label: 'Team repo', href: 'https://github.com/8301Joseph/FakeNewsDetection', kind: 'github' },
    ],
    media: [],
  },
  {
    id: 'chessengine',
    name: 'Lichess Bot (first chess engine)',
    shortName: 'First Chess Engine',
    period: 'May 2024 – August 2024',
    category: 'Chess engine',
    status: 'Python bot, C++ search rewrite',
    headline: { figure: '17.2 ms', caption: 'Median depth-4 time in C++, down from 1.23 s' },
    outcome: 'A Python bot reached a Lichess rating of about 1500 over 75 games, and rewriting the search in C++ cut median depth-4 time from 1.23 s to 17.2 ms.',
    proof: 'Lichess rating about 1500',
    proofTone: 'engine',
    badges: ['Chess Engine', 'Systems'],
    summary: 'A first chess engine, from 2024: a Python Lichess bot with negamax and alpha-beta pruning, plus a C++ rewrite of the search.',
    overview:
      'A first chess engine, written between May 2024 and August 2024: a Python bot that reached about 1500 on Lichess over 75 games. Rewriting the search in C++ cut median depth-4 time from 1.23 s to 17.2 ms. Apex, built in 2026, is the later engine and has its own write-up.',
    problem:
      'A chess engine’s strength depends heavily on how many positions it can search in the time it has. Before the C++ rewrite, the median depth-4 time was 1.23 s.',
    approach: [
      'Wrote a Python bot with negamax, alpha-beta pruning, quiescence search and an opening book; it reached about 1500 on Lichess over 75 games.',
      'Rewrote the search in C++ on a 144-square board with make/unmake, cutting median depth-4 time from 1.23 s to 17.2 ms.',
    ],
    technicalChallenge:
      'Rewriting the search in C++ on a 144-square board with make/unmake took median depth-4 time from 1.23 s to 17.2 ms.',
    result:
      'The Python bot reached about 1500 on Lichess over 75 games. Rewriting the search in C++ cut median depth-4 time from 1.23 s to 17.2 ms.',
    techStack: ['Python', 'C++', 'python-chess', 'Negamax', 'Alpha-beta pruning', 'Quiescence search', 'Opening book', 'Make/unmake'],
    links: [
      { label: 'GitHub', href: 'https://github.com/jwrightd/chessengine', kind: 'github' },
    ],
    media: [],
  },
];
