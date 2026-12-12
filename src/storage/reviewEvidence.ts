import type { GameInstance } from '../types/osasun';

// Keys used by the board need not match dictionary codes (e.g. rosco letters).
// Unknown help is never credited as independent retrieval.
export function affectedCodes(game: GameInstance, key: string): string[] {
  const {board,sourceTerms} = game;
  const all = sourceTerms.map(t => t.code);
  if (key === '*') return all;
  if (board.kind === 'kontsulta') {
    return board.cards.find(c=>c.id===key)?.entryCodes ?? all;
  }
  if (board.kind === 'hitz_multzoak') {
    const group = board.groups.find(g=>g.id === key);
    if (group) return group.terms.map(t=>t.code);
  }
  const code = board.kind === 'osasun_roskoa' ? board.slots.find(s=>s.letter===key)?.code
    : board.kind === 'hitzkodea' && key === 'TARGET' ? board.targetCode
    : board.kind === 'hitzeraikuntza' ? board.expressions.find(e=>e.id===key)?.code
    : board.kind === 'osasun_espedientea' ? board.tasks.find(t=>t.id===key)?.sourceCode
    : board.kind === 'hitz_loturak' ? board.tiles.find(t=>t.id===key)?.sourceCode
    : undefined;
  const match = code || (all.includes(key) ? key : game.clues.find(c=>c.id===key)?.sourceCode);
  return match && all.includes(match) ? [match] : all;
}
