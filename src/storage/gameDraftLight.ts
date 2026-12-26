import {idleWindow} from './untouched';
import {personal} from '../storage/account';
export interface GameDraft {
  gameId: string;
  answers: Record<string, string>;
  solvedConnGroupIds?: string[];
  connMistakesLeft?: number;
  phraseBankSelections?: Record<string, string[]>;
  mazeTrailOrder?: string[];
  elapsedSec: number;
  verifiedKeys?: string[];
  activeClue?: string;
  blitzMode?: boolean;
  assistedCodes?: string[];
  hintsUsed: number;
  updatedAt: number;
}

/** Shared key for persistence and the home resume action. */
export function gameDraftKey(game: { id: string; seed: string; engineVersion: string }): string {
  return game.id + '::' + game.seed + '::' + game.engineVersion;
}

const DRAFTS_STORAGE_KEY = 'osasun_jokoak_active_drafts_v1';
const LAST_PLAY_GAME_KEY = 'osasun_jokoak_last_play_game_v1';
const MAX_STORED_DRAFTS = 20;

export function isDraftNonEmpty(
  draft: Pick<GameDraft, 'answers' | 'solvedConnGroupIds' | 'connMistakesLeft'> &
    Partial<Pick<GameDraft, 'hintsUsed' | 'elapsedSec'>>
): boolean {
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
    const raw = personal().getItem(DRAFTS_STORAGE_KEY);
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
    personal().setItem(DRAFTS_STORAGE_KEY, JSON.stringify(pruneDraftsMap(map)));
  } catch {
    throw new Error('No se pudo guardar la partida en curso. Comprueba el espacio y los permisos del navegador.');
  }
}

export function loadGameDraft(gameId: string): GameDraft | null {
  const all = readAllDrafts();
  const draft = all[gameId];
  if (!draft || !isDraftNonEmpty(draft)) return null;
  if(Date.now()-draft.updatedAt>=idleWindow&&!isDraftNonEmpty({...draft,elapsedSec:0})&&
    !draft.verifiedKeys?.length&&!draft.assistedCodes?.length&&!draft.blitzMode)return null;
  return draft;
}

export function saveGameDraft(draft: GameDraft): void {
  if (!draft.gameId) return;
  const all = readAllDrafts();
  if (!isDraftNonEmpty({...draft,elapsedSec:0})&&!draft.verifiedKeys?.length&&!draft.assistedCodes?.length&&!draft.blitzMode) {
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

export function saveLastActivePlayGame<T>(game: T | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!game) {
      personal().removeItem(LAST_PLAY_GAME_KEY);
    } else {
      personal().setItem(LAST_PLAY_GAME_KEY, JSON.stringify(game));
    }
  } catch {
    throw new Error('No se pudo guardar la última partida en este navegador.');
  }
}

export function hasStoredLastPlayGame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(personal().getItem(LAST_PLAY_GAME_KEY));
  } catch {
    return false;
  }
}
