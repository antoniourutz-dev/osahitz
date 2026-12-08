import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import { computeProgressiveHint } from '../src/utils/gameFeel';
import {
  defaultPlayerProgress,
  findNewlyUnlockedAchievements,
  recordCompletedGame,
} from '../src/storage/playerProgress';
import {
  filterDiscoveredWords,
  mergeDiscoveredWords,
  toggleWordDifficult,
  type DiscoveredWordRecord,
} from '../src/storage/discoveredWords';

test('computeProgressiveHint gives masked nudge, single letter, then full reveal', () => {
  const corpus = buildDemoCorpus();
  const game = generateGame(corpus, {
    gameType: 'gurutzegrama',
    seed: 'FASE4-HINT-01',
    title: 'Crucigrama test',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 7,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'bilingual',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  assert.equal(game.board.kind, 'gurutzegrama');
  const secondEntry = game.board.entries[1];
  assert.ok(secondEntry, 'Expected at least 2 crossword entries');

  // Stage 1: prefers focused entry and returns non-spoiling nudge without value
  const stage1 = computeProgressiveHint(game, {}, new Set(), secondEntry.id);
  assert.ok(stage1);
  assert.equal(stage1.level, 'nudge');
  assert.equal(stage1.key, secondEntry.id);
  assert.equal(stage1.value, undefined);
  assert.ok(stage1.nudge_es.includes('_'), `Expected masked pattern in nudge: ${stage1.nudge_es}`);

  const stage2 = computeProgressiveHint(game, {}, new Set([secondEntry.id]), secondEntry.id);
  assert.ok(stage2);
  assert.equal(stage2.level, 'letter');
  assert.equal(stage2.key, secondEntry.id);
  assert.equal(stage2.position, 0);
  assert.equal(stage2.value, secondEntry.word[0]);
  const stage3=computeProgressiveHint(game, {}, new Set([secondEntry.id,secondEntry.id+'::letter']), secondEntry.id);
  assert.ok(stage3);
  assert.equal(stage3.level,'reveal');
  assert.equal(stage3.value,secondEntry.word);
});

test('computeProgressiveHint supports non-word mechanics (Sudoku 4x4)', () => {
  const corpus = buildDemoCorpus();
  const sudoku = generateGame(corpus, {
    gameType: 'hitzsudokua',
    seed: 'FASE4-SUD-01',
    title: 'Sudoku test',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 4,
    difficulty: 'oinarrizkoa',
    includePhrases: false,
    clueLang: 'bilingual',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  const nudge = computeProgressiveHint(sudoku, {}, new Set());
  assert.ok(nudge);
  assert.equal(nudge.level, 'nudge');
  assert.equal(nudge.value, undefined);

  const reveal = computeProgressiveHint(sudoku, {}, new Set([nudge.key]));
  assert.ok(reveal);
  assert.equal(reveal.level, 'reveal');
  assert.ok(reveal.value && ['1', '2', '3', '4'].includes(reveal.value));
});

test('findNewlyUnlockedAchievements detects only freshly unlocked badges', () => {
  const before = defaultPlayerProgress();
  const { next: afterFirst } = recordCompletedGame(before, {
    gameId: 'TEST-G1',
    gameType: 'hitzsudokua',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: false,
    elapsedSec: 32,
    maxCombo: 4,
    todayStr: '2026-12-04',
  });

  const newlyFirst = findNewlyUnlockedAchievements(before, afterFirst);
  const idsFirst = newlyFirst.map((a) => a.id);
  assert.ok(idsFirst.includes('first_win'), 'Should unlock first_win');
  assert.ok(idsFirst.includes('no_hints'), 'Should unlock no_hints');
  assert.ok(idsFirst.includes('speed_demon'), 'Should unlock speed_demon (<45s)');
  assert.ok(idsFirst.includes('combo_4'), 'Should unlock combo_4');

  // Solving a second ordinary slow game with hints should NOT re-report already unlocked achievements
  const { next: afterSecond } = recordCompletedGame(afterFirst, {
    gameId: 'TEST-G2',
    gameType: 'hitzsudokua',
    difficulty: 'ertaina',
    hintsUsed: 2,
    isDaily: false,
    elapsedSec: 120,
    maxCombo: 2,
    todayStr: '2026-12-04',
  });
  const newlySecond = findNewlyUnlockedAchievements(afterFirst, afterSecond);
  assert.equal(newlySecond.length, 0);
});

test('toggleWordDifficult marks/unmarks words, persists across merges, and filters accurately', () => {
  const base: DiscoveredWordRecord[] = [
    {
      code: 'OS-001',
      lemma_eu: 'sukarra',
      meaning_es: 'fiebre',
      definition_eu: 'Gorputzeko tenperatura altua',
      specialty: 'Urgencias',
      timesSolved: 1,
      lastSeenDate: '2026-12-04',
    },
    {
      code: 'OS-002',
      lemma_eu: 'arnasketa',
      meaning_es: 'respiración',
      definition_eu: 'Airea hartzeko prozesua',
      specialty: 'Neumología',
      timesSolved: 1,
      lastSeenDate: '2026-12-04',
    },
  ];

  const marked = toggleWordDifficult(base, 'OS-001');
  assert.equal(marked.find((w) => w.code === 'OS-001')?.difficult, true);
  assert.equal(Boolean(marked.find((w) => w.code === 'OS-002')?.difficult), false);

  // Filter onlyDifficult
  const onlyDiff = filterDiscoveredWords(marked, '', 'all', true);
  assert.equal(onlyDiff.length, 1);
  assert.equal(onlyDiff[0].code, 'OS-001');

  // Re-solving the word preserves difficult=true during merge
  const merged = mergeDiscoveredWords(marked, [
    { ...base[0], timesSolved: 1, lastSeenDate: '2026-12-05' },
  ]);
  assert.equal(merged.find((w) => w.code === 'OS-001')?.difficult, true);
  assert.equal(merged.find((w) => w.code === 'OS-001')?.timesSolved, 2);

  // Toggling again unmarks it
  const unmarked = toggleWordDifficult(merged, 'OS-001');
  assert.equal(unmarked.find((w) => w.code === 'OS-001')?.difficult, false);
});
