import {personal} from '../storage/account';
import type { GameType } from '../types/osasun';
import { getTodayIsoDate } from './playerProgress';

export const LEARNING_TELEMETRY_KEY = 'osahitz_learning_telemetry_v1';

/**
 * Strictly local, privacy-preserving aggregate product-learning metrics.
 * Never stores free-text user answers, clinical data, identifiers, or external tracking tokens.
 */
export interface LearningTelemetryStore {
  version: 1;
  firstVisitAt: number;
  firstGameStartedAt: number | null;
  firstGameCompletedAt: number | null;
  startsByGameType: Partial<Record<GameType, number>>;
  completionsByGameType: Partial<Record<GameType, number>>;
  spacedReviewStarts: number;
  recalledAfterIntervalCount: number;
  specialtyUsageByGroup: Record<string, number>;
  visitDates: string[];
}

export interface LearningTelemetrySummary {
  timeToFirstGameSec: number | null;
  firstGameCompleted: boolean;
  totalStarts: number;
  totalCompletions: number;
  completionRatePct: number | null;
  spacedReviewStarts: number;
  recalledAfterIntervalCount: number;
  returnedDay1: boolean | null;
  returnedDay7: boolean | null;
  activeDaysCount: number;
  topGameTypes: { gameType: GameType; starts: number; completions: number }[];
}

export function createEmptyTelemetry(nowMs = Date.now(), todayIso = getTodayIsoDate()): LearningTelemetryStore {
  return {
    version: 1,
    firstVisitAt: nowMs,
    firstGameStartedAt: null,
    firstGameCompletedAt: null,
    startsByGameType: {},
    completionsByGameType: {},
    spacedReviewStarts: 0,
    recalledAfterIntervalCount: 0,
    specialtyUsageByGroup: {},
    visitDates: [todayIso],
  };
}

export function loadLearningTelemetry(
  storage?: Pick<Storage, 'getItem'>,
  nowMs = Date.now(),
  todayIso = getTodayIsoDate()
): LearningTelemetryStore {
  try {
    const source = storage || (typeof window !== 'undefined' ? personal() : undefined);
    const raw = source?.getItem(LEARNING_TELEMETRY_KEY);
    if (!raw) return createEmptyTelemetry(nowMs, todayIso);
    const parsed = JSON.parse(raw) as Partial<LearningTelemetryStore>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return createEmptyTelemetry(nowMs, todayIso);
    }
    const visits = Array.isArray(parsed.visitDates)
      ? parsed.visitDates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
    if (!visits.includes(todayIso)) visits.push(todayIso);
    return {
      version: 1,
      firstVisitAt: typeof parsed.firstVisitAt === 'number' && Number.isFinite(parsed.firstVisitAt) ? parsed.firstVisitAt : nowMs,
      firstGameStartedAt: typeof parsed.firstGameStartedAt === 'number' ? parsed.firstGameStartedAt : null,
      firstGameCompletedAt: typeof parsed.firstGameCompletedAt === 'number' ? parsed.firstGameCompletedAt : null,
      startsByGameType: parsed.startsByGameType && typeof parsed.startsByGameType === 'object' ? { ...parsed.startsByGameType } : {},
      completionsByGameType:
        parsed.completionsByGameType && typeof parsed.completionsByGameType === 'object' ? { ...parsed.completionsByGameType } : {},
      spacedReviewStarts: typeof parsed.spacedReviewStarts === 'number' ? Math.max(0, parsed.spacedReviewStarts) : 0,
      recalledAfterIntervalCount:
        typeof parsed.recalledAfterIntervalCount === 'number' ? Math.max(0, parsed.recalledAfterIntervalCount) : 0,
      specialtyUsageByGroup:
        parsed.specialtyUsageByGroup && typeof parsed.specialtyUsageByGroup === 'object' ? { ...parsed.specialtyUsageByGroup } : {},
      visitDates: Array.from(new Set(visits)).sort().slice(-120),
    };
  } catch {
    return createEmptyTelemetry(nowMs, todayIso);
  }
}

export function saveLearningTelemetry(
  store: LearningTelemetryStore,
  storage?: Pick<Storage, 'setItem'>
): void {
  try {
    const target = storage || (typeof window !== 'undefined' ? personal() : undefined);
    target?.setItem(LEARNING_TELEMETRY_KEY, JSON.stringify(store));
  } catch {
    // Telemetry is strictly best-effort and must never interrupt gameplay.
  }
}

export function recordGameStartEvent(
  store: LearningTelemetryStore,
  gameType: GameType,
  opts?: { isSpacedReview?: boolean; scopeGroupId?: string; nowMs?: number }
): LearningTelemetryStore {
  const now = opts?.nowMs ?? Date.now();
  const nextStarts = {
    ...store.startsByGameType,
    [gameType]: (store.startsByGameType[gameType] || 0) + 1,
  };
  const nextGroups = { ...store.specialtyUsageByGroup };
  if (opts?.scopeGroupId && opts.scopeGroupId !== 'all') {
    nextGroups[opts.scopeGroupId] = (nextGroups[opts.scopeGroupId] || 0) + 1;
  }
  return {
    ...store,
    firstGameStartedAt: store.firstGameStartedAt ?? now,
    startsByGameType: nextStarts,
    spacedReviewStarts: store.spacedReviewStarts + (opts?.isSpacedReview ? 1 : 0),
    specialtyUsageByGroup: nextGroups,
  };
}

export function recordGameCompletionEvent(
  store: LearningTelemetryStore,
  gameType: GameType,
  opts?: { recalledAfterIntervalDelta?: number; nowMs?: number }
): LearningTelemetryStore {
  const now = opts?.nowMs ?? Date.now();
  const nextCompletions = {
    ...store.completionsByGameType,
    [gameType]: (store.completionsByGameType[gameType] || 0) + 1,
  };
  return {
    ...store,
    firstGameCompletedAt: store.firstGameCompletedAt ?? now,
    completionsByGameType: nextCompletions,
    recalledAfterIntervalCount: store.recalledAfterIntervalCount + Math.max(0, opts?.recalledAfterIntervalDelta || 0),
  };
}

export function summarizeLearningTelemetry(
  store: LearningTelemetryStore,
  todayIso = getTodayIsoDate()
): LearningTelemetrySummary {
  const timeToFirstGameSec =
    store.firstGameStartedAt !== null && store.firstGameStartedAt >= store.firstVisitAt
      ? Math.round((store.firstGameStartedAt - store.firstVisitAt) / 1000)
      : null;

  const totalStarts = Object.values(store.startsByGameType).reduce((acc, n) => acc + (n || 0), 0);
  const totalCompletions = Object.values(store.completionsByGameType).reduce((acc, n) => acc + (n || 0), 0);
  const completionRatePct =
    totalStarts > 0 ? Math.min(100, Math.round((totalCompletions / totalStarts) * 100)) : null;

  const sortedVisits = [...store.visitDates].sort();
  const firstDayMs = sortedVisits[0] ? Date.parse(`${sortedVisits[0]}T00:00:00Z`) : NaN;
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const elapsedDays = Number.isFinite(firstDayMs) && Number.isFinite(todayMs)
    ? Math.floor((todayMs - firstDayMs) / 86400000)
    : 0;

  const hasVisitOffset = (minDays: number) =>
    sortedVisits.some((d) => {
      const ms = Date.parse(`${d}T00:00:00Z`);
      return Number.isFinite(ms) && Math.floor((ms - firstDayMs) / 86400000) >= minDays;
    });

  const returnedDay1 = elapsedDays >= 1 ? hasVisitOffset(1) : null;
  const returnedDay7 = elapsedDays >= 7 ? hasVisitOffset(7) : null;

  const types = Array.from(
    new Set([...Object.keys(store.startsByGameType), ...Object.keys(store.completionsByGameType)])
  ) as GameType[];
  const topGameTypes = types
    .map((gameType) => ({
      gameType,
      starts: store.startsByGameType[gameType] || 0,
      completions: store.completionsByGameType[gameType] || 0,
    }))
    .sort((a, b) => b.starts - a.starts);

  return {
    timeToFirstGameSec,
    firstGameCompleted: store.firstGameCompletedAt !== null,
    totalStarts,
    totalCompletions,
    completionRatePct,
    spacedReviewStarts: store.spacedReviewStarts,
    recalledAfterIntervalCount: store.recalledAfterIntervalCount,
    returnedDay1,
    returnedDay7,
    activeDaysCount: sortedVisits.length,
    topGameTypes,
  };
}
