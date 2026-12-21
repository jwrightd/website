'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { START_FEN } from '../hero/apex-log';
import { sharedGame } from '../hero/game-link';
import { openingLine, playOn, type Line } from './game';

export type GameStatus = 'waiting' | 'thinking' | 'ready' | 'offline';

export interface ContinuedGame {
  line: Line;
  status: GameStatus;
  /** Whether the visitor made a move on the intro's board. */
  fromVisitor: boolean;
  /** Re-reads the intro's game and, if it has moved on, plays the line again from there. */
  sync(): void;
}

/**
 * The game Apex plays down the page: `fullMoves` moves on from wherever the
 * intro's board stands. Nothing is searched until `sync` is first called, which
 * the page does once it is nearly on screen.
 */
export function useContinuedGame(fullMoves: number): ContinuedGame {
  const [line, setLine] = useState<Line>(() => openingLine(START_FEN));
  const [status, setStatus] = useState<GameStatus>('waiting');
  const [fromVisitor, setFromVisitor] = useState(false);
  const base = useRef<string | null>(null);
  const run = useRef(0);

  const sync = useCallback(() => {
    const game = sharedGame();
    const fen = game?.fen ?? START_FEN;
    if (fen === base.current) return;
    base.current = fen;
    const id = ++run.current;
    setFromVisitor(Boolean(game?.moves));
    setStatus('thinking');
    playOn(fen, fullMoves * 2, () => run.current !== id, setLine)
      .then((loaded) => {
        if (run.current === id) setStatus(loaded ? 'ready' : 'offline');
      })
      .catch(() => {
        if (run.current === id) setStatus('offline');
      });
  }, [fullMoves]);

  // Anything still searching when the page goes away is dropped.
  useEffect(() => {
    const runs = run;
    return () => {
      runs.current++;
    };
  }, []);

  return { line, status, fromVisitor, sync };
}

/**
 * Walks towards `target` one move at a time, so a full move reads as a move and
 * its reply instead of two pieces jumping at once.
 */
export function useStepped(target: number, still: boolean): number {
  const [shown, setShown] = useState(0);
  const aimed = useRef(target);

  useEffect(() => {
    if (shown === target) {
      aimed.current = target;
      return;
    }
    const fresh = aimed.current !== target;
    aimed.current = target;
    const far = Math.abs(target - shown) > 2;
    const wait = still ? 0 : fresh ? 30 : far ? 120 : 460;
    const timer = window.setTimeout(() => setShown((value) => (still ? target : value + Math.sign(target - value))), wait);
    return () => window.clearTimeout(timer);
  }, [shown, target, still]);

  return shown;
}
