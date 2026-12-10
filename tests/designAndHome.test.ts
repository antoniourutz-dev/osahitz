import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { defaultPlayerProgress } from '../src/storage/playerProgress';
import {
  isThemePreference,
  loadThemePreference,
  nextThemePreference,
  resolveTheme,
  saveThemePreference,
  THEME_STORAGE_KEY,
} from '../src/storage/themePreference';
import { dailyWordleMarks } from '../src/utils/learningNavigation';
import { HomeView } from '../src/components/HomeView';
import { ProgressBar, ThemeToggle } from '../src/components/ui/OsahitzUI';

test('Theme preference supports light, dark, and auto with safe storage fallback', () => {
  assert.equal(isThemePreference('light'), true);
  assert.equal(isThemePreference('dark'), true);
  assert.equal(isThemePreference('auto'), true);
  assert.equal(isThemePreference('sepia'), false);

  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('auto', true), 'dark');
  assert.equal(resolveTheme('auto', false), 'light');

  assert.equal(nextThemePreference('auto'), 'dark');
  assert.equal(nextThemePreference('dark'), 'light');
  assert.equal(nextThemePreference('light'), 'auto');

  const store = new Map<string, string>();
  saveThemePreference('dark', { setItem: (k, v) => store.set(k, v) });
  assert.equal(store.get(THEME_STORAGE_KEY), 'dark');
  assert.equal(loadThemePreference({ getItem: (k) => store.get(k) ?? null }), 'dark');
  assert.equal(loadThemePreference({ getItem: () => 'corrupt' }), 'auto');
});

test('dailyWordleMarks reads persisted real feedback rows and ignores malformed entries', () => {
  const date = '2026-12-10';
  const validMarks = [
    ['absent', 'present', 'absent', 'exact', 'absent'],
    ['exact', 'exact', 'exact', 'exact', 'exact'],
  ];
  const mockStorage = {
    getItem: (k: string) =>
      k === `osahitz_wordle_v1:${date}`
        ? JSON.stringify({ guesses: ['ODOLA', 'BIRUS'], result: 'won', marks: validMarks })
        : null,
  };
  assert.deepEqual(dailyWordleMarks(date, mockStorage), validMarks);
  assert.deepEqual(dailyWordleMarks('2026-12-09', mockStorage), []);
  assert.deepEqual(
    dailyWordleMarks(date, { getItem: () => JSON.stringify({ marks: [['bad-color']] }) }),
    []
  );
});

test('HomeView shows honest blank mini-grid before play, onboarding for new learners, weekly habit bar, and >=1 due review', () => {
  const corpus = buildDemoCorpus();
  const noop = () => {};

  const htmlNew = renderToStaticMarkup(
    createElement(HomeView, {
      lang: 'es',
      corpus,
      progress: defaultPlayerProgress(),
      discoveredCount: 2,
      dueReviewCount: 2,
      weeklyActiveDays: 1,
      weeklyGoalDays: 3,
      onNavigate: noop,
      onStartPlay: noop,
      onStartDailyChallenge: noop,
      onResume: noop,
      onStartSpacedReview: noop,
    })
  );

  // Real mini-grid reports no marks yet (no fake hardcoded solved colors).
  assert.match(htmlNew, /data-testid="daily-wordle-minigrid" data-has-real-marks="false"/);
  assert.doesNotMatch(htmlNew, /bg-\[#15805E\]/);
  // Optional onboarding shown for first-time learners (totalSolved === 0).
  assert.match(htmlNew, /data-testid="home-onboarding"/);
  assert.match(htmlNew, /data-testid="dismiss-onboarding"/);
  // Weekly habit progress strip shown cleanly.
  assert.match(htmlNew, /data-testid="home-weekly-habit"/);
  assert.match(htmlNew, /1\/3 días/);
  // Due review accessible even with <4 words (2 words here!).
  assert.match(htmlNew, /data-testid="home-spaced-review"/);
  assert.match(htmlNew, /2 palabras listas para reforzar/);

  // Experienced learners (totalSolved > 0) do not see repetitive onboarding.
  const htmlExperienced = renderToStaticMarkup(
    createElement(HomeView, {
      lang: 'eu',
      corpus,
      progress: { ...defaultPlayerProgress(), totalSolved: 4 },
      discoveredCount: 10,
      dueReviewCount: 0,
      tomorrowReviewCount: 3,
      weeklyActiveDays: 2,
      weeklyGoalDays: 3,
      onNavigate: noop,
      onStartPlay: noop,
      onStartDailyChallenge: noop,
      onResume: noop,
      onStartSpacedReview: noop,
    })
  );
  assert.doesNotMatch(htmlExperienced, /data-testid="home-onboarding"/);
  assert.match(htmlExperienced, /Bihar 3 hitz izango dituzu errepasatzeko prest/);

  // ThemeToggle and ProgressBar render accessible markup.
  const toggleHtml = renderToStaticMarkup(
    createElement(ThemeToggle, { preference: 'dark', lang: 'es', onChange: noop })
  );
  assert.match(toggleHtml, /data-testid="theme-option-dark" aria-pressed="true"/);
  const barHtml = renderToStaticMarkup(
    createElement(ProgressBar, { value: 2, max: 3, label: 'Progreso semanal' })
  );
  assert.match(barHtml, /role="progressbar"/);
  assert.match(barHtml, /aria-valuenow="2"/);
});

test('P1 HomeView differentiates new vs returning users and GameCatalogView shows open visual game cards', async () => {
  const { GameCatalogView } = await import('../src/components/GameCatalogView');
  const { GAME_CATALOG } = await import('../src/i18n/translations');
  const corpus = buildDemoCorpus();
  const noop = () => {};

  const htmlNew = renderToStaticMarkup(
    createElement(HomeView, {
      lang: 'es',
      corpus,
      progress: defaultPlayerProgress(),
      discoveredCount: 0,
      onNavigate: noop,
      onStartPlay: noop,
      onStartDailyChallenge: noop,
      onResume: noop,
    })
  );
  assert.match(htmlNew, /data-user-segment="new"/);
  assert.match(htmlNew, /data-testid="home-quick-starter"/);
  assert.doesNotMatch(htmlNew, /data-testid="home-returning-ribbon"/);

  const htmlReturning = renderToStaticMarkup(
    createElement(HomeView, {
      lang: 'es',
      corpus,
      progress: { ...defaultPlayerProgress(), totalSolved: 5, totalPoints: 420 },
      discoveredCount: 18,
      consolidatedCount: 6,
      onNavigate: noop,
      onStartPlay: noop,
      onStartDailyChallenge: noop,
      onResume: noop,
    })
  );
  assert.match(htmlReturning, /data-user-segment="returning"/);
  assert.match(htmlReturning, /data-testid="home-returning-ribbon"/);
  assert.match(htmlReturning, /6 consolidadas/);

  const catalogHtml = renderToStaticMarkup(
    createElement(GameCatalogView, {
      lang: 'es',
      corpus,
      progress: {
        ...defaultPlayerProgress(),
        solvedByType: { gurutzegrama: 3 },
      },
      onBack: noop,
      onStartPlay: noop,
      onSurprise: noop,
      onMarathon: noop,
      onOpenVisual: noop,
    })
  );
  assert.match(catalogHtml, /data-testid="catalog-quick-modes"/);
  assert.match(catalogHtml, /data-testid="catalog-quick-daily"/);
  assert.match(catalogHtml, /data-testid="catalog-quick-marathon"/);
  // Zero games hidden behind collapsed accordions.
  assert.doesNotMatch(catalogHtml, /hidden=""/);
  assert.match(catalogHtml, /3 partidas/);
  for (const game of GAME_CATALOG) {
    assert.match(catalogHtml, new RegExp(`data-testid="catalog-${game.id}"`));
  }
});

