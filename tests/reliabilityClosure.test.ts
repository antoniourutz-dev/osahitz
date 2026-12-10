import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { activityFixture } from './activityFixture';
import { allGroupIds } from '../src/data/oposikAdapter';
import { getGameMeta } from '../src/i18n/translations';
import { generateGame } from '../src/engines/registry';
import { WORDLE_REVIEWED_INFLECTIONS, wordleDictionary } from '../src/engines/newGames';
import { StudentDictionaryView } from '../src/components/StudentDictionaryView';
import { PlayOnlineView } from '../src/components/PlayOnlineView';
import { DailyWordleBoard } from '../src/components/DailyWordleBoard';
import { buildShareSummary, defaultPlayerProgress } from '../src/storage/playerProgress';
import { DEFAULT_PRINT_SETTINGS } from '../src/storage/editorialLibrary';
import { buildChallengeInviteText } from '../src/utils/challengeLink';
import { buildMarathonShareSummary } from '../src/utils/marathonEngine';

test('Wordle reviewed anatomical inflections are accepted as guesses, obey holds, and stay out of daily solutions', () => {
  const corpus = activityFixture();
  const dict5 = wordleDictionary(corpus, 5);
  for (const { form } of WORDLE_REVIEWED_INFLECTIONS) {
    assert.ok(dict5.includes(form), `Expected reviewed inflection ${form} to be accepted`);
  }
  assert.ok(!dict5.includes('OSASU'), 'Non-word OSASU must remain rejected');

  const blockedBase = {
    ...corpus,
    entries: [
      ...corpus.entries,
      { ...corpus.entries[0], code: 'TEST-BLOCK-ODOL', lemma_eu: 'odol', editorial_state: 'blocked' },
    ],
  };
  assert.ok(!wordleDictionary(blockedBase, 5).includes('ODOLA'));

  assert.throws(() =>
    generateGame(
      { ...corpus, dailyWordle: { ...corpus.dailyWordle!, word_eu: 'ODOLA' } },
      {
        gameType: 'hitz_ezkutua',
        seed: 'DAILY-CHECK',
        title: 'Test',
        selectedGroupIds: allGroupIds(),
        selectedSpecialtyCodes: [],
        wordCount: 5,
        difficulty: 'ertaina',
        includePhrases: false,
        clueLang: 'eu',
        excludedCodes: [],
        includedCodes: [],
      }
    )
  );
});

test('Caso misterioso excerpts never expose raw ES: prefixes in EU-clue or ES-clue modes', () => {
  const corpus = activityFixture();
  for (const clueLang of ['eu', 'es'] as const) {
    const game = generateGame(corpus, {
      gameType: 'osasun_espedientea',
      seed: 'CASO-EXCERPT-' + clueLang,
      title: 'Caso',
      selectedGroupIds: allGroupIds(),
      selectedSpecialtyCodes: [],
      wordCount: 3,
      difficulty: 'ertaina',
      includePhrases: true,
      clueLang,
      excludedCodes: [],
      includedCodes: [],
      allowProvisionalSpecialties: true,
    });
    assert.equal(game.board.kind, 'osasun_espedientea');
    if (game.board.kind !== 'osasun_espedientea') return;
    for (const task of game.board.tasks) {
      assert.doesNotMatch(task.contextExcerpt_es, /^ES:\s*/);
      assert.doesNotMatch(task.contextExcerpt_eu, /^ES:\s*/);
    }
  }
});

test('ES interface localizes Hitz Korapiloak drawer, Dictionary visual CTA, Palabra oculta, and Osahitz share branding', () => {
  assert.equal(getGameMeta('hitz_ezkutua').name_es, 'Palabra oculta');

  const corpus = activityFixture();
  const dictHtml = renderToStaticMarkup(
    createElement(StudentDictionaryView, {
      lang: 'es',
      corpus,
      savedCodes: [],
      onToggleSaved() {},
      onPracticeSpecialty() {},
      onOpenVisual() {},
      onPracticeEntry() {},
    })
  );
  assert.match(dictHtml, /Diccionario visual/);
  assert.doesNotMatch(dictHtml, />Iruditegia</);

  const korapilo = generateGame(corpus, {
    gameType: 'hitz_korapiloak',
    seed: 'KOR-ES-CHECK',
    title: 'Hitz Korapiloak',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 4,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  const playHtml = renderToStaticMarkup(
    createElement(PlayOnlineView, {
      lang: 'es',
      corpus,
      printSettings: DEFAULT_PRINT_SETTINGS,
      savedGames: [],
      activePlayGame: korapilo,
      progress: defaultPlayerProgress(),
      discoveredWords: [],
      focusMode: false,
      selectedThemeGroupId: 'all',
      incomingChallenge: null,
      marathonRun: null,
      onOpenCatalog() {},
      onThemeGroupChange() {},
      onDismissChallenge() {},
      onStartMarathon() {},
      onAdvanceMarathon() {},
      onExitMarathon() {},
      onToggleFocusMode() {},
      onSelectPlayGame() {},
      onGameSolved: () => ({ pointsAwarded: 0, isNewBestTime: false }),
      onToggleSound() {},
      onToggleWordDifficult() {},
    })
  );
  assert.match(playHtml, /Modalidades y ámbitos/);
  assert.doesNotMatch(playHtml, /Modalitateak eta espezialitateak/);

  const daily = generateGame(corpus, {
    gameType: 'hitz_ezkutua',
    seed: 'WORDLE-FILTER-CHECK',
    title: 'Palabra oculta',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 5,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
  });
  if (daily.board.kind === 'hitz_ezkutua') {
    const wordleHtml = renderToStaticMarkup(
      createElement(DailyWordleBoard, { board: daily.board, lang: 'es' })
    );
    assert.match(wordleHtml, /Filtrar palabras admitidas/);
    assert.match(wordleHtml, /Teclado de Palabra oculta/);
  }

  assert.match(
    buildShareSummary({
      gameName: 'Crucigrama',
      scorePct: 100,
      elapsedSec: 60,
      hintsUsed: 0,
      streakDays: 2,
      comboMax: 3,
      lang: 'es',
    }),
    /^Osahitz/
  );
  assert.match(
    buildChallengeInviteText({ gameName: 'Crucigrama', url: 'https://osahitz.vercel.app/', lang: 'es' }),
    /Osahitz/
  );
  assert.match(
    buildMarathonShareSummary(
      { medal: 'gold', totalElapsedSec: 120, totalHintsUsed: 0, bonusPoints: 150 },
      'es'
    ),
    /^Osahitz/
  );
});
