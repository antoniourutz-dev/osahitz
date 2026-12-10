import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import {
  applyConnectionsMistake,
  CONNECTIONS_MAX_MISTAKES,
  evaluateConnectionsGuess,
  findNextUnsolvedRoscoIndex,
  findSudokuConflicts,
  isSingleItemCorrect,
} from '../src/utils/boardInteractions';
import { localizeEditorialWarning, parseClueText } from '../src/utils/clueFormatter';
import { isDraftNonEmpty, pruneDraftsMap, type GameDraft } from '../src/storage/gameDrafts';
import {
  buildShareSummary,
  calculateGamePoints,
  defaultPlayerProgress,
  formatElapsedTime,
  getPlayerRank,
  recordCompletedGame,
} from '../src/storage/playerProgress';
import type { ConnectionsBoard, HitzsudokuaBoard, OsasunRoskoaBoard } from '../src/types/osasun';

const corpus = buildDemoCorpus();

function makeGame(type: Parameters<typeof generateGame>[1]['gameType'], wordCount = 8) {
  return generateGame(corpus, {
    gameType: type,
    seed: `INTERACTION-TEST-${type}`,
    title: `Test ${type}`,
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount,
    difficulty: 'ertaina',
    includePhrases: type === 'hitzeraikuntza',
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });
}

test('evaluateConnectionsGuess detects 4/4 match, 3/4 one-away, and 2/4 miss', () => {
  const game = makeGame('hitz_multzoak', 16);
  const board = game.board as ConnectionsBoard;
  const g0 = board.groups[0];
  const g1 = board.groups[1];
  const g0Tiles = board.tiles.filter((t) => t.groupId === g0.id).map((t) => t.code);
  const g1Tiles = board.tiles.filter((t) => t.groupId === g1.id).map((t) => t.code);

  const exact = evaluateConnectionsGuess(board, g0Tiles.slice(0, 4));
  assert.equal(exact.matchedGroup?.id, g0.id);
  assert.equal(exact.oneAway, false);

  const almost = evaluateConnectionsGuess(board, [...g0Tiles.slice(0, 3), g1Tiles[0]]);
  assert.equal(almost.matchedGroup, null);
  assert.equal(almost.oneAway, true);

  const miss = evaluateConnectionsGuess(board, [...g0Tiles.slice(0, 2), ...g1Tiles.slice(0, 2)]);
  assert.equal(miss.matchedGroup, null);
  assert.equal(miss.oneAway, false);

  const short = evaluateConnectionsGuess(board, g0Tiles.slice(0, 3));
  assert.equal(short.matchedGroup, null);
  assert.equal(short.oneAway, false);
});

test('findSudokuConflicts detects clean board and row/column/2x2 box conflicts', () => {
  const game = makeGame('hitzsudokua', 4);
  const board = game.board as HitzsudokuaBoard;

  // Empty answers on a valid generated board should have zero conflicts
  assert.equal(findSudokuConflicts(board, {}).size, 0);

  // Fill every blank cell with its exact solution -> still zero conflicts
  const perfectAnswers: Record<string, string> = {};
  for (const cell of board.cells) {
    if (!cell.given) {
      perfectAnswers[`${cell.r},${cell.c}`] = String(cell.solutionSymbol);
    }
  }
  assert.equal(findSudokuConflicts(board, perfectAnswers).size, 0);

  // Introduce a deliberate row conflict on the first blank cell
  const blankCell = board.cells.find((c) => !c.given);
  assert.ok(blankCell, 'Expected at least one non-given Sudoku cell');
  const otherInRow = board.cells.find((c) => c.r === blankCell.r && c.c !== blankCell.c && c.given);
  if (otherInRow) {
    const conflicting = findSudokuConflicts(board, {
      [`${blankCell.r},${blankCell.c}`]: String(otherInRow.solutionSymbol),
    });
    assert.ok(conflicting.has(`${blankCell.r},${blankCell.c}`));
    assert.ok(conflicting.has(`${otherInRow.r},${otherInRow.c}`));
  }
});

test('findNextUnsolvedRoscoIndex wraps cleanly around solved slots', () => {
  const game = makeGame('osasun_roskoa', 8);
  const board = game.board as OsasunRoskoaBoard;
  const slots = board.slots;
  assert.ok(slots.length >= 4);

  const solved = new Set<string>([slots[1].letter, slots[2].letter]);
  const nextFrom0 = findNextUnsolvedRoscoIndex(slots, 0, solved);
  assert.equal(nextFrom0, 3);

  // Wrap around from last index back to 0
  const nextFromLast = findNextUnsolvedRoscoIndex(slots, slots.length - 1, solved);
  assert.equal(nextFromLast, 0);
});

test('isSingleItemCorrect verifies individual items across crossword, hexahitz, hitzkodea, and rosco', () => {
  const cw = makeGame('gurutzegrama', 6);
  if (cw.board.kind === 'gurutzegrama') {
    const entry = cw.board.entries[0];
    assert.equal(isSingleItemCorrect(cw, entry.id, entry.word.toLowerCase()), true);
    assert.equal(isSingleItemCorrect(cw, entry.id, 'ZZZZZ'), false);
  }

  const hex = makeGame('hexahitz', 6);
  if (hex.board.kind === 'hexahitz') {
    const p = hex.board.petals[0];
    assert.equal(isSingleItemCorrect(hex, p.code, p.answer), true);
    assert.equal(isSingleItemCorrect(hex, p.code, 'WRONG'), false);
  }

  const code = makeGame('hitzkodea', 6);
  if (code.board.kind === 'hitzkodea') {
    assert.equal(isSingleItemCorrect(code, 'TARGET', code.board.targetWord), true);
    assert.equal(isSingleItemCorrect(code, code.board.rows[0].code, code.board.rows[0].word), true);
  }

  const rosco = makeGame('osasun_roskoa', 8);
  if (rosco.board.kind === 'osasun_roskoa') {
    const slot = rosco.board.slots[0];
    assert.equal(isSingleItemCorrect(rosco, slot.letter, slot.answer), true);
  }
});

test('getPlayerRank, formatElapsedTime, buildShareSummary, and mastery/best-time tracking', () => {
  assert.equal(getPlayerRank(0).level, 1);
  assert.equal(getPlayerRank(250).level, 2);
  assert.equal(getPlayerRank(650).level, 3);
  assert.equal(getPlayerRank(1300).level, 4);
  assert.equal(getPlayerRank(2500).level, 5);
  assert.equal(getPlayerRank(15000).level, 10);
  assert.equal(getPlayerRank(15000).pctToNext, 100);
  assert.equal(getPlayerRank(15000).nextLevelPoints, null);

  assert.equal(formatElapsedTime(0), '00:00');
  assert.equal(formatElapsedTime(75), '01:15');
  assert.equal(formatElapsedTime(605), '10:05');

  const summary = buildShareSummary({
    gameName: 'Conexiones 4×4',
    scorePct: 100,
    elapsedSec: 68,
    hintsUsed: 0,
    streakDays: 3,
    comboMax: 4,
    lang: 'es',
    isDaily: true,
  });
  assert.ok(summary.includes('Reto del día'));
  assert.ok(summary.includes('01:08'));
  assert.ok(summary.includes('⚡×4'));
  assert.ok(summary.includes('🟩🟩🟩🟩🟩'));

  // Combo + Blitz points + best time improvement
  const p0 = defaultPlayerProgress();
  const r1 = recordCompletedGame(p0, {
    gameId: 'RUN-1',
    gameType: 'hitz_multzoak',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: false,
    elapsedSec: 95,
    maxCombo: 4,
    blitzMode: true,
    todayStr: '2026-12-04',
  });
  assert.equal(r1.isNewBestTime, true);
  assert.equal(r1.pointsAwarded, calculateGamePoints('ertaina', 0, false, 4, true));
  assert.equal(r1.next.solvedByType.hitz_multzoak, 1);
  assert.equal(r1.next.bestTimeByType.hitz_multzoak, 95);
  assert.equal(r1.next.bestCombo, 4);

  // Slower second run does not overwrite best time
  const r2 = recordCompletedGame(r1.next, {
    gameId: 'RUN-2',
    gameType: 'hitz_multzoak',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: false,
    elapsedSec: 120,
    maxCombo: 2,
    blitzMode: false,
    todayStr: '2026-12-04',
  });
  assert.equal(r2.isNewBestTime, false);
  assert.equal(r2.next.bestTimeByType.hitz_multzoak, 95);
  assert.equal(r2.next.solvedByType.hitz_multzoak, 2);

  // Faster third run sets new best time
  const r3 = recordCompletedGame(r2.next, {
    gameId: 'RUN-3',
    gameType: 'hitz_multzoak',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: false,
    elapsedSec: 61,
    maxCombo: 5,
    blitzMode: false,
    todayStr: '2026-12-04',
  });
  assert.equal(r3.isNewBestTime, true);
  assert.equal(r3.next.bestTimeByType.hitz_multzoak, 61);
  assert.equal(r3.next.bestCombo, 5);
});

test('Fase 1: parseClueText strips [ES: ...] annotations cleanly and localizeEditorialWarning translates Basque notices', () => {
  const parsed = parseClueText('Ahoz hartzeko forma solido konprimitua. [ES: pastilla]');
  assert.equal(parsed.main, 'Ahoz hartzeko forma solido konprimitua.');
  assert.equal(parsed.helperEs, 'pastilla');

  const plain = parseClueText('Definizio hutsa euskaraz.');
  assert.equal(plain.main, 'Definizio hutsa euskaraz.');
  assert.equal(plain.helperEs, null);

  const esWarn = localizeEditorialWarning(
    'Termino batzuek proposatutako espezialitate-sailkapena dute (berrikusi).',
    'es'
  );
  assert.ok(esWarn.includes('provisional'));
  assert.equal(
    localizeEditorialWarning('Termino batzuek proposatutako espezialitate-sailkapena dute (berrikusi).', 'eu'),
    'Termino batzuek proposatutako espezialitate-sailkapena dute (berrikusi).'
  );
});

test('Fase 1: Connections 4-life reducer and gameDrafts helpers behave deterministically', () => {
  assert.equal(CONNECTIONS_MAX_MISTAKES, 4);
  assert.deepEqual(applyConnectionsMistake(4), { nextMistakesLeft: 3, outOfLives: false });
  assert.deepEqual(applyConnectionsMistake(1), { nextMistakesLeft: 0, outOfLives: true });
  assert.deepEqual(applyConnectionsMistake(0), { nextMistakesLeft: 0, outOfLives: true });

  assert.equal(isDraftNonEmpty({ answers: {}, solvedConnGroupIds: [], connMistakesLeft: 4 }), false);
  assert.equal(isDraftNonEmpty({ answers: { A1: 'ODOL' } }), true);
  assert.equal(isDraftNonEmpty({ answers: {}, solvedConnGroupIds: ['G1'] }), true);
  assert.equal(isDraftNonEmpty({ answers: {}, connMistakesLeft: 3 }), true);

  const drafts: Record<string, GameDraft> = {
    old: { gameId: 'old', answers: { a: '1' }, elapsedSec: 10, hintsUsed: 0, updatedAt: 100 },
    mid: { gameId: 'mid', answers: { a: '2' }, elapsedSec: 20, hintsUsed: 0, updatedAt: 200 },
    newest: { gameId: 'newest', answers: { a: '3' }, elapsedSec: 30, hintsUsed: 0, updatedAt: 300 },
  };
  const pruned = pruneDraftsMap(drafts, 2);
  assert.deepEqual(Object.keys(pruned).sort(), ['mid', 'newest']);
});

