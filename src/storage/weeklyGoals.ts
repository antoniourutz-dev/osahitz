import {personal} from '../storage/account';
import { getTodayIsoDate } from './playerProgress';
import type { DiscoveredWordRecord } from './discoveredWords';
import { BROAD_SPECIALTY_GROUPS, rootSpecialtyCode } from '../data/oposikAdapter';

export interface WeeklyGoalConfig {
  targetDays: 2 | 3 | 5;
}

export interface WeeklyDaySlot {
  dateStr: string;
  weekdayIdx: number; // 0=Mon .. 6=Sun
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeeklyGoalSummary {
  targetDays: 2 | 3 | 5;
  activeDays: number;
  completed: boolean;
  days: WeeklyDaySlot[];
}

export const WEEKLY_GOAL_KEY = 'osahitz_weekly_goal_v1';
const ALLOWED_TARGETS = new Set([2, 3, 5]);

export function loadWeeklyGoal(storage?: Pick<Storage, 'getItem'>): WeeklyGoalConfig {
  try {
    const source = storage || (typeof window !== 'undefined' ? personal() : undefined);
    const raw = JSON.parse(source?.getItem(WEEKLY_GOAL_KEY) || 'null');
    const target = Number(raw?.targetDays);
    return { targetDays: ALLOWED_TARGETS.has(target) ? (target as 2 | 3 | 5) : 3 };
  } catch {
    return { targetDays: 3 };
  }
}

export function saveWeeklyGoal(config: WeeklyGoalConfig, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const target = storage || (typeof window !== 'undefined' ? personal() : undefined);
    target?.setItem(WEEKLY_GOAL_KEY, JSON.stringify({ targetDays: config.targetDays }));
  } catch {
    // Optional preference
  }
}

export function evaluateWeeklyGoal(
  playedDates: readonly string[],
  targetDays: 2 | 3 | 5 = 3,
  todayStr = getTodayIsoDate()
): WeeklyGoalSummary {
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(todayMs)) {
    return { targetDays, activeDays: 0, completed: false, days: [] };
  }
  const d = new Date(todayMs);
  const mondayOffset = (d.getUTCDay() + 6) % 7;
  const mondayMs = todayMs - mondayOffset * 86400000;
  const playedSet = new Set(playedDates);

  const days: WeeklyDaySlot[] = Array.from({ length: 7 }, (_, i) => {
    const dateStr = new Date(mondayMs + i * 86400000).toISOString().slice(0, 10);
    return {
      dateStr,
      weekdayIdx: i,
      active: playedSet.has(dateStr),
      isToday: dateStr === todayStr,
      isFuture: dateStr > todayStr,
    };
  });

  const activeDays = days.filter((slot) => slot.active).length;
  return {
    targetDays,
    activeDays,
    completed: activeDays >= targetDays,
    days,
  };
}

export interface SpecialtyCollectionProgress {
  groupId: string;
  label_eu: string;
  label_es: string;
  count: number;
}

/**
 * Summarizes discovered vocabulary across the 8 broad healthcare specialty groups.
 */
export function evaluateSpecialtyCollections(
  discoveredWords: readonly DiscoveredWordRecord[]
): SpecialtyCollectionProgress[] {
  const counts = new Map<string, number>();
  for (const word of discoveredWords) {
    const rawSpec = (word.specialty || '').trim().toLowerCase();
    const root = rootSpecialtyCode(rawSpec);
    const matched = BROAD_SPECIALTY_GROUPS.find(
      (g) =>
        g.roots.includes(root) ||
        g.label_eu.toLowerCase() === rawSpec ||
        g.label_es.toLowerCase() === rawSpec ||
        g.roots.some((r) => rawSpec.includes(r.replace(/_/g, ' ')))
    );
    const key = matched ? matched.id : 'cuerpo';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return BROAD_SPECIALTY_GROUPS.map((g) => ({
    groupId: g.id,
    label_eu: g.label_eu,
    label_es: g.label_es,
    count: counts.get(g.id) || 0,
  })).sort((a, b) => b.count - a.count);
}
