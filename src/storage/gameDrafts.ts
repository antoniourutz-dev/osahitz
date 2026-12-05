export interface GameDraft {
  gameId: string;
  answers: Record<string, string>;
  solvedConnGroupIds?: string[];
  connMistakesLeft?: number;
  elapsedSec: number;
  hintsUsed: number;
  updatedAt: number;
}

const DRAFTS_STORAGE_KEY = 'osasun_jokoak_active_drafts_v1';
const MAX_STORED_DRAFTS = 20;

export function isDraftNonEmpty(draft: Pick<GameDraft, 'answers' | 'solvedConnGroupIds' | 'connMistakesLeft'>): boolean {
  const hasAnswer = Object.values(draft.answers || {}).some((v) => String(v || '').trim().length > 0);
  const hasSolvedGroup = Array.isArray(draft.solvedConnGroupIds) && draft.solvedConnGroupIds.length > 0;
  const hasMistake = typeof draft.connMistakesLeft === 'number' && draft.connMistakesLeft < 4;
  return hasAnswer || hasSolvedGroup || hasMistake;
}

export function pruneDraftsMap(
  map: Record<string, GameDraft>,
  maxEntries = MAX_STORED_DRAFTS
): Record<string, GameDraft> {
  const entries = Object.entries(map);
  if (entries.length <= maxEntries) return map;
  entries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  return Object.fromEntries(entries.slice(0, maxEntries));
}

function readAllDrafts(): Record<string, GameDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, GameDraft>) : {};
  } catch {
    return {};
  }
}

function writeAllDrafts(map: Record<string, GameDraft>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(pruneDraftsMap(map)));
  } catch {
    // Gracefully ignore storage quota issues
  }
}

export function loadGameDraft(gameId: string): GameDraft | null {
  const all = readAllDrafts();
  const draft = all[gameId];
  if (!draft || !isDraftNonEmpty(draft)) return null;
  return draft;
}

export function saveGameDraft(draft: GameDraft): void {
  if (!draft.gameId) return;
  const all = readAllDrafts();
  if (!isDraftNonEmpty(draft)) {
    if (all[draft.gameId]) {
      delete all[draft.gameId];
      writeAllDrafts(all);
    }
    return;
  }
  all[draft.gameId] = { ...draft, updatedAt: Date.now() };
  writeAllDrafts(all);
}

export function clearGameDraft(gameId: string): void {
  if (!gameId) return;
  const all = readAllDrafts();
  if (all[gameId]) {
    delete all[gameId];
    writeAllDrafts(all);
  }
}

const LAST_PLAY_GAME_KEY = 'osasun_jokoak_last_play_game_v1';

export function saveLastActivePlayGame<T>(game: T | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!game) {
      window.localStorage.removeItem(LAST_PLAY_GAME_KEY);
    } else {
      window.localStorage.setItem(LAST_PLAY_GAME_KEY, JSON.stringify(game));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadLastActivePlayGame<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_PLAY_GAME_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
