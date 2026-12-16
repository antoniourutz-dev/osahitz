import {personal} from '../storage/account';
import { getTodayIsoDate } from './playerProgress';
import type { DiscoveredWordRecord } from './discoveredWords';

export interface SrsWordState {
  code: string;
  /** Leitner mastery box 0..5 -> intervals [0, 1, 3, 7, 14, 30] days */
  box: number;
  verifiedSpacing?: boolean;
  successCount: number;
  lapseCount: number;
  lastReviewedDate: string;
  nextReviewDate: string;
}

export type SrsStore = Record<string, SrsWordState>;

const SRS_STORAGE_KEY = 'osahitz_srs_v1';
const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;

export function addDaysIso(dateStr: string, days: number): string {
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  if (!Number.isFinite(ms)) return dateStr;
  return new Date(ms + days * 86400000).toISOString().slice(0, 10);
}

export function loadSrsStore(): SrsStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = personal().getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: SrsStore = {};
    for (const [code, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const item = val as Partial<SrsWordState>;
      if (typeof item.nextReviewDate !== 'string') continue;
      out[code] = {
        code,
        box: Math.max(0, Math.min(5, Math.floor(Number(item.box) || 0))),
        verifiedSpacing: item.verifiedSpacing === true,
        successCount: Math.max(0, Math.floor(Number(item.successCount) || 0)),
        lapseCount: Math.max(0, Math.floor(Number(item.lapseCount) || 0)),
        lastReviewedDate: typeof item.lastReviewedDate === 'string' ? item.lastReviewedDate : item.nextReviewDate,
        nextReviewDate: item.nextReviewDate,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveSrsStore(store: SrsStore): void {
  if (typeof window === 'undefined') return;
  try {
    personal().setItem(SRS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // SRS state is additive; never disrupt core game progress if storage quota is tight.
  }
}

/**
 * Updates spaced-repetition intervals after completing a game round.
 * Clean solves (no hints) promote each word up one Leitner box; rounds requiring hints
 * reinforce recall sooner without erasing mastery history.
 */
export function recordGameReviewInSrs(
  store: SrsStore,
  codes: readonly string[],
  options: { hintsUsed: number; todayStr?: string; assistedCodes?: readonly string[]; recognitionOnly?: boolean }
): SrsStore {
  const today = options.todayStr || getTodayIsoDate();
  const assisted = new Set(options.assistedCodes);
  const next: SrsStore = { ...store };

  for (const code of new Set(codes.filter(Boolean))) {
    const prev = next[code];
    if (prev && (today <= prev.lastReviewedDate || today < prev.nextReviewDate)) continue;
    const clean = !assisted.has(code) && (assisted.size > 0 || !options.hintsUsed);
    // Historical records include same-day repetitions. Keep totals but re-establish spacing.
    const currentBox = prev?.verifiedSpacing ? prev.box : Math.min(1, prev?.box ?? 0);
    if (options.recognitionOnly && currentBox >= 1) continue;
    const nextBox = clean ? Math.min(5, currentBox + 1) : 1;
    const interval = BOX_INTERVAL_DAYS[nextBox];
    next[code] = {
      code,
      verifiedSpacing: true,
      box: nextBox,
      successCount: (prev?.successCount || 0) + Number(clean),
      lapseCount: (prev?.lapseCount || 0) + Number(!clean),
      lastReviewedDate: today,
      nextReviewDate: addDaysIso(today, interval),
    };
  }
  return next;
}

/**
 * Flagging a word as difficult schedules it for immediate review (box 0)
 * and records a lapse so recurrently tricky terms float to the top of review sessions.
 */
export function recordDifficultInSrs(
  store: SrsStore,
  code: string,
  difficult: boolean,
  todayStr = getTodayIsoDate()
): SrsStore {
  if (!code) return store;
  const prev = store[code];
  const next: SrsStore = { ...store };
  if (difficult) {
    next[code] = {
      code,
      box: 0,
      successCount: prev?.successCount || 0,
      lapseCount: (prev?.lapseCount || 0) + 1,
      lastReviewedDate: prev?.lastReviewedDate || todayStr,
      nextReviewDate: todayStr,
    };
  } else if (prev && prev.box === 0) {
    next[code] = {
      ...prev,
      box: 1,
      nextReviewDate: addDaysIso(todayStr, BOX_INTERVAL_DAYS[1]),
    };
  }
  return next;
}

export type SrsMasteryStage = 'seen' | 'recognized' | 'recalled' | 'consolidated';

export interface SpacedReviewSummary {
  dueWords: DiscoveredWordRecord[];
  recurrentWords: DiscoveredWordRecord[];
  masteredCount: number;
  learningCount: number;
  stageCounts: Record<SrsMasteryStage, number>;
}

export function classifySrsStage(box: number, difficult: boolean): SrsMasteryStage {
  if (difficult || box <= 0) return 'seen';
  if (box === 1) return 'recognized';
  if (box <= 3) return 'recalled';
  return 'consolidated';
}

export function evaluateSpacedReview(
  store: SrsStore,
  discoveredWords: readonly DiscoveredWordRecord[],
  todayStr = getTodayIsoDate()
): SpacedReviewSummary {
  const due: { word: DiscoveredWordRecord; priority: number }[] = [];
  const recurrent: { word: DiscoveredWordRecord; lapses: number }[] = [];
  const stageCounts: Record<SrsMasteryStage, number> = {
    seen: 0,
    recognized: 0,
    recalled: 0,
    consolidated: 0,
  };
  let masteredCount = 0;
  let learningCount = 0;

  for (const word of discoveredWords) {
    const state = store[word.code];
    const box = state?.verifiedSpacing ? state.box : Math.min(1, state?.box ?? (word.difficult ? 0 : 1));
    const nextDate = state?.verifiedSpacing ? state.nextReviewDate
      : addDaysIso(state?.lastReviewedDate || word.lastSeenDate, BOX_INTERVAL_DAYS[box]);
    const lapses = (state?.lapseCount || 0) + (word.difficult ? 1 : 0);

    const stage = classifySrsStage(box, Boolean(word.difficult));
    stageCounts[stage]++;

    if (stage === 'consolidated') masteredCount++;
    else learningCount++;

    if (lapses >= 1) {
      recurrent.push({ word, lapses });
    }

    if (word.difficult || nextDate <= todayStr) {
      const overdueDays = Math.max(0, Math.floor((Date.parse(`${todayStr}T00:00:00Z`) - Date.parse(`${nextDate}T00:00:00Z`)) / 86400000));
      const priority = (word.difficult ? 100 : 0) + lapses * 15 + overdueDays * 3 + (5 - box) * 5;
      due.push({ word, priority });
    }
  }

  due.sort((a, b) => b.priority - a.priority || a.word.lemma_eu.localeCompare(b.word.lemma_eu, 'eu'));
  recurrent.sort((a, b) => b.lapses - a.lapses || a.word.lemma_eu.localeCompare(b.word.lemma_eu, 'eu'));

  return {
    dueWords: due.map((x) => x.word),
    recurrentWords: recurrent.map((x) => x.word),
    masteredCount,
    learningCount,
    stageCounts,
  };
}
