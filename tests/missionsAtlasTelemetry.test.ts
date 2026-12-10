import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { evaluateLearningMissions } from '../src/storage/learningMissions';
import {
  createEmptyTelemetry,
  loadLearningTelemetry,
  recordGameCompletionEvent,
  recordGameStartEvent,
  saveLearningTelemetry,
  summarizeLearningTelemetry,
} from '../src/storage/learningTelemetry';
import { defaultPlayerProgress } from '../src/storage/playerProgress';
import { evaluateSpacedReview } from '../src/storage/spacedRepetition';
import { ProgressView } from '../src/components/ProgressView';
import { AnatomyAtlasView } from '../src/components/AnatomyAtlasView';
import { buildDemoCorpus } from '../src/data/demoCorpus';

test('Learning missions reflect real evidence and personalize when due/tricky words exist', () => {
  const progress = {
    ...defaultPlayerProgress(),
    dailyCompletedDate: '2026-12-10',
    solvedByType: { kontsulta: 1 },
  };
  const discovered = [
    { code: 'W1', lemma_eu: 'bihotza', meaning_es: 'corazón', definition_eu: 'Organo muskularra', specialty: 'cardiologia', lastSeenDate: '2026-12-09', timesSolved: 1, difficult: true },
    { code: 'W2', lemma_eu: 'hezurra', meaning_es: 'hueso', definition_eu: 'Hezurduraren atala', specialty: 'traumatologia', lastSeenDate: '2026-12-09', timesSolved: 2, difficult: false },
  ];
  const reviewSummary = evaluateSpacedReview({}, discovered, '2026-12-10');
  const missions = evaluateLearningMissions({
    progress,
    discoveredWords: discovered,
    reviewSummary,
    hasConsultations: true,
    todayIso: '2026-12-10',
  });

  // Personalized review mission comes first when tricky/due words exist.
  assert.equal(missions[0].id, 'reinforce_tricky');
  assert.equal(missions[0].personalized, true);
  assert.equal(missions.find((m) => m.id === 'daily_word')?.completed, true);
  assert.equal(missions.find((m) => m.id === 'patient_communication')?.completed, true);
});

test('Local learning telemetry tracks timing, completion rate, SRS recalls, and honest D1/D7 return without PII', () => {
  const map = new Map<string, string>();
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
  };

  let store = createEmptyTelemetry(1_000_000, '2026-12-01');
  store = recordGameStartEvent(store, 'hitz_ezkutua', { nowMs: 1_018_000 });
  store = recordGameCompletionEvent(store, 'hitz_ezkutua', { recalledAfterIntervalDelta: 2, nowMs: 1_090_000 });
  store = recordGameStartEvent(store, 'gurutzegrama', { isSpacedReview: true, scopeGroupId: 'cuidados', nowMs: 1_120_000 });
  saveLearningTelemetry(store, storage);

  // Simulate returning 8 days later
  const reloaded = loadLearningTelemetry(storage, 2_000_000, '2026-12-09');
  const summary = summarizeLearningTelemetry(reloaded, '2026-12-09');

  assert.equal(summary.timeToFirstGameSec, 18);
  assert.equal(summary.firstGameCompleted, true);
  assert.equal(summary.totalStarts, 2);
  assert.equal(summary.totalCompletions, 1);
  assert.equal(summary.completionRatePct, 50);
  assert.equal(summary.spacedReviewStarts, 1);
  assert.equal(summary.recalledAfterIntervalCount, 2);
  assert.equal(summary.returnedDay1, true);
  assert.equal(summary.returnedDay7, true);

  // Day-0 visit does not fabricate D1/D7 retention
  const freshSummary = summarizeLearningTelemetry(createEmptyTelemetry(1_000, '2026-12-10'), '2026-12-10');
  assert.equal(freshSummary.returnedDay1, null);
  assert.equal(freshSummary.returnedDay7, null);
  assert.equal(freshSummary.completionRatePct, null);
});

test('ProgressView renders visual mastery overview, learning missions, specialty passport, and telemetry disclosure', () => {
  const noop = () => {};
  const telemetry = recordGameStartEvent(createEmptyTelemetry(1_000, '2026-12-10'), 'gurutzegrama', { nowMs: 9_000 });
  const html = renderToStaticMarkup(
    createElement(ProgressView, {
      lang: 'es',
      progress: { ...defaultPlayerProgress(), totalSolved: 2, totalPoints: 240 },
      discoveredWords: [
        { code: 'C1', lemma_eu: 'bihotz', meaning_es: 'corazón', definition_eu: 'Organo muskularra', specialty: 'cardiologia', lastSeenDate: '2026-12-10', timesSolved: 4, difficult: false },
      ],
      srsStore: { C1: { code: 'C1', box: 4, successCount: 4, lapseCount: 0, nextReviewDate: '2026-12-20', lastReviewedDate: '2026-12-10' } },
      telemetry,
      onLaunchMission: noop,
      onStartDailyChallenge: noop,
      onPracticeDiscoveredWords: noop,
      onStartSpacedReview: noop,
      onToggleWordDifficult: noop,
    })
  );

  assert.match(html, /data-testid="vocabulary-mastery-visual"/);
  assert.match(html, /data-testid="learning-missions-panel"/);
  assert.match(html, /data-testid="specialty-passport-circulacion"/);
  assert.match(html, /data-testid="local-telemetry-panel"/);
  assert.match(html, /1 palabras consolidadas|palabras consolidadas/);
});

test('AnatomyAtlasView renders compact header, zoom lightbox trigger, and preserves Servier CC BY 4.0 credit', () => {
  const corpus = buildDemoCorpus();
  const html = renderToStaticMarkup(createElement(AnatomyAtlasView, { lang: 'es', corpus }));

  assert.match(html, /data-testid="anatomy-atlas"/);
  assert.match(html, /data-testid="atlas-zoom-toggle"/);
  assert.match(html, /Ampliar lámina/);
  assert.match(html, /Servier Medical Art/);
  assert.match(html, /CC BY 4\.0/);
});
