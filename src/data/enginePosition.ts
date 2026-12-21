/**
 * The position the landing-page engine thinks about.
 *
 * Swap `fen` for any legal position (ideally one from a real game with a
 * tactical shot) — everything else on the hero is derived from the search.
 * `depth` is how deep Apex is asked to search; pick the depth at which it
 * finds the idea (`go depth N` in the engine shows this).
 */
export const ENGINE_POSITION = {
  // Morphy vs. Duke of Brunswick & Count Isouard, after 15…Nxd7. White mates in two.
  fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16',
  // Apex sees 16. Qb8+!! at depth 11.
  depth: 11,
  label: 'Morphy vs. Duke of Brunswick, Paris 1858',
  sideToMove: 'White to move',
} as const;
