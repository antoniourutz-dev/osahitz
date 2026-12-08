import { assertGameSnapshot } from './editorialLibrary';
import { validateGame } from '../engines/registry';
import type { GameInstance, GameType } from '../types/osasun';

export interface GameDraft {
  gameId: string;
  answers: Record<string, string>;
  solvedConnGroupIds?: string[];
  connMistakesLeft?: number;
  phraseBankSelections?: Record<string, string[]>;
  mazeTrailOrder?: string[];
  elapsedSec: number;
  hintsUsed: number;
  blitzMode?: boolean;
  combo?: number;
  maxCombo?: number;
  awardedCorrectKeys?: string[];
  nudgedKeys?: string[];
  activeCrosswordId?: string;
  activeCrosswordPos?: number;
  activeRoscoLetter?: string;
  roscoWrongLetters?: string[];
  showSolutions?: boolean;
  updatedAt: number;
}

/** Shared key for persistence and the home resume action. */
export function gameDraftKey(game:{id:string;seed:string;engineVersion:string}):string {
  return game.id+'::'+game.seed+'::'+game.engineVersion;
}

const DRAFTS_STORAGE_KEY = 'osasun_jokoak_active_drafts_v1';
const MAX_STORED_DRAFTS = 20;

export function isDraftNonEmpty(draft: Pick<GameDraft, 'answers' | 'solvedConnGroupIds' | 'connMistakesLeft'> & Partial<Pick<GameDraft, 'hintsUsed' | 'elapsedSec'>>): boolean {
  const hasAnswer = Object.values(draft.answers || {}).some((v) => String(v || '').trim().length > 0);
  const hasSolvedGroup = Array.isArray(draft.solvedConnGroupIds) && draft.solvedConnGroupIds.length > 0;
  const hasMistake = typeof draft.connMistakesLeft === 'number' && draft.connMistakesLeft < 4;
  return hasAnswer || hasSolvedGroup || hasMistake || (draft.hintsUsed || 0) > 0 || (draft.elapsedSec || 0) > 0;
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
    throw new Error('No se pudo guardar la partida en curso. Comprueba el espacio y los permisos del navegador.');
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
const PLAY_GAMES_BY_TYPE_KEY = 'osahitz_play_games_by_type_v1';

export function saveLastActivePlayGame(game: GameInstance | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!game) {
      window.localStorage.removeItem(LAST_PLAY_GAME_KEY);
    } else {
      window.localStorage.setItem(LAST_PLAY_GAME_KEY, JSON.stringify(game));
      // Retain a resumable snapshot per game type, not just the latest game.
      let games: Record<string, unknown> = {};
      try { games = JSON.parse(window.localStorage.getItem(PLAY_GAMES_BY_TYPE_KEY) || '{}') || {}; } catch { /* recover corrupt storage */ }
      if (typeof games !== 'object' || Array.isArray(games)) games = {};
      games[game.gameType] = game;
      window.localStorage.setItem(PLAY_GAMES_BY_TYPE_KEY, JSON.stringify(games));
    }
  } catch {
    throw new Error('No se pudo guardar la última partida en este navegador.');
  }
}

export function loadLastActivePlayGame<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_PLAY_GAME_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    assertGameSnapshot(parsed);
    if (!validateGame(parsed).valid) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function loadLastActivePlayGameForType(type: GameType): GameInstance | null {
  if (typeof window === 'undefined' || type === 'hitz_ezkutua') return null;
  try {
    const games = JSON.parse(window.localStorage.getItem(PLAY_GAMES_BY_TYPE_KEY) || '{}');
    const game: unknown = games?.[type];
    if (game) {
      assertGameSnapshot(game);
      if (game.gameType === type && validateGame(game).valid) return game;
    }
  } catch { /* use legacy snapshot when possible */ }
  const legacy = loadLastActivePlayGame<GameInstance>();
  return legacy?.gameType === type ? legacy : null;
}
