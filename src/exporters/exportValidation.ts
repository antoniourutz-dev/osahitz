import type { GameInstance } from '../types/osasun';
import { validateGame } from '../engines/registry';
import { getClueParts } from '../utils/clueFormatter';

/** Recheck the current snapshot, including edits made after generation. */
export function assertGameExportable(game: GameInstance): void {
  const validation = validateGame(game);
  const errors = [...validation.errors];
  if (game.clues.some((clue) => !getClueParts(clue, game.clueLang).main)) {
    errors.push('Hay pistas vacías o sin definición. Revisa las pistas antes de exportar.');
  }
  if (!validation.valid || errors.length) {
    throw new Error(`No se puede exportar «${game.title}»: ${Array.from(new Set(errors)).join(' ')}`);
  }
}
