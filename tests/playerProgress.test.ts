import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame, gradeGame } from '../src/engines/registry';
import { computeHintPatch } from '../src/utils/gameFeel';
import {
  calculateGamePoints,
  defaultPlayerProgress,
  getDailyChallengeSpec,
  recordCompletedGame,
} from '../src/storage/playerProgress';
import type { GameType } from '../src/types/osasun';

test('getDailyChallengeSpec is deterministic and uses the daily Wordle', () => {
  const d1 = getDailyChallengeSpec('2026-12-03');
  const d1Again = getDailyChallengeSpec('2026-12-03');
  const d2 = getDailyChallengeSpec('2026-12-04');

  assert.deepEqual(d1, d1Again);
  assert.equal(d1.seed, 'DAILY-2026-12-03');
  assert.equal(d1.gameType,'hitz_ezkutua');
  assert.equal(d2.gameType,'hitz_ezkutua');
  assert.equal(d2.challengeNumber, d1.challengeNumber + 1);
});

test('recordCompletedGame awards points, tracks streaks, and is idempotent per gameId', () => {
  const initial = defaultPlayerProgress();
  const r1 = recordCompletedGame(initial, {
    gameId: 'G-001',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: true,
    todayStr: '2026-12-03',
  });
  assert.equal(r1.alreadyCounted, false);
  assert.equal(r1.pointsAwarded, calculateGamePoints('ertaina', 0, true));
  assert.equal(r1.next.streakDays, 1);
  assert.equal(r1.next.totalSolved, 1);
  assert.equal(r1.next.dailyCompletedDate, '2026-12-03');

  // Re-submitting same gameId does not double-count
  const dup = recordCompletedGame(r1.next, {
    gameId: 'G-001',
    difficulty: 'ertaina',
    hintsUsed: 0,
    isDaily: true,
    todayStr: '2026-12-03',
  });
  assert.equal(dup.alreadyCounted, true);
  assert.equal(dup.pointsAwarded, 0);
  assert.equal(dup.next.totalPoints, r1.next.totalPoints);

  // Next consecutive day increments streak
  const r2 = recordCompletedGame(r1.next, {
    gameId: 'G-002',
    difficulty: 'aurreratua',
    hintsUsed: 2,
    isDaily: false,
    todayStr: '2026-12-04',
  });
  assert.equal(r2.next.streakDays, 2);
  assert.equal(r2.next.totalSolved, 2);
  assert.equal(r2.pointsAwarded, calculateGamePoints('aurreratua', 2, false));
});

test('computeHintPatch iteratively solves all 12 game types to 100%', () => {
  const corpus = buildDemoCorpus();
  const types: GameType[] = [
    'gurutzegrama',
    'hitz_multzoak',
    'hexahitz',
    'osasunmetro',
    'hitzkodea',
    'hitzsudokua',
    'hitzeraikuntza',
    'aditz_zirkuitua',
    'hitzizarrak',
    'hitzlabirintoa',
    'osasun_roskoa',
    'osasun_espedientea',
  ];

  for (const type of types) {
    const game = generateGame(corpus, {
      gameType: type,
      seed: `HINT-TEST-${type}`,
      title: `Hint ${type}`,
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: type === 'hitz_multzoak' ? 16 : type === 'hitzsudokua' ? 4 : 6,
      difficulty: 'ertaina',
      includePhrases: type === 'hitzeraikuntza',
      clueLang: 'eu',
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });

    const answers: Record<string, string> = {};
    let steps = 0;
    while (steps < 40) {
      const patch = computeHintPatch(game, answers);
      if (!patch) break;
      answers[patch.key] = patch.value;
      steps++;
    }
    assert.ok(steps > 0, `Expected at least one hint step for ${type}`);
    const grade = gradeGame(game, answers);
    assert.equal(grade.scorePct, 100, `Expected 100% after hints for ${type}, got ${grade.scorePct}%`);
  }
});
