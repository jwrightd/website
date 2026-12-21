import type { GameState } from './ApexTerminal';

/**
 * The intro's game, for the rest of the page. The intro owns it and keeps it up
 * to date; the board in the page's side rail reads it, so it can carry on from
 * wherever the visitor left the game.
 */
let live: GameState | null = null;

export const shareGame = (state: GameState | null) => {
  live = state;
};

export const sharedGame = (): GameState | null => live;
