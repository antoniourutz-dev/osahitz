import type { PlayerProgress } from './playerProgress';
import type { DiscoveredWordRecord } from './discoveredWords';
import type { SrsStore } from './spacedRepetition';
import type { WeeklyGoalConfig } from './weeklyGoals';
import type { ThemePreference } from './themePreference';
import { isThemePreference } from './themePreference';

export const BACKUP_SCHEMA_VERSION = 1;

export interface OsahitzProgressBackup {
  app: 'osahitz';
  schemaVersion: number;
  exportedAt: string;
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  srsStore: SrsStore;
  lexikoBookmarks: string[];
  weeklyGoal: WeeklyGoalConfig;
  themePreference: ThemePreference;
}

export function buildProgressBackup(data: {
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  srsStore: SrsStore;
  lexikoBookmarks: string[];
  weeklyGoal: WeeklyGoalConfig;
  themePreference: ThemePreference;
}): OsahitzProgressBackup {
  return {
    app: 'osahitz',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    progress: data.progress,
    discoveredWords: data.discoveredWords,
    srsStore: data.srsStore,
    lexikoBookmarks: [...new Set(data.lexikoBookmarks)],
    weeklyGoal: data.weeklyGoal,
    themePreference: data.themePreference,
  };
}

export function parseProgressBackup(rawText: string): OsahitzProgressBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Fitxategia ez da JSON baliozkoa / El archivo no contiene JSON válido.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Kopia-formatu baliogabea / Formato de copia no válido.');
  }
  const obj = parsed as Partial<OsahitzProgressBackup>;
  if (obj.app !== 'osahitz' || obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error('Kopia hau ez da Osahitzen bertsio bateragarria / Esta copia no corresponde a una versión compatible de Osahitz.');
  }
  if (!obj.progress || typeof obj.progress.totalPoints !== 'number' || typeof obj.progress.totalSolved !== 'number') {
    throw new Error('Aurrerapen-datuak osatu gabe daude / Faltan datos esenciales de progreso.');
  }
  const discoveredWords = Array.isArray(obj.discoveredWords)
    ? obj.discoveredWords.filter(
        (w): w is DiscoveredWordRecord =>
          Boolean(w && typeof w.code === 'string' && typeof w.lemma_eu === 'string')
      )
    : [];
  const srsStore: SrsStore =
    obj.srsStore && typeof obj.srsStore === 'object' && !Array.isArray(obj.srsStore)
      ? obj.srsStore
      : {};
  const lexikoBookmarks = Array.isArray(obj.lexikoBookmarks)
    ? [...new Set(obj.lexikoBookmarks.filter((c): c is string => typeof c === 'string'))]
    : [];
  const rawGoal = Number(obj.weeklyGoal?.targetDays);
  const targetDays: 2 | 3 | 5 = rawGoal === 2 || rawGoal === 5 ? rawGoal : 3;
  const themePreference: ThemePreference = isThemePreference(obj.themePreference)
    ? obj.themePreference
    : 'auto';

  return {
    app: 'osahitz',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    progress: obj.progress,
    discoveredWords,
    srsStore,
    lexikoBookmarks,
    weeklyGoal: { targetDays },
    themePreference,
  };
}

export function downloadProgressBackup(backup: OsahitzProgressBackup): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `osahitz-progreso-${backup.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
