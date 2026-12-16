import {personal} from '../storage/account';
import { assertGameSnapshot } from './editorialLibrary';
import { validateGame } from '../engines/registry';

export {
  clearGameDraft,
  gameDraftKey,
  hasStoredLastPlayGame,
  isDraftNonEmpty,
  loadGameDraft,
  pruneDraftsMap,
  saveGameDraft,
  saveLastActivePlayGame,
  type GameDraft,
} from './gameDraftLight';

const LAST_PLAY_GAME_KEY = 'osasun_jokoak_last_play_game_v1';

export function loadLastActivePlayGame<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = personal().getItem(LAST_PLAY_GAME_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    assertGameSnapshot(parsed);
    if (!validateGame(parsed).valid) return null;
    return parsed as T;
  } catch {
    return null;
  }
}
