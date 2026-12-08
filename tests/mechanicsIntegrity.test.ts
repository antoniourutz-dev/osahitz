import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame, gradeGame } from '../src/engines/registry';
import { assembleExpressionFragments } from '../src/engines/phase2Engines';
import {
  getAnswerProgress, getCurrentVerifiedKeys, hasVerbCircuitMaterial,
  isSingleItemCorrect, updateCrosswordAnswer,
} from '../src/utils/boardInteractions';
import { computeHintPatch, computeProgressiveHint } from '../src/utils/gameFeel';
import { isDraftNonEmpty, saveGameDraft, saveLastActivePlayGame } from '../src/storage/gameDrafts';
import { defaultPlayerProgress, recordCompletedGame, savePlayerProgress } from '../src/storage/playerProgress';
import { saveDiscoveredWords } from '../src/storage/discoveredWords';
import type { GameType } from '../src/types/osasun';

const corpus = buildDemoCorpus();
const makeGame = (gameType: GameType) => generateGame(corpus, {
  gameType, seed: 'AUDIT-MECHANICS-01', title: 'Integrity regression',
  selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [],
  wordCount: gameType === 'hitzlabirintoa' ? 16 : 8, difficulty: 'aurreratua',
  includePhrases: gameType === 'hitzeraikuntza', clueLang: 'eu',
  excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
});

test('correct expression pieces agree with final grade, immediate feedback and hints', () => {
  const game = makeGame('hitzeraikuntza');
  assert.equal(game.board.kind, 'hitzeraikuntza');
  const answers = Object.fromEntries(game.board.expressions.map((expression) => [
    expression.id, assembleExpressionFragments(expression.fragments, expression.separator),
  ]));
  assert.equal(gradeGame(game, answers).scorePct, 100);
  for (const [id, value] of Object.entries(answers)) assert.ok(isSingleItemCorrect(game, id, value));
  assert.equal(computeHintPatch(game, answers), null);
  assert.equal(assembleExpressionFragments(['esku', 'higiene'], '-'), 'esku-higiene');
  assert.equal(assembleExpressionFragments(['birikak', 'ausku…', '…ltatu'], ' '), 'birikak auskultatu');
  const expression = game.board.expressions[0];
  const broken = `${expression.original}…`;
  assert.equal(isSingleItemCorrect(game, expression.id, broken), false);
  assert.equal(gradeGame(game, { ...answers, [expression.id]: broken }).itemResults[expression.id], 'wrong');
  assert.ok(computeHintPatch(game, { ...answers, [expression.id]: broken }));
});

test('whole-word crossword edits and deletions propagate through the same shared cell', () => {
  const game = makeGame('gurutzegrama');
  assert.equal(game.board.kind, 'gurutzegrama');
  const board = game.board;
  const horizontal = board.entries.find((h) => h.dir === 'H' && board.entries.some((v) =>
    v.dir === 'V' && v.c >= h.c && v.c < h.c + h.word.length && h.r >= v.r && h.r < v.r + v.word.length));
  assert.ok(horizontal);
  const vertical = board.entries.find((v) => v.dir === 'V' && v.c >= horizontal.c && v.c < horizontal.c + horizontal.word.length
    && horizontal.r >= v.r && horizontal.r < v.r + v.word.length)!;
  const hi = vertical.c - horizontal.c;
  const vi = horizontal.r - vertical.r;
  const replacement = horizontal.word[hi] === 'Z' ? 'X' : 'Z';
  const changedWord = horizontal.word.slice(0, hi) + replacement + horizontal.word.slice(hi + 1);
  const changed = updateCrosswordAnswer(board, game.solutions, horizontal.id, changedWord);
  assert.equal(changed[vertical.id][vi], replacement);
  const verified = getCurrentVerifiedKeys(game, changed, new Set([horizontal.id, vertical.id]));
  assert.equal(verified.has(horizontal.id), false);
  assert.equal(verified.has(vertical.id), false);
  const erased = updateCrosswordAnswer(board, changed, vertical.id, '', vi);
  assert.equal(erased[horizontal.id]?.[hi] || ' ', ' ');
  const restored = updateCrosswordAnswer(board, erased, horizontal.id, horizontal.word);
  assert.equal(restored[vertical.id][vi], horizontal.word[hi]);
  assert.equal(gradeGame(game, restored).scorePct, 100);
});

test('progress measures actual answers rather than the number of descriptive clues', () => {
  for (const type of ['hitz_multzoak', 'hitzsudokua', 'hitzizarrak', 'hitzlabirintoa'] as GameType[]) {
    const game = makeGame(type);
    const empty = getAnswerProgress(game, {});
    assert.equal(empty.pct, 0, type);
    assert.equal(empty.total, gradeGame(game, {}).total, type);
    assert.ok(empty.total > game.clues.length, type);
    const first = Object.fromEntries(Object.entries(game.solutions).slice(0, 1));
    assert.ok(getAnswerProgress(game, first).pct < 100, type);
    assert.equal(getAnswerProgress(game, game.solutions).pct, 100, type);
  }
});

test('maze hints repair an extra marked distractor instead of announcing completion', () => {
  const game = makeGame('hitzlabirintoa');
  assert.equal(game.board.kind, 'hitzlabirintoa');
  const distractor = game.board.cells.find((cell) => !cell.inSolutionPath)!;
  const key = `${distractor.r},${distractor.c}`;
  const answers = { ...game.solutions, [key]: '1' };
  assert.ok(gradeGame(game, answers).scorePct < 100);
  const nudge = computeProgressiveHint(game, answers, new Set());
  assert.ok(nudge);
  assert.equal(nudge.key, key);
  assert.match(nudge.nudge_es, /no pertenece/);
  const reveal = computeProgressiveHint(game, answers, new Set([key]));
  assert.equal(reveal?.value, '');
  assert.equal(gradeGame(game, { ...answers, [key]: reveal!.value! }).scorePct, 100);
});

test('a Sudoku nudge explains the constraint without naming the correct concept', () => {
  const game = makeGame('hitzsudokua');
  assert.equal(game.board.kind, 'hitzsudokua');
  const nudge = computeProgressiveHint(game, {}, new Set())!;
  const cell = game.board.cells.find((candidate) => `${candidate.r},${candidate.c}` === nudge.key)!;
  const concept = game.board.concepts.find((candidate) => candidate.symbol === cell.solutionSymbol)!;
  assert.equal(nudge.level, 'nudge');
  assert.equal(nudge.value, undefined);
  assert.equal(nudge.nudge_eu.includes(concept.lemma_eu), false);
  assert.equal(nudge.nudge_es.includes(concept.meaning_es), false);
  assert.match(nudge.nudge_es, /fila .*columna .*2×2/);
});

test('documented alternative verbs are accepted by feedback, grading and hints alike', () => {
  const game = makeGame('aditz_zirkuitua');
  assert.equal(game.board.kind, 'aditz_zirkuitua');
  const pair = game.board.pairs[0];
  // Controlled contract fixture; this is not a linguistic claim about a new collocation.
  const alternative = pair.verb_eu === 'atera' ? 'hartu' : 'atera';
  pair.acceptedVerbs = [pair.verb_eu, alternative];
  const answers = { ...game.solutions, [pair.id]: alternative.toUpperCase() };
  assert.ok(isSingleItemCorrect(game, pair.id, answers[pair.id]));
  assert.equal(gradeGame(game, answers).scorePct, 100);
  assert.equal(computeHintPatch(game, answers), null);
  assert.equal(hasVerbCircuitMaterial({ ...corpus, items: [] }), false);
});

test('assistance-only drafts survive and cannot produce a no-help achievement', () => {
  assert.ok(isDraftNonEmpty({ answers: {}, hintsUsed: 1 }));
  assert.ok(isDraftNonEmpty({ answers: {}, elapsedSec: 17 }));
  const result = recordCompletedGame(defaultPlayerProgress(), {
    gameId: 'ASSISTED', gameType: 'hitzsudokua', difficulty: 'ertaina',
    hintsUsed: 1, elapsedSec: 120, isDaily: false,
  });
  assert.equal(result.next.noHintWins, 0);
});

test('browser storage write failures are reported for drafts, progress and word album', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceededError'); },
      removeItem: () => { throw new Error('SecurityError'); },
    },
  } });
  try {
    assert.throws(() => saveGameDraft({ gameId: 'TEST', answers: {}, hintsUsed: 1, elapsedSec: 0, updatedAt: 0 }), /No se pudo guardar/);
    assert.throws(() => saveLastActivePlayGame(null), /No se pudo guardar/);
    assert.throws(() => savePlayerProgress(defaultPlayerProgress()), /No se pudo guardar/);
    assert.throws(() => saveDiscoveredWords([]), /No se pudo guardar/);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});


test('task hints follow the selected activity instead of an offscreen earlier answer', () => {
  for(const kind of ['hitzkodea','hitzeraikuntza','osasun_espedientea'] as const){
    const game=makeGame(kind);
    const keys=Object.keys(game.solutions);
    const selected=keys.find(k=>k!==keys[0])!;
    assert.ok(selected);
    const nudge=computeProgressiveHint(game,{},new Set(),selected);
    assert.equal(nudge?.key,selected);
    assert.equal(nudge?.level,'nudge');
    const reveal=computeProgressiveHint(game,{},new Set([selected]),selected);
    assert.equal(reveal?.key,selected);
    assert.equal(reveal?.value,game.solutions[selected]);
  }
});
