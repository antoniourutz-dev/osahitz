import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChallengeInviteText,
  encodeChallengeUrl,
  parseChallengeFromSearch,
} from '../src/utils/challengeLink';
import {
  buildMarathonShareSummary,
  computeMarathonMedal,
  createExpressMarathon,
} from '../src/utils/marathonEngine';
import {
  buildLast30DaysActivity,
  defaultPlayerProgress,
  evaluatePlayerAchievements,
  recordCompletedGame,
  recordCompletedMarathon,
} from '../src/storage/playerProgress';
import type { GameType } from '../src/types/osasun';

test('challengeLink encodes and parses valid challenge URLs and rejects malformed ones', () => {
  const url = encodeChallengeUrl('https://osasun-jokoak.app/?old=1#hash', {
    gameType: 'hitz_multzoak',
    seed: 'FRIEND-2026',
    difficulty: 'aurreratua',
    groupId: 'circulacion',
    challengerTimeSec: 74.6,
    challengerHints: 1,
  });

  assert.ok(url.startsWith('https://osasun-jokoak.app/?'));
  assert.ok(!url.includes('old=1'));

  const search = url.slice(url.indexOf('?'));
  const parsed = parseChallengeFromSearch(search);
  assert.deepEqual(parsed, {
    gameType: 'hitz_multzoak',
    seed: 'FRIEND-2026',
    difficulty: 'aurreratua',
    groupId: 'circulacion',
    challengerTimeSec: 75,
    challengerHints: 1,
  });

  // Invalid inputs return null
  assert.equal(parseChallengeFromSearch(''), null);
  assert.equal(parseChallengeFromSearch('?type=gurutzegrama&seed=ABC'), null);
  assert.equal(parseChallengeFromSearch('?challenge=1&type=not_a_game&seed=ABC'), null);
  assert.equal(parseChallengeFromSearch('?challenge=1&type=gurutzegrama&seed='), null);
  assert.equal(
    parseChallengeFromSearch(`?challenge=1&type=gurutzegrama&seed=${'X'.repeat(80)}`),
    null
  );

  // Unknown difficulty falls back to ertaina, groupId='all' omitted
  const fallbackUrl = encodeChallengeUrl('https://osasun-jokoak.app/', {
    gameType: 'gurutzegrama',
    seed: 'SEED-99',
    difficulty: 'ertaina',
    groupId: 'all',
  });
  assert.ok(!fallbackUrl.includes('grp='));
  const parsedFallback = parseChallengeFromSearch('?challenge=1&type=gurutzegrama&seed=SEED-99&diff=weird');
  assert.equal(parsedFallback?.difficulty, 'ertaina');
  assert.equal(parsedFallback?.groupId, undefined);

  // Invite text formatting in ES & EU
  const esInvite = buildChallengeInviteText({
    gameName: 'Conexiones 4×4',
    url,
    lang: 'es',
    challengerTimeSec: 75,
  });
  assert.ok(esInvite.includes('01:15'));
  assert.ok(esInvite.includes(url));

  const euInvite = buildChallengeInviteText({
    gameName: 'Hitz-multzoak',
    url,
    lang: 'eu',
  });
  assert.ok(euInvite.includes('Hitz-multzoak'));
  assert.ok(euInvite.includes(url));
});

test('marathonEngine generates deterministic 3-round runs and grades Gold/Silver/Bronze medals', () => {
  const m1 = createExpressMarathon('MAR-UNIT-01');
  const m2 = createExpressMarathon('MAR-UNIT-01');
  assert.deepEqual(m1, m2);
  assert.equal(m1.rounds.length, 3);
  assert.equal(m1.rounds[0].seed, 'MAR-UNIT-01-R1');
  assert.equal(m1.rounds[1].seed, 'MAR-UNIT-01-R2');
  assert.equal(m1.rounds[2].seed, 'MAR-UNIT-01-R3');
  assert.equal(new Set(m1.rounds.map((r) => r.gameType)).size, 3);

  const gold = computeMarathonMedal([
    { gameType: 'hitz_multzoak', elapsedSec: 60, hintsUsed: 0, pointsAwarded: 120 },
    { gameType: 'osasunmetro', elapsedSec: 70, hintsUsed: 1, pointsAwarded: 105 },
    { gameType: 'gurutzegrama', elapsedSec: 90, hintsUsed: 0, pointsAwarded: 120 },
  ]);
  assert.equal(gold.medal, 'gold');
  assert.equal(gold.bonusPoints, 150);
  assert.equal(gold.totalElapsedSec, 220);
  assert.equal(gold.totalHintsUsed, 1);

  const silver = computeMarathonMedal([
    { gameType: 'hitz_multzoak', elapsedSec: 100, hintsUsed: 1, pointsAwarded: 105 },
    { gameType: 'osasunmetro', elapsedSec: 120, hintsUsed: 1, pointsAwarded: 105 },
    { gameType: 'gurutzegrama', elapsedSec: 150, hintsUsed: 1, pointsAwarded: 105 },
  ]);
  assert.equal(silver.medal, 'silver');
  assert.equal(silver.bonusPoints, 100);

  const bronze = computeMarathonMedal([
    { gameType: 'hitz_multzoak', elapsedSec: 200, hintsUsed: 2, pointsAwarded: 90 },
    { gameType: 'osasunmetro', elapsedSec: 200, hintsUsed: 2, pointsAwarded: 90 },
    { gameType: 'gurutzegrama', elapsedSec: 100, hintsUsed: 1, pointsAwarded: 105 },
  ]);
  assert.equal(bronze.medal, 'bronze');
  assert.equal(bronze.bonusPoints, 60);

  const shareEs = buildMarathonShareSummary(gold, 'es');
  assert.ok(shareEs.includes('🥇') && shareEs.includes('Medalla de Oro') && shareEs.includes('+150 pts'));
  const shareEu = buildMarathonShareSummary(silver, 'eu');
  assert.ok(shareEu.includes('🥈') && shareEu.includes('Zilarrezko domina'));
});

test('player passport activity heatmap and all 8 achievements unlock accurately', () => {
  const slots = buildLast30DaysActivity(['2026-12-01', '2026-12-04'], '2026-12-04');
  assert.equal(slots.length, 30);
  assert.equal(slots[29].dateStr, '2026-12-04');
  assert.equal(slots[29].isToday, true);
  assert.equal(slots[29].active, true);
  assert.equal(slots[26].dateStr, '2026-12-01');
  assert.equal(slots[26].active, true);
  assert.equal(slots[25].active, false);
  assert.equal(slots.filter((s) => s.isToday).length, 1);

  let prog = defaultPlayerProgress();
  assert.equal(evaluatePlayerAchievements(prog).filter((a) => a.unlocked).length, 0);

  const allTypes: GameType[] = [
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

  // Record 3 consecutive days + fast win + no-hint win + combo 4 + all 12 games
  const days = ['2026-12-02', '2026-12-03', '2026-12-04'];
  allTypes.forEach((gt, idx) => {
    const res = recordCompletedGame(prog, {
      gameId: `F2-${idx}`,
      gameType: gt,
      difficulty: 'ertaina',
      hintsUsed: idx === 0 ? 0 : 1,
      isDaily: false,
      elapsedSec: idx === 0 ? 32 : 80,
      maxCombo: idx === 0 ? 5 : 2,
      todayStr: days[Math.min(days.length - 1, idx)],
    });
    prog = res.next;
  });

  prog = recordCompletedMarathon(prog, 150);
  assert.equal(prog.marathonsCompleted, 1);
  assert.ok(prog.playedDates.includes('2026-12-04'));
  assert.equal(prog.streakDays, 3);

  const achievements = evaluatePlayerAchievements(prog);
  assert.equal(achievements.length, 8);
  assert.equal(
    achievements.filter((a) => a.unlocked).length,
    8,
    `Expected all 8 achievements unlocked, locked: ${achievements
      .filter((a) => !a.unlocked)
      .map((a) => a.id)
      .join(', ')}`
  );
});
