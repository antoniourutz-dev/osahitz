import type { GameType, UILang } from '../types/osasun';
import { formatElapsedTime } from '../storage/playerProgress';

export interface MarathonRoundSpec {
  index: number;
  gameType: GameType;
  seed: string;
}

export interface MarathonRoundResult {
  gameType: GameType;
  elapsedSec: number;
  hintsUsed: number;
  pointsAwarded: number;
}

export interface MarathonRunState {
  id: string;
  rounds: MarathonRoundSpec[];
  currentRoundIdx: number;
  results: MarathonRoundResult[];
  completed: boolean;
  medalAwarded?: MarathonMedalSummary;
}

export interface MarathonMedalSummary {
  medal: 'gold' | 'silver' | 'bronze';
  bonusPoints: number;
  totalElapsedSec: number;
  totalHintsUsed: number;
}

const ROUND_1_POOL: readonly GameType[] = ['hitz_multzoak', 'hitzsudokua'];
const ROUND_2_POOL: readonly GameType[] = ['osasunmetro', 'hexahitz', 'aditz_zirkuitua'];
const ROUND_3_POOL: readonly GameType[] = ['osasun_roskoa', 'gurutzegrama', 'hitzkodea'];

function simpleHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Creates a fast, varied 3-round Express Marathon run (Logic -> Visual -> Word Finale).
 */
export function createExpressMarathon(seedBase?: string): MarathonRunState {
  const base =
    seedBase || `MAR-${Date.now().toString(36).toUpperCase().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;
  const h = simpleHash(base);

  const r1 = ROUND_1_POOL[h % ROUND_1_POOL.length];
  const r2 = ROUND_2_POOL[(h >>> 3) % ROUND_2_POOL.length];
  const r3 = ROUND_3_POOL[(h >>> 6) % ROUND_3_POOL.length];

  return {
    id: base,
    rounds: [
      { index: 0, gameType: r1, seed: `${base}-R1` },
      { index: 1, gameType: r2, seed: `${base}-R2` },
      { index: 2, gameType: r3, seed: `${base}-R3` },
    ],
    currentRoundIdx: 0,
    results: [],
    completed: false,
  };
}

/**
 * Evaluates a finished 3-round marathon and awards Gold, Silver, or Bronze medal + bonus XP.
 */
export function computeMarathonMedal(results: MarathonRoundResult[]): MarathonMedalSummary {
  const totalElapsedSec = results.reduce((acc, r) => acc + Math.max(0, r.elapsedSec), 0);
  const totalHintsUsed = results.reduce((acc, r) => acc + Math.max(0, r.hintsUsed), 0);

  if (totalElapsedSec <= 240 && totalHintsUsed <= 1) {
    return { medal: 'gold', bonusPoints: 150, totalElapsedSec, totalHintsUsed };
  }
  if (totalElapsedSec <= 420 && totalHintsUsed <= 3) {
    return { medal: 'silver', bonusPoints: 100, totalElapsedSec, totalHintsUsed };
  }
  return { medal: 'bronze', bonusPoints: 60, totalElapsedSec, totalHintsUsed };
}

export function buildMarathonShareSummary(
  summary: MarathonMedalSummary,
  lang: UILang
): string {
  const medalIcon =
    summary.medal === 'gold' ? '🥇' : summary.medal === 'silver' ? '🥈' : '🥉';
  const medalLabel =
    summary.medal === 'gold'
      ? lang === 'eu'
        ? 'Urrezko domina'
        : 'Medalla de Oro'
      : summary.medal === 'silver'
        ? lang === 'eu'
          ? 'Zilarrezko domina'
          : 'Medalla de Plata'
        : lang === 'eu'
          ? 'Brontzezko domina'
          : 'Medalla de Bronce';

  return lang === 'eu'
    ? `Osasun Jokoak · Maratoi Espresa (3/3)\n${medalIcon} ${medalLabel} · ⏱ ${formatElapsedTime(summary.totalElapsedSec)} · +${summary.bonusPoints} pts bonus`
    : `Osasun Jokoak · Maratón Exprés (3/3)\n${medalIcon} ${medalLabel} · ⏱ ${formatElapsedTime(summary.totalElapsedSec)} · +${summary.bonusPoints} pts bonus`;
}
