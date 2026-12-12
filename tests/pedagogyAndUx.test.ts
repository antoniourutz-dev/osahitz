import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { searchLexiko } from '../src/data/lexikoCore';
import { GAME_CATALOG, LEARNING_SKILLS } from '../src/i18n/translations';
import { defaultPlayerProgress } from '../src/storage/playerProgress';
import {
  addDaysIso,
  evaluateSpacedReview,
  recordDifficultInSrs,
  recordGameReviewInSrs,
} from '../src/storage/spacedRepetition';
import { buildSectionUrl, parseAppRouteFromSearch } from '../src/utils/urlState';
import { GameCatalogView } from '../src/components/GameCatalogView';
import { HomeView } from '../src/components/HomeView';
import { ProgressView } from '../src/components/ProgressView';
import { StudentDictionaryView } from '../src/components/StudentDictionaryView';
import { VisualLibraryView } from '../src/components/VisualLibraryView';

test('URL deep-link parser and builder handle public sections, studio resets, and preserve challenge links', () => {
  assert.deepEqual(parseAppRouteFromSearch('?section=dictionary&q=eztul'), {
    section: 'dictionary',
    gameType: undefined,
    visualMode: undefined,
    query: 'eztul',
  });
  assert.deepEqual(parseAppRouteFromSearch('?section=visual&mode=atlas'), {
    section: 'visual',
    gameType: undefined,
    visualMode: 'atlas',
    query: undefined,
  });
  assert.deepEqual(parseAppRouteFromSearch('?section=play&game=gurutzegrama'), {
    section: 'play',
    gameType: 'gurutzegrama',
    visualMode: undefined,
    query: undefined,
  });

  // Challenge links must bypass section routing so challenge restoration owns the flow.
  assert.equal(parseAppRouteFromSearch('?challenge=1&section=play&game=gurutzegrama'), null);

  // Unknown sections or unavailable games are sanitized.
  assert.equal(parseAppRouteFromSearch('?section=magazine'), null);
  assert.equal(parseAppRouteFromSearch('?section=unknown'), null);
  assert.deepEqual(parseAppRouteFromSearch('?section=play&game=invalid_game'), {
    section: 'play',
    gameType: undefined,
    visualMode: undefined,
    query: undefined,
  });

  // Home and studio sections normalize to clean root URLs so studio reload contracts hold.
  assert.equal(buildSectionUrl('https://osahitz.vercel.app/', { section: 'home' }), 'https://osahitz.vercel.app/');
  assert.equal(buildSectionUrl('https://osahitz.vercel.app/', { section: 'magazine' }), 'https://osahitz.vercel.app/');
  assert.equal(
    buildSectionUrl('https://osahitz.vercel.app/', { section: 'visual', visualMode: 'atlas' }),
    'https://osahitz.vercel.app/?section=visual&mode=atlas'
  );
  assert.equal(
    buildSectionUrl('https://osahitz.vercel.app/', { section: 'dictionary', query: 'bihotz' }),
    'https://osahitz.vercel.app/?section=dictionary&q=bihotz'
  );
});

test('Leitner spaced-repetition promotes clean solves, flags lapses on hints/difficult, and prioritizes due review', () => {
  const day0 = '2026-12-01';
  let store = recordGameReviewInSrs({}, ['W1', 'W2'], { hintsUsed: 0, todayStr: day0 });
  assert.equal(store.W1.box, 1);
  assert.equal(store.W1.nextReviewDate, addDaysIso(day0, 1));
  assert.equal(store.W1.lapseCount, 0);

  // Second clean solve moves W1 up to box 2 (3 days), while hintsUsed keeps W2 at box 1 and logs a lapse.
  store = recordGameReviewInSrs(store, ['W1'], { hintsUsed: 0, todayStr: addDaysIso(day0, 1) });
  store = recordGameReviewInSrs(store, ['W2'], { hintsUsed: 2, todayStr: addDaysIso(day0, 1) });
  assert.equal(store.W1.box, 2);
  assert.equal(store.W1.nextReviewDate, addDaysIso(day0, 4));
  assert.equal(store.W2.box, 1);
  assert.equal(store.W2.lapseCount, 1);

  // Marking W3 as difficult puts it at box 0 (due immediately).
  store = recordDifficultInSrs(store, 'W3', true, addDaysIso(day0, 1));
  assert.equal(store.W3.box, 0);
  assert.equal(store.W3.nextReviewDate, addDaysIso(day0, 1));

  // Promote W4 to mastered (box 4).
  for (const i of [0,1,4,11]) {
    store = recordGameReviewInSrs(store, ['W4'], { hintsUsed: 0, todayStr: addDaysIso(day0, i) });
  }
  assert.equal(store.W4.box, 4);

  const discovered = [
    { code: 'W1', lemma_eu: 'bihotz', meaning_es: 'corazón', definition_eu: 'Odola ponpatzen duen organoa.', specialty: 'Kardiologia', lastSeenDate: day0, timesSolved: 2, difficult: false },
    { code: 'W2', lemma_eu: 'odol', meaning_es: 'sangre', definition_eu: 'Ehun likidoa.', specialty: 'Hematologia', lastSeenDate: day0, timesSolved: 2, difficult: false },
    { code: 'W3', lemma_eu: 'eztul', meaning_es: 'tos', definition_eu: 'Arnasbideetako erreflexua.', specialty: 'Neumologia', lastSeenDate: day0, timesSolved: 1, difficult: true },
    { code: 'W4', lemma_eu: 'gibel', meaning_es: 'hígado', definition_eu: 'Metabolismo-organoa.', specialty: 'Digestioa', lastSeenDate: day0, timesSolved: 4, difficult: false },
  ];

  const summary = evaluateSpacedReview(store, discovered, addDaysIso(day0, 2));
  assert.equal(summary.masteredCount, 1);
  assert.equal(summary.learningCount, 3);
  // W3 (difficult) must rank ahead of W2 (due + lapse); W1 & W4 are not yet due on day+2.
  assert.deepEqual(
    summary.dueWords.map((w) => w.code),
    ['W3', 'W2']
  );
  assert.equal(summary.recurrentWords.length, 2);
});

test('Dictionary search supports A-Z / Z-A sorting and restricted code subsets', () => {
  const corpus = buildDemoCorpus();
  const az = searchLexiko(corpus, { sortOrder: 'az', pageSize: 10 });
  const za = searchLexiko(corpus, { sortOrder: 'za', pageSize: 10 });
  assert.ok(az.items.length >= 10);
  assert.ok(az.items[0].entry.lemma_eu.localeCompare(az.items[1].entry.lemma_eu, 'eu') <= 0);
  assert.ok(za.items[0].entry.lemma_eu.localeCompare(za.items[1].entry.lemma_eu, 'eu') >= 0);
  assert.notEqual(az.items[0].entry.code, za.items[0].entry.code);

  const subset = new Set(corpus.entries.slice(0, 3).map((e) => e.code));
  const restricted = searchLexiko(corpus, { restrictCodes: subset, pageSize: 20 });
  assert.equal(restricted.total, 3);
  assert.ok(restricted.items.every((item) => subset.has(item.entry.code)));
});

test('Every public game exposes pedagogical metadata and Phase 2/3 UI surfaces render cleanly', () => {
  for (const game of GAME_CATALOG) {
    assert.ok(game.skill in LEARNING_SKILLS, `Missing valid skill on ${game.id}`);
    assert.ok(game.didacticGoal_eu.trim().length > 10, `Missing didacticGoal_eu on ${game.id}`);
    assert.ok(game.didacticGoal_es.trim().length > 10, `Missing didacticGoal_es on ${game.id}`);
    assert.ok(game.estimatedMin > 0, `Invalid estimatedMin on ${game.id}`);
  }

  const corpus = buildDemoCorpus();
  const noop = () => {};

  const catalogHtml = renderToStaticMarkup(
    createElement(GameCatalogView, {
      lang: 'es',
      corpus,
      onBack: noop,
      onStartPlay: noop,
      onSurprise: noop,
      onMarathon: noop,
    })
  );
  assert.match(catalogHtml, /data-testid="catalog-skill-filter"/);
  assert.match(catalogHtml, /Reconocimiento/);
  assert.match(catalogHtml, /Comprensión/);
  assert.match(catalogHtml, /Recuperación/);
  assert.match(catalogHtml, /Aplicación/);

  const homeHtml = renderToStaticMarkup(
    createElement(HomeView, {
      lang: 'es',
      corpus,
      progress: defaultPlayerProgress(),
      discoveredCount: 6,
      dueReviewCount: 5,
      onNavigate: noop,
      onStartPlay: noop,
      onStartDailyChallenge: noop,
      onResume: noop,
      onStartSpacedReview: noop,
    })
  );
  assert.match(homeHtml, /data-testid="home-spaced-review"/);
  assert.match(homeHtml, /Repaso recomendado hoy/);

  const progressHtml = renderToStaticMarkup(
    createElement(ProgressView, {
      lang: 'es',
      progress: defaultPlayerProgress(),
      discoveredWords: [
        { code: 'A', lemma_eu: 'bihotz', meaning_es: 'corazón', definition_eu: 'Odola ponpatzen duen organoa.', specialty: 'Kardiologia', lastSeenDate: '2026-12-01', timesSolved: 1, difficult: true },
        { code: 'B', lemma_eu: 'odol', meaning_es: 'sangre', definition_eu: 'Ehun likidoa.', specialty: 'Hematologia', lastSeenDate: '2026-12-01', timesSolved: 1, difficult: false },
        { code: 'C', lemma_eu: 'eztul', meaning_es: 'tos', definition_eu: 'Arnasbideetako erreflexua.', specialty: 'Neumologia', lastSeenDate: '2026-12-01', timesSolved: 1, difficult: false },
        { code: 'D', lemma_eu: 'gibel', meaning_es: 'hígado', definition_eu: 'Metabolismo-organoa.', specialty: 'Digestioa', lastSeenDate: '2026-12-01', timesSolved: 1, difficult: false },
      ],
      onStartDailyChallenge: noop,
      onPracticeDiscoveredWords: noop,
      onStartSpacedReview: noop,
      onToggleWordDifficult: noop,
    })
  );
  assert.match(progressHtml, /data-testid="spaced-review-panel"/);
  assert.match(progressHtml, /data-testid="start-spaced-review"/);

  const dictHtml = renderToStaticMarkup(
    createElement(StudentDictionaryView, {
      lang: 'es',
      corpus,
      savedCodes: [],
      onToggleSaved: noop,
      onPracticeSpecialty: noop,
      onOpenVisualTerm: noop,
    })
  );
  assert.match(dictHtml, /data-testid="dictionary-sort"/);
  assert.match(dictHtml, /data-testid="dictionary-only-visual"/);
  assert.match(dictHtml, /data-testid="dictionary-only-enriched"/);

  const visualHtml = renderToStaticMarkup(
    createElement(VisualLibraryView, {
      lang: 'es',
      corpus,
      initialMode: 'dictionary',
      initialQuery: '"bihotz"',
      onOpenDictionaryTerm: noop,
      onBack: noop,
    })
  );
  assert.match(visualHtml, /data-testid="visual-open-dictionary"/);
});
