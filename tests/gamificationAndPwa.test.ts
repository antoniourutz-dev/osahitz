import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { defaultPlayerProgress, getPlayerRank } from '../src/storage/playerProgress';
import { classifySrsStage, evaluateSpacedReview } from '../src/storage/spacedRepetition';
import { evaluateSpecialtyCollections, evaluateWeeklyGoal, loadWeeklyGoal, saveWeeklyGoal } from '../src/storage/weeklyGoals';
import { buildStudyReminderIcs } from '../src/utils/reminders';
import { buildProgressBackup, parseProgressBackup } from '../src/storage/progressBackup';
import { ProgressView } from '../src/components/ProgressView';

test('Rank progression preserves Levels 1-5 and extends smoothly through Level 10', () => {
  assert.equal(getPlayerRank(0).level, 1);
  assert.equal(getPlayerRank(250).level, 2);
  assert.equal(getPlayerRank(650).level, 3);
  assert.equal(getPlayerRank(1300).level, 4);
  assert.equal(getPlayerRank(2400).level, 5);
  assert.equal(getPlayerRank(4000).level, 6);
  assert.equal(getPlayerRank(6000).level, 7);
  assert.equal(getPlayerRank(8500).level, 8);
  assert.equal(getPlayerRank(11500).level, 9);
  const maxRank = getPlayerRank(15000);
  assert.equal(maxRank.level, 10);
  assert.equal(maxRank.nextLevelPoints, null);
  assert.equal(maxRank.pctToNext, 100);
});

test('Weekly goals and specialty collections evaluate accurately without punishing rest days', () => {
  // 2026-12-10 is Thursday -> Monday is 2026-12-07.
  const summary = evaluateWeeklyGoal(['2026-12-07', '2026-12-09', '2026-12-10'], 3, '2026-12-10');
  assert.equal(summary.days.length, 7);
  assert.equal(summary.activeDays, 3);
  assert.equal(summary.completed, true);
  assert.equal(summary.days[0].dateStr, '2026-12-07');
  assert.equal(summary.days[3].isToday, true);

  const mem = new Map<string, string>();
  saveWeeklyGoal({ targetDays: 5 }, { setItem: (k, v) => mem.set(k, v) });
  assert.equal(loadWeeklyGoal({ getItem: (k) => mem.get(k) ?? null }).targetDays, 5);
  assert.equal(loadWeeklyGoal({ getItem: () => '{"targetDays":99}' }).targetDays, 3);

  const collections = evaluateSpecialtyCollections([
    { code: 'A', lemma_eu: 'bihotz', meaning_es: 'corazón', definition_eu: '...', specialty: 'cardiologia', lastSeenDate: '2026-12-10', timesSolved: 2, difficult: false },
    { code: 'B', lemma_eu: 'zauri', meaning_es: 'herida', definition_eu: '...', specialty: 'enfermeria', lastSeenDate: '2026-12-10', timesSolved: 1, difficult: false },
  ]);
  assert.equal(collections.length, 8);
  assert.ok(collections.some((c) => c.groupId === 'circulacion' && c.count === 1));
  assert.ok(collections.some((c) => c.groupId === 'cuidados' && c.count === 1));
});

test('SRS classifies 4 mastery stages cleanly and ICS reminder generates valid RFC 5545 calendar', () => {
  assert.equal(classifySrsStage(0, false), 'seen');
  assert.equal(classifySrsStage(3, true), 'seen');
  assert.equal(classifySrsStage(1, false), 'recognized');
  assert.equal(classifySrsStage(2, false), 'recalled');
  assert.equal(classifySrsStage(4, false), 'consolidated');

  const review = evaluateSpacedReview(
    {
      A: { code: 'A', box: 0, successCount: 0, lapseCount: 1, lastReviewedDate: '2026-12-09', nextReviewDate: '2026-12-09' },
      B: { code: 'B', box: 1, successCount: 1, lapseCount: 0, lastReviewedDate: '2026-12-09', nextReviewDate: '2026-12-10' },
      C: { code: 'C', verifiedSpacing: true, box: 2, successCount: 2, lapseCount: 0, lastReviewedDate: '2026-12-09', nextReviewDate: '2026-12-12' },
      D: { code: 'D', verifiedSpacing: true, box: 4, successCount: 4, lapseCount: 0, lastReviewedDate: '2026-12-09', nextReviewDate: '2026-12-23' },
    },
    [
      { code: 'A', lemma_eu: 'a', meaning_es: 'a', definition_eu: 'a', specialty: 'cardiologia', lastSeenDate: '2026-12-09', timesSolved: 1, difficult: true },
      { code: 'B', lemma_eu: 'b', meaning_es: 'b', definition_eu: 'b', specialty: 'cardiologia', lastSeenDate: '2026-12-09', timesSolved: 1, difficult: false },
      { code: 'C', lemma_eu: 'c', meaning_es: 'c', definition_eu: 'c', specialty: 'cardiologia', lastSeenDate: '2026-12-09', timesSolved: 2, difficult: false },
      { code: 'D', lemma_eu: 'd', meaning_es: 'd', definition_eu: 'd', specialty: 'cardiologia', lastSeenDate: '2026-12-09', timesSolved: 4, difficult: false },
    ],
    '2026-12-10'
  );
  assert.deepEqual(review.stageCounts, { seen: 1, recognized: 1, recalled: 1, consolidated: 1 });

  const ics = buildStudyReminderIcs({
    lang: 'es',
    targetDays: 3,
    hour: 19,
    minute: 30,
    startDate: new Date('2026-12-10T12:00:00Z'),
  });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
});

test('Progress backup round-trips cleanly, rejects invalid data, and PWA assets + ProgressView panels render', () => {
  const backup = buildProgressBackup({
    progress: { ...defaultPlayerProgress(), totalPoints: 850, totalSolved: 7 },
    discoveredWords: [
      { code: 'W1', lemma_eu: 'bihotz', meaning_es: 'corazón', definition_eu: 'Organoa', specialty: 'cardiologia', lastSeenDate: '2026-12-10', timesSolved: 2, difficult: false },
    ],
    srsStore: {},
    lexikoBookmarks: ['W1', 'W1'],
    weeklyGoal: { targetDays: 5 },
    themePreference: 'dark',
  });
  const parsed = parseProgressBackup(JSON.stringify(backup));
  assert.equal(parsed.progress.totalPoints, 850);
  assert.deepEqual(parsed.lexikoBookmarks, ['W1']);
  assert.equal(parsed.weeklyGoal.targetDays, 5);
  assert.equal(parsed.themePreference, 'dark');

  assert.throws(() => parseProgressBackup('not-json'));
  assert.throws(() => parseProgressBackup(JSON.stringify({ app: 'other', schemaVersion: 1 })));

  // PWA manifest & service worker static files
  const manifestPath = path.resolve(process.cwd(), 'public', 'manifest.webmanifest');
  const swPath = path.resolve(process.cwd(), 'public', 'sw.js');
  assert.equal(fs.existsSync(manifestPath), true);
  assert.equal(fs.existsSync(swPath), true);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.short_name, 'Osahitz');
  assert.equal(manifest.display, 'standalone');
  const swText = fs.readFileSync(swPath, 'utf8');
  assert.match(swText, /url\.origin !== self\.location\.origin/);

  // ProgressView renders new panels cleanly
  const noop = () => {};
  const html = renderToStaticMarkup(
    createElement(ProgressView, {
      lang: 'es',
      progress: { ...defaultPlayerProgress(), totalPoints: 4200, totalSolved: 20, playedDates: ['2026-12-10'] },
      discoveredWords: backup.discoveredWords,
      weeklyGoal: { targetDays: 3 },
      onChangeWeeklyGoal: noop,
      onExportBackup: noop,
      onImportBackup: () => ({ ok: true, message: 'OK' }),
      onStartDailyChallenge: noop,
      onPracticeDiscoveredWords: noop,
      onStartSpacedReview: noop,
      onToggleWordDifficult: noop,
    })
  );
  assert.match(html, /Nivel 6\/10/);
  assert.match(html, /data-testid="weekly-goal-panel"/);
  assert.match(html, /data-testid="download-ics-reminder"/);
  assert.match(html, /data-testid="srs-stage-breakdown"/);
  assert.match(html, /data-testid="specialty-collections-panel"/);
  assert.match(html, /data-testid="progress-backup-panel"/);
});
