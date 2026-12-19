import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GAME_CATALOG, PRINT_GAME_CATALOG, getGameMeta, isAvailableGame } from '../src/i18n/translations';
import { getDailyChallengeSpec, loadPlayerProgress, evaluatePlayerAchievements } from '../src/storage/playerProgress';
import { createExpressMarathon } from '../src/utils/marathonEngine';
import { publicSourceText } from '../src/utils/publicText';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { StudentDictionaryView } from '../src/components/StudentDictionaryView';

test('withdrawn game is absent from catalog, daily rotation and every marathon seed', () => {
  assert.equal(GAME_CATALOG.length, 5);
  for(const id of ['osasun_espedientea','hitz_multzoak','hitz_korapiloak','hitzkodea','hitzeraikuntza'] as const){
    assert.equal(isAvailableGame(id),false);
    assert.ok(!PRINT_GAME_CATALOG.some(g=>g.id===id));
  }
  assert.deepEqual(GAME_CATALOG.slice(0, 2).map(g => g.id), ['gurutzegrama', 'hitz_ezkutua']);
  assert.equal(getGameMeta('hitz_ezkutua').number, '02');
  assert.equal(PRINT_GAME_CATALOG.some(g => g.id === 'hitz_ezkutua'), false);
  for (const id of ['hitzsudokua', 'hitzlabirintoa', 'hexahitz', 'osasunmetro', 'hitzizarrak'] as const) assert.equal(isAvailableGame(id), false);
  assert.equal(isAvailableGame('aditz_zirkuitua'), false);
  assert.equal(getGameMeta('aditz_zirkuitua').id, 'aditz_zirkuitua', 'Legacy files keep their correct metadata');
  assert.deepEqual(GAME_CATALOG.map(g => g.number), Array.from({ length: GAME_CATALOG.length }, (_, i) => String(i + 1).padStart(2, '0')));
  for (let i = 0; i < 365; i++) {
    const date = new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10);
    assert.ok(isAvailableGame(getDailyChallengeSpec(date).gameType));
    assert.ok(createExpressMarathon(`WITHDRAWN-${i}`).rounds.every(r => isAvailableGame(r.gameType)));
  }
});

test('catalog mastery is attainable with available games and excludes retired wins', () => {
  const progress = loadPlayerProgress();
  progress.solvedByType = { aditz_zirkuitua: 20 };
  for (const game of GAME_CATALOG) progress.solvedByType[game.id] = 1;
  const mastery = evaluatePlayerAchievements(progress).find(a => a.id === 'legend_12')!;
  assert.equal(mastery.unlocked, true);
  assert.equal(mastery.progressLabel, `${GAME_CATALOG.length}/${GAME_CATALOG.length}`);
  delete progress.solvedByType.gurutzegrama;
  assert.equal(evaluatePlayerAchievements(progress).find(a => a.id === 'legend_12')!.unlocked, false);
});

test('historical source labels are rebranded at presentation without altering source data', () => {
  const corpus = buildDemoCorpus();
  const source = 'Oposik · osasun_entries · SAMPLE';
  corpus.entries[0].source_ref = source;
  assert.equal(publicSourceText('oposik / OPOSIK / Oposik'), 'Osahitz / Osahitz / Osahitz');
  for (const lang of ['eu', 'es'] as const) {
    const html = renderToStaticMarkup(createElement(StudentDictionaryView, {
      lang, corpus, savedCodes: [], onToggleSaved() {}, onPracticeSpecialty() {},
    }));
    assert.doesNotMatch(html, /oposik/i);
  }
  assert.equal(corpus.entries[0].source_ref, source);
});
