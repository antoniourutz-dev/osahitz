import type {
  ConnectionsBoard,
  GameInstance,
  RoscoSlot,
  HitzsudokuaBoard,
  CrosswordBoard,
  CorpusSnapshot,
  HitzeraikuntzaBoard,
  HitzkodeaBoard,
  HitzlabirintoaBoard,
} from '../types/osasun';
import { normalizeAnswer, normalizePhrase } from '../engines/prng';
import { getGameAvailability, gradeGame } from '../engines/registry';
import { allGroupIds } from '../data/oposikAdapter';
import { assembleExpressionFragments } from '../engines/phase2Engines';

/** Recover the actual bank pieces, including wrong attempts, only when they agree with the saved answer. */
export function restorePhraseSelections(board: HitzeraikuntzaBoard, answers: Record<string, string>, saved: Record<string, string[]> = {}) {
  const result: Record<string, string[]> = {};
  const used = new Set<string>();
  for (const expression of board.expressions) {
    const raw = normalizePhrase(answers[expression.id] || '');
    if (!raw) continue;
    const previous = Array.isArray(saved?.[expression.id]) ? saved[expression.id] : [];
    const fragments = previous.map(id => board.pool.find(fragment => fragment.id === id));
    let ids: string[] = [];
    if (previous.length && new Set(previous).size === previous.length && fragments.every(f => f && !used.has(f.id)) &&
        normalizePhrase(assembleExpressionFragments(fragments.map(f => f!.text), expression.separator)) === raw) {
      ids = previous;
    } else {
      for (let count = 1; count <= expression.fragments.length; count++) {
        if (normalizePhrase(assembleExpressionFragments(expression.fragments.slice(0, count), expression.separator)) !== raw) continue;
        const canonical = expression.fragments.slice(0, count).map((_, position) => board.pool.find(f => f.expressionId === expression.id && f.position === position));
        if (canonical.every(f => f && !used.has(f.id))) ids = canonical.map(f => f!.id);
      }
    }
    result[expression.id] = ids;
    ids.forEach(id => used.add(id));
  }
  return result;
}

export function restoreMazeTrail(board: HitzlabirintoaBoard, answers: Record<string, string>, saved: string[] = []) {
  const selected = board.cells.map(c => `${c.r},${c.c}`).filter(key => answers[key] === '1');
  return [...new Set([...(Array.isArray(saved) ? saved : []).filter(key => selected.includes(key)), ...selected])];
}

export function hasVerbCircuitMaterial(corpus: CorpusSnapshot): boolean {
  return getGameAvailability(corpus, {
    gameType: 'aditz_zirkuitua', seed: 'AVAILABILITY', title: '',
    selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [], wordCount: 6,
    difficulty: 'ertaina', includePhrases: false, clueLang: 'eu',
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
  }).available;
}

/** Updates every word sharing a cell, including erased letters and partial answers. */
export function updateCrosswordAnswer(
  board: CrosswordBoard,
  answers: Record<string, string>,
  entryId: string,
  value: string,
  position?: number
): Record<string, string> {
  const entry = board.entries.find((candidate) => candidate.id === entryId);
  if (!entry) return answers;
  const next = { ...answers };
  const clean = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z ]/g, '');
  const start = position ?? 0;
  const end = position === undefined ? entry.word.length : Math.min(entry.word.length, position + 1);
  for (let pos = start; pos < end; pos++) {
    const r = entry.r + (entry.dir === 'V' ? pos : 0);
    const c = entry.c + (entry.dir === 'H' ? pos : 0);
    const letter = (position === undefined ? clean[pos] : clean[0]) || ' ';
    for (const word of board.entries) {
      const index = word.dir === 'H'
        ? r === word.r && c >= word.c && c < word.c + word.word.length ? c - word.c : -1
        : c === word.c && r >= word.r && r < word.r + word.word.length ? r - word.r : -1;
      if (index < 0) continue;
      const chars = Array.from({ length: word.word.length }, (_, i) => next[word.id]?.[i] || ' ');
      chars[index] = letter;
      next[word.id] = chars.join('').replace(/\s+$/, '');
    }
  }
  return next;
}

/** Revalidates awarded keys against current answers so edited mistakes never remain green. */
export function getCurrentVerifiedKeys(
  game: GameInstance,
  answers: Record<string, string>,
  awardedKeys: ReadonlySet<string>
): Set<string> {
  const result = gradeGame(game, answers);
  return new Set([...awardedKeys].filter((key) => {
    if (game.board.kind === 'hitz_multzoak') {
      const group = game.board.groups.find((candidate) => candidate.id === key);
      if (group) return group.terms.every((term) => result.itemResults[term.code] === 'correct');
    }
    return result.itemResults[key] === 'correct';
  }));
}

/** Progress follows the same answer units and correctness rules as final grading. */
export function getAnswerProgress(game: GameInstance, answers: Record<string, string>) {
  const result = gradeGame(game, answers);
  return { filled: result.correct, total: result.total, pct: result.scorePct };
}

export const CONNECTIONS_MAX_MISTAKES = 4;

export interface ConnectionsGuessResult {
  matchedGroup: ConnectionsBoard['groups'][number] | null;
  oneAway: boolean;
}

export function applyConnectionsMistake(mistakesLeft: number): {
  nextMistakesLeft: number;
  outOfLives: boolean;
} {
  const nextMistakesLeft = Math.max(0, mistakesLeft - 1);
  return {
    nextMistakesLeft,
    outOfLives: nextMistakesLeft === 0,
  };
}

/**
 * Evaluates a 4-tile selection in Conexiones 4x4 (NYT Connections style).
 * Returns the matched group if all 4 tiles share the same groupId, or oneAway=true if 3 of 4 match.
 */
export function evaluateConnectionsGuess(
  board: ConnectionsBoard,
  selectedCodes: string[]
): ConnectionsGuessResult {
  if (selectedCodes.length !== 4 || new Set(selectedCodes).size !== 4) {
    return { matchedGroup: null, oneAway: false };
  }
  const counts = new Map<string, number>();
  for (const code of selectedCodes) {
    const tile = board.tiles.find((t) => t.code === code);
    if (!tile) continue;
    counts.set(tile.groupId, (counts.get(tile.groupId) || 0) + 1);
  }
  let topGroupId: string | null = null;
  let topCount = 0;
  for (const [gid, c] of counts.entries()) {
    if (c > topCount) {
      topCount = c;
      topGroupId = gid;
    }
  }
  if (topCount === 4 && topGroupId) {
    const matchedGroup = board.groups.find((g) => g.id === topGroupId) || null;
    return { matchedGroup, oneAway: false };
  }
  return { matchedGroup: null, oneAway: topCount === 3 };
}

/**
 * Detects live row, column, and 2x2 sub-box conflicts in 4x4 bilingual Word Sudoku.
 * Returns a Set of "r,c" keys that are currently in conflict.
 */
export function findSudokuConflicts(
  board: HitzsudokuaBoard,
  answers: Record<string, string>
): Set<string> {
  const conflicts = new Set<string>();
  const valAt = (r: number, c: number): number | null => {
    const cell = board.cells.find((x) => x.r === r && x.c === c);
    if (!cell) return null;
    if (cell.given) return cell.solutionSymbol;
    const raw = answers[`${r},${c}`];
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 1 && n <= 4 ? n : null;
  };

  const checkGroup = (coords: [number, number][]) => {
    const byVal = new Map<number, string[]>();
    for (const [r, c] of coords) {
      const v = valAt(r, c);
      if (v === null) continue;
      const list = byVal.get(v) || [];
      list.push(`${r},${c}`);
      byVal.set(v, list);
    }
    for (const keys of byVal.values()) {
      if (keys.length > 1) {
        keys.forEach((k) => conflicts.add(k));
      }
    }
  };

  // Rows & columns
  for (let i = 0; i < 4; i++) {
    checkGroup([
      [i, 0],
      [i, 1],
      [i, 2],
      [i, 3],
    ]);
    checkGroup([
      [0, i],
      [1, i],
      [2, i],
      [3, i],
    ]);
  }
  // 2x2 boxes
  for (const br of [0, 2]) {
    for (const bc of [0, 2]) {
      checkGroup([
        [br, bc],
        [br, bc + 1],
        [br + 1, bc],
        [br + 1, bc + 1],
      ]);
    }
  }
  return conflicts;
}

/**
 * Finds the next unsolved letter index on El Rosco wrapping around the wheel.
 */
export function findNextUnsolvedRoscoIndex(
  slots: RoscoSlot[],
  currentIdx: number,
  solvedLetters: Set<string>
): number {
  if (!slots.length) return 0;
  for (let offset = 1; offset <= slots.length; offset++) {
    const idx = (currentIdx + offset) % slots.length;
    if (!solvedLetters.has(slots[idx].letter)) return idx;
  }
  return currentIdx;
}

/**
 * Finds the next unsolved Crossword entry id in reading order (Horizontals then Verticals).
 */
export function findNextUnsolvedCrosswordId(
  entries: { id: string; dir: 'H' | 'V'; number: number }[],
  currentId: string,
  solvedIds: Set<string>
): string {
  if (!entries.length) return currentId;
  const ordered = entries.slice().sort((a, b) => {
    if (a.dir !== b.dir) return a.dir === 'H' ? -1 : 1;
    return a.number - b.number;
  });
  const curIdx = Math.max(
    0,
    ordered.findIndex((e) => e.id === currentId)
  );
  for (let offset = 1; offset <= ordered.length; offset++) {
    const candidate = ordered[(curIdx + offset) % ordered.length];
    if (!solvedIds.has(candidate.id)) return candidate.id;
  }
  return ordered[(curIdx + 1) % ordered.length].id;
}

/**
 * Checks whether a single answer item is correct for instant micro-feedback & combo scoring.
 */
export function isSingleItemCorrect(
  game: GameInstance,
  itemKey: string,
  candidateValue: string
): boolean {
  const b = game.board;
  const norm = normalizeAnswer(candidateValue || '');
  if (!norm) return false;

  switch (b.kind) {
    case 'hitz_ezkutua':
    case 'hitz_loturak':
    case 'kontsulta':
      return gradeGame(game,{[itemKey]:candidateValue}).itemResults[itemKey]==='correct';
    case 'gurutzegrama': {
      const entry = b.entries.find((e) => e.id === itemKey);
      return Boolean(entry && norm === entry.word);
    }
    case 'hexahitz': {
      const petal = b.petals.find((p) => p.code === itemKey);
      return Boolean(petal && norm === petal.answer);
    }
    case 'osasunmetro': {
      const st = b.stations.find((s) => s.code === itemKey);
      return Boolean(st && norm === normalizeAnswer(st.lemma_eu));
    }
    case 'hitzkodea': {
      if (itemKey === 'TARGET') return norm === b.targetWord;
      const row = b.rows.find((r) => r.code === itemKey);
      return Boolean(row && norm === row.word);
    }
    case 'hitzeraikuntza': {
      const expr = b.expressions.find((e) => e.id === itemKey);
      return Boolean(expr && normalizePhrase(candidateValue) === normalizePhrase(expr.original));
    }
    case 'aditz_zirkuitua': {
      const pair = b.pairs.find((p) => p.id === itemKey);
      return Boolean(pair && (pair.acceptedVerbs?.length ? pair.acceptedVerbs : [pair.verb_eu])
        .some((verb) => normalizePhrase(candidateValue) === normalizePhrase(verb)));
    }
    case 'osasun_roskoa':
    case 'osasun_espedientea':
      return gradeGame(game,{[itemKey]:candidateValue}).itemResults[itemKey]==='correct';
    default:
      return false;
  }
}

/** Secret letters are earned from complete correct rows, never raw guesses. */
export function unlockedSecretLetters(board:HitzkodeaBoard,answers:Record<string,string>,reveal=false):string[]{
 return board.rows.map(row=>reveal||normalizeAnswer(answers[row.code]||'')===row.word?row.word[row.extractIndex]:'');
}
export function canEditExpression(game:GameInstance,answers:Record<string,string>,id:string,showSolutions=false):boolean{
 return game.board.kind==='hitzeraikuntza'&&!showSolutions&&game.board.expressions.some(e=>e.id===id)&&!isSingleItemCorrect(game,id,answers[id]||'');
}
