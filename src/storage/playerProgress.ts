import {personal} from '../storage/account';
import { madridDate } from '../data/activityRecords';
import { GAME_CATALOG } from '../i18n/translations';
import type { DifficultyLevel, GameType, UILang } from '../types/osasun';

export interface PlayerProgress {
  streakDays: number;
  lastPlayedDate: string | null;
  dailyCompletedDate: string | null;
  totalSolved: number;
  totalPoints: number;
  solvedGameIds: string[];
  solvedByType: Partial<Record<GameType, number>>;
  bestTimeByType: Partial<Record<GameType, number>>;
  bestCombo: number;
  playedDates: string[];
  noHintWins: number;
  fastWins: number;
  blitzWins: number;
  marathonsCompleted: number;
}

export interface ActivityDaySlot {
  dateStr: string;
  dayNum: number;
  active: boolean;
  isToday: boolean;
}

export interface PlayerAchievement {
  id: string;
  title_eu: string;
  title_es: string;
  desc_eu: string;
  desc_es: string;
  unlocked: boolean;
  progressLabel: string;
  accentHex: string;
}

export interface PlayerRankInfo {
  level: number;
  title_eu: string;
  title_es: string;
  minPoints: number;
  nextLevelPoints: number | null;
  pctToNext: number;
  accentHex: string;
}

const PROGRESS_KEY = 'osasun_jokoak_player_progress_v1';

const RANK_TIERS: readonly Omit<PlayerRankInfo, 'nextLevelPoints' | 'pctToNext'>[] = [
  { level: 1, title_eu: 'Kuxkuxeroa', title_es: 'Curioso', minPoints: 0, accentHex: '#0D7A82' },
  { level: 2, title_eu: 'Hitz-txinparta', title_es: 'Chispa Léxica', minPoints: 250, accentHex: '#15805E' },
  { level: 3, title_eu: 'Taulako Estratega', title_es: 'Estratega', minPoints: 650, accentHex: '#2563EB' },
  { level: 4, title_eu: 'Hizki-maisu', title_es: 'As del Tablero', minPoints: 1300, accentHex: '#7C3AED' },
  { level: 5, title_eu: 'Joko-elezaharra', title_es: 'Leyenda del Juego', minPoints: 2400, accentHex: '#E85D4A' },
  { level: 6, title_eu: 'Osasun Mentorea', title_es: 'Mentor Sanitario', minPoints: 4000, accentHex: '#0D7A82' },
  { level: 7, title_eu: 'Hiztegi Zaindaria', title_es: 'Guardián del Léxico', minPoints: 6000, accentHex: '#15805E' },
  { level: 8, title_eu: 'Jakintza Klinikoa', title_es: 'Referente Clínico', minPoints: 8500, accentHex: '#2563EB' },
  { level: 9, title_eu: 'Euskara Ardatza', title_es: 'Embajador del Euskera', minPoints: 11500, accentHex: '#7C3AED' },
  { level: 10, title_eu: 'Ohorezko Maisua', title_es: 'Maestro Honorífico', minPoints: 15000, accentHex: '#C83E2B' },
];

export function getPlayerRank(totalPoints: number): PlayerRankInfo {
  const pts = Math.max(0, Math.floor(totalPoints));
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (pts >= RANK_TIERS[i].minPoints) idx = i;
  }
  const tier = RANK_TIERS[idx];
  const next = RANK_TIERS[idx + 1] || null;
  if (!next) {
    return { ...tier, nextLevelPoints: null, pctToNext: 100 };
  }
  const span = Math.max(1, next.minPoints - tier.minPoints);
  const pctToNext = Math.min(100, Math.max(0, Math.round(((pts - tier.minPoints) / span) * 100)));
  return {
    ...tier,
    nextLevelPoints: next.minPoints,
    pctToNext,
  };
}

export function formatElapsedTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function buildShareSummary(params: {
  gameName: string;
  scorePct: number;
  elapsedSec: number;
  hintsUsed: number;
  streakDays: number;
  comboMax: number;
  lang: UILang;
  isDaily?: boolean;
}): string {
  const stars =
    params.scorePct === 100
      ? params.hintsUsed === 0
        ? '🟩🟩🟩🟩🟩'
        : params.hintsUsed <= 2
          ? '🟩🟩🟩🟩🟨'
          : '🟩🟩🟩🟨🟨'
      : '🟩🟩🟨⬜⬜';
  const timeStr = formatElapsedTime(params.elapsedSec);
  const dailyTag = params.isDaily
    ? params.lang === 'eu'
      ? ' · Gaurko erronka'
      : ' · Reto del día'
    : '';
  const comboTag = params.comboMax >= 2 ? ` · ⚡×${params.comboMax}` : '';
  const streakLabel = params.lang === 'eu' ? 'Bolada' : 'Racha';
  return `Osahitz${dailyTag}\n${params.gameName} · ${params.scorePct}% · ⏱ ${timeStr}${comboTag}\n${stars} · 🔥 ${streakLabel} ${params.streakDays}`;
}

export function getTodayIsoDate(now = new Date()): string {
  return madridDate(now);
}

export function getDailyChallengeSpec(dateStr = getTodayIsoDate()): {
  dateStr: string;
  gameType: GameType;
  seed: string;
  challengeNumber: number;
} {
  const gameType: GameType = 'hitz_ezkutua';
  const epochDay = Math.max(
    1,
    Math.floor((Date.parse(`${dateStr}T00:00:00Z`) - Date.parse('2026-01-01T00:00:00Z')) / 86400000) + 1
  );
  return {
    dateStr,
    gameType,
    seed: `DAILY-${dateStr}`,
    challengeNumber: epochDay,
  };
}

export function defaultPlayerProgress(): PlayerProgress {
  return {
    streakDays: 0,
    lastPlayedDate: null,
    dailyCompletedDate: null,
    totalSolved: 0,
    totalPoints: 0,
    solvedGameIds: [],
    solvedByType: {},
    bestTimeByType: {},
    bestCombo: 0,
    playedDates: [],
    noHintWins: 0,
    fastWins: 0,
    blitzWins: 0,
    marathonsCompleted: 0,
  };
}

/**
 * Builds the 30-day streak activity calendar ending on todayStr.
 */
export function buildLast30DaysActivity(
  playedDates: string[],
  todayStr = getTodayIsoDate()
): ActivityDaySlot[] {
  const playedSet = new Set(playedDates || []);
  const anchorMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(anchorMs)) return [];

  const slots: ActivityDaySlot[] = [];
  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(anchorMs - offset * 86400000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${day}`;
    slots.push({
      dateStr,
      dayNum: d.getUTCDate(),
      active: playedSet.has(dateStr),
      isToday: offset === 0,
    });
  }
  return slots;
}

/**
 * Evaluates 8 concrete, rewarding bilingual player achievements from PlayerProgress.
 */
export function evaluatePlayerAchievements(progress: PlayerProgress): PlayerAchievement[] {
  const uniqueGames = GAME_CATALOG.filter(game => (progress.solvedByType[game.id] || 0) > 0).length;

  return [
    {
      id: 'first_win',
      title_eu: 'Lehen txinparta',
      title_es: 'Primera chispa',
      desc_eu: 'Osatu zure lehen jokoa %100ean.',
      desc_es: 'Completa tu primera partida al 100%.',
      unlocked: progress.totalSolved >= 1,
      progressLabel: `${Math.min(1, progress.totalSolved)}/1`,
      accentHex: '#0D7A82',
    },
    {
      id: 'no_hints',
      title_eu: 'Buru argia',
      title_es: 'Sin pistas',
      desc_eu: 'Irabazi partida bat pistarik eskatu gabe.',
      desc_es: 'Resuelve un tablero entero sin usar pistas.',
      unlocked: (progress.noHintWins || 0) >= 1,
      progressLabel: `${Math.min(1, progress.noHintWins || 0)}/1`,
      accentHex: '#15805E',
    },
    {
      id: 'speed_demon',
      title_eu: 'Tximista (< 45 s)',
      title_es: 'Relámpago (< 45 s)',
      desc_eu: 'Osatu partida bat 45 segundo baino gutxiagoan.',
      desc_es: 'Completa una partida en menos de 45 segundos.',
      unlocked: (progress.fastWins || 0) >= 1,
      progressLabel: `${Math.min(1, progress.fastWins || 0)}/1`,
      accentHex: '#E85D4A',
    },
    {
      id: 'combo_4',
      title_eu: 'Konbo-kateatzailea',
      title_es: 'Racha ×4',
      desc_eu: 'Kateatu 4 asmatze jarraian hutsik gabe.',
      desc_es: 'Encadena 4 aciertos seguidos en una partida.',
      unlocked: (progress.bestCombo || 0) >= 4,
      progressLabel: `${Math.min(4, progress.bestCombo || 0)}/4`,
      accentHex: '#D97706',
    },
    {
      id: 'streak_3',
      title_eu: '3 eguneko bolada',
      title_es: '3 días seguidos',
      desc_eu: 'Mantendu eguneroko bolada 3 egunez jarraian.',
      desc_es: 'Juega y resuelve al menos 3 días consecutivos.',
      unlocked: progress.streakDays >= 3,
      progressLabel: `${Math.min(3, progress.streakDays)}/3`,
      accentHex: '#EA580C',
    },
    {
      id: 'marathon_finisher',
      title_eu: 'Maratoi Espresa',
      title_es: 'Maratón Exprés',
      desc_eu: 'Amaitu 3 txandako Maratoi Espres oso bat.',
      desc_es: 'Completa un Maratón Exprés de 3 rondas seguidas.',
      unlocked: (progress.marathonsCompleted || 0) >= 1,
      progressLabel: `${Math.min(1, progress.marathonsCompleted || 0)}/1`,
      accentHex: '#7C3AED',
    },
    {
      id: 'explorer_6',
      title_eu: 'Esploratzailea',
      title_es: 'Explorador',
      desc_eu: 'Lortu izarra 6 joko-mekanika desberdinetan.',
      desc_es: 'Consigue estrella en 6 juegos distintos.',
      unlocked: uniqueGames >= 6,
      progressLabel: `${Math.min(6, uniqueGames)}/6`,
      accentHex: '#2563EB',
    },
    {
      id: 'legend_12',
      title_eu: `${GAME_CATALOG.length}/${GAME_CATALOG.length} Bildumagilea`,
      title_es: `Maestro ${GAME_CATALOG.length}/${GAME_CATALOG.length}`,
      desc_eu: 'Osatu erabilgarri dauden joko guztiak gutxienez behin.',
      desc_es: 'Consigue las estrellas de todos los juegos disponibles.',
      unlocked: uniqueGames >= GAME_CATALOG.length,
      progressLabel: `${uniqueGames}/${GAME_CATALOG.length}`,
      accentHex: '#DB2777',
    },
  ];
}

/**
 * Compares previous and next PlayerProgress snapshots and returns any achievements newly unlocked.
 */
export function findNewlyUnlockedAchievements(
  before: PlayerProgress,
  after: PlayerProgress
): PlayerAchievement[] {
  const prevUnlocked = new Set(
    evaluatePlayerAchievements(before)
      .filter((a) => a.unlocked)
      .map((a) => a.id)
  );
  return evaluatePlayerAchievements(after).filter(
    (a) => a.unlocked && !prevUnlocked.has(a.id)
  );
}

function isYesterday(prevDateStr: string, todayStr: string): boolean {
  const prevMs = Date.parse(`${prevDateStr}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(todayMs)) return false;
  return Math.round((todayMs - prevMs) / 86400000) === 1;
}

export function calculateGamePoints(
  difficulty: DifficultyLevel,
  hintsUsed: number,
  isDaily: boolean,
  maxCombo = 0,
  blitzMode = false
): number {
  const base = difficulty === 'aurreratua' ? 150 : difficulty === 'ertaina' ? 120 : 100;
  const dailyBonus = isDaily ? 50 : 0;
  const comboBonus = maxCombo >= 2 ? Math.min(60, (maxCombo - 1) * 10) : 0;
  const blitzBonus = blitzMode ? 40 : 0;
  const hintPenalty = Math.min(60, Math.max(0, hintsUsed) * 15);
  return Math.max(40, base + dailyBonus + comboBonus + blitzBonus - hintPenalty);
}

/**
 * Pure state transition for recording a 100%-solved puzzle.
 * Idempotent per gameId so checking twice does not double-count points.
 */
export function recordCompletedGame(
  current: PlayerProgress,
  params: {
    gameId: string;
    gameType?: GameType;
    difficulty: DifficultyLevel;
    hintsUsed: number;
    isDaily: boolean;
    elapsedSec?: number;
    maxCombo?: number;
    blitzMode?: boolean;
    todayStr?: string;
  }
): { next: PlayerProgress; pointsAwarded: number; alreadyCounted: boolean; isNewBestTime: boolean } {
  const today = params.todayStr || getTodayIsoDate();
  if (current.solvedGameIds.includes(params.gameId)) {
    return { next: current, pointsAwarded: 0, alreadyCounted: true, isNewBestTime: false };
  }

  const pointsAwarded = calculateGamePoints(
    params.difficulty,
    params.hintsUsed,
    params.isDaily,
    params.maxCombo || 0,
    Boolean(params.blitzMode)
  );

  let nextStreak = current.streakDays;
  if (current.lastPlayedDate === today) {
    nextStreak = Math.max(1, current.streakDays);
  } else if (current.lastPlayedDate && isYesterday(current.lastPlayedDate, today)) {
    nextStreak = current.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  const nextSolvedByType = { ...(current.solvedByType || {}) };
  const nextBestTimeByType = { ...(current.bestTimeByType || {}) };
  let isNewBestTime = false;

  if (params.gameType) {
    nextSolvedByType[params.gameType] = (nextSolvedByType[params.gameType] || 0) + 1;
    if (typeof params.elapsedSec === 'number' && params.elapsedSec > 0) {
      const prevBest = nextBestTimeByType[params.gameType];
      if (!prevBest || params.elapsedSec < prevBest) {
        nextBestTimeByType[params.gameType] = Math.round(params.elapsedSec);
        isNewBestTime = true;
      }
    }
  }

  const prevDates = Array.isArray(current.playedDates) ? current.playedDates : [];
  const nextPlayedDates = prevDates.includes(today)
    ? prevDates
    : [today, ...prevDates].slice(0, 90);

  const next: PlayerProgress = {
    ...current,
    streakDays: nextStreak,
    lastPlayedDate: today,
    dailyCompletedDate: params.isDaily ? today : current.dailyCompletedDate,
    totalSolved: current.totalSolved + 1,
    totalPoints: current.totalPoints + pointsAwarded,
    solvedGameIds: [params.gameId, ...current.solvedGameIds].slice(0, 200),
    solvedByType: nextSolvedByType,
    bestTimeByType: nextBestTimeByType,
    bestCombo: Math.max(current.bestCombo || 0, params.maxCombo || 0),
    playedDates: nextPlayedDates,
    noHintWins: (current.noHintWins || 0) + (params.hintsUsed === 0 ? 1 : 0),
    fastWins:
      (current.fastWins || 0) +
      (typeof params.elapsedSec === 'number' && params.elapsedSec > 0 && params.elapsedSec <= 45
        ? 1
        : 0),
    blitzWins: (current.blitzWins || 0) + (params.blitzMode ? 1 : 0),
  };

  return { next, pointsAwarded, alreadyCounted: false, isNewBestTime };
}

export function recordCompletedMarathon(
  current: PlayerProgress,
  bonusPoints: number
): PlayerProgress {
  return {
    ...current,
    totalPoints: current.totalPoints + Math.max(0, bonusPoints),
    marathonsCompleted: (current.marathonsCompleted || 0) + 1,
  };
}

export function loadPlayerProgress(): PlayerProgress {
  if (typeof window === 'undefined') return defaultPlayerProgress();
  try {
    const raw = personal().getItem(PROGRESS_KEY);
    if (!raw) return defaultPlayerProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress> & {soundEnabled?: boolean};
    // Drop the retired sound preference without resetting saved games.
    delete parsed.soundEnabled;
    return {
      ...defaultPlayerProgress(),
      ...parsed,
      solvedGameIds: Array.isArray(parsed.solvedGameIds) ? parsed.solvedGameIds : [],
      solvedByType: parsed.solvedByType && typeof parsed.solvedByType === 'object' ? parsed.solvedByType : {},
      bestTimeByType:
        parsed.bestTimeByType && typeof parsed.bestTimeByType === 'object' ? parsed.bestTimeByType : {},
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
      playedDates: Array.isArray(parsed.playedDates) ? parsed.playedDates : [],
      noHintWins: typeof parsed.noHintWins === 'number' ? parsed.noHintWins : 0,
      fastWins: typeof parsed.fastWins === 'number' ? parsed.fastWins : 0,
      blitzWins: typeof parsed.blitzWins === 'number' ? parsed.blitzWins : 0,
      marathonsCompleted:
        typeof parsed.marathonsCompleted === 'number' ? parsed.marathonsCompleted : 0,
    };
  } catch {
    return defaultPlayerProgress();
  }
}

export function savePlayerProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    personal().setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    throw new Error('No se pudo guardar el progreso en este navegador.');
  }
}
