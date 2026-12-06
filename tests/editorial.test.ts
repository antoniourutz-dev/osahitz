import { activityFixture } from './activityFixture';
import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';
import { buildExpressMagazineIssue } from '../src/utils/expressMagazine';
import { formatClueText, getClueParts, parseClueText } from '../src/utils/clueFormatter';
import { editGameClue } from '../src/components/GameGeneratorView';
import { buildGamePdfBytes } from '../src/exporters/pdfExporter';
import { buildGameWordDocument } from '../src/exporters/wordExporter';
import { DEFAULT_PRINT_SETTINGS, exportLibraryBundleJson, localEditorialStorage, parseLibraryBundleJson } from '../src/storage/editorialLibrary';
import type { GameConfig, MagazineIssue } from '../src/types/osasun';

const corpus = buildDemoCorpus();
const config: GameConfig = {
  gameType: 'gurutzegrama', seed: 'EDITORIAL-TEST', title: 'Editorial test',
  selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [], wordCount: 8,
  difficulty: 'ertaina', includePhrases: false, clueLang: 'bilingual',
  excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
};
const makeGame = () => generateGame(corpus, config);
const makeIssue = (gameIds: string[]): MagazineIssue => ({
  id: 'EDITORIAL-MAG', title: 'Review', issueNumber: '1', theme: 'Review', subtitle: '',
  specialties: [], difficulty: 'ertaina', format: 'A4', colorMode: 'bw', includeAnswerKey: true,
  allowPedagogicalRepetition: false, gameIds, editorialState: 'pending',
  createdAt: '2026-12-05T00:00:00Z', updatedAt: '2026-12-05T00:00:00Z',
});

function mockStorage(t: TestContext) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const values = new Map<string, string>();
  let writeCalls = 0;
  let failWrites = false;
  Object.defineProperty(globalThis, 'window', {
    configurable: true, value: { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        writeCalls++;
        if (failWrites) throw new Error('QuotaExceededError');
        values.set(key, value);
      },
    } },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  });
  return { values, writes: () => writeCalls, fail: () => { failWrites = true; } };
}

test('legacy translations with parentheses stay separate and never replace a missing EU definition', () => {
  assert.deepEqual(parseClueText('(ES: batir)'), { main: '', helperEs: 'batir' });
  assert.deepEqual(parseClueText('[ES: cita (acepción asistencial)]'), { main: '', helperEs: 'cita (acepción asistencial)' });
  assert.deepEqual(parseClueText('Definizioa (ES: volante médico (acepción))'), { main: 'Definizioa', helperEs: 'volante médico (acepción)' });
  const clue = { clue: 'Legacy text [ES: hidden]', definition_eu: 'Euskarazko azalpena.', translation_es: 'cita (acepción asistencial)' };
  assert.equal(formatClueText(clue, 'eu'), 'Euskarazko azalpena.');
  assert.equal(formatClueText(clue, 'bilingual'), 'Euskarazko azalpena. (ES: cita (acepción asistencial))');
  assert.equal(getClueParts({ ...clue, definition_eu: '' }).main, '');
  assert.equal(formatClueText('(ES: batir)', 'eu'), '');
});

test('editing a clue updates board and structured definition, preserves translation and invalidates approval', () => {
  const game = { ...makeGame(), editorialState: 'approved' as const };
  const id = game.clues[0].id;
  const translation = getClueParts(game.clues[0], game.clueLang).helperEs;
  const edited = editGameClue(game, id, 'Euskarazko azalpen berria.');
  assert.equal(edited.editorialState, 'pending');
  assert.equal(edited.clues[0].definition_eu, 'Euskarazko azalpen berria.');
  assert.equal(edited.clues[0].translation_es ?? null, translation);
  assert.equal(edited.board.kind, 'gurutzegrama');
  if (edited.board.kind === 'gurutzegrama') assert.equal(edited.board.entries.find((entry) => entry.id === id)?.definition_eu, 'Euskarazko azalpen berria.');
  assert.equal(game.editorialState, 'approved');
  const blank = editGameClue(game, id, '   ');
  const options = { teacher: false, settings: DEFAULT_PRINT_SETTINGS, lang: 'eu' as const };
  assert.throws(() => buildGamePdfBytes(blank, options), /No se puede exportar/);
  assert.throws(() => buildGameWordDocument(blank, options), /No se puede exportar/);
});

test('express magazines stay pending and UI language does not opt into Spanish clues', () => {
  const result = buildExpressMagazineIssue(corpus, {
    themeGroupId: 'all', seedBase: 'EDITORIAL-EXPRESS', difficulty: 'ertaina',
    format: 'A4', colorMode: 'bw', lang: 'es',
  });
  assert.ok(result.games.length > 0);
  assert.equal(result.issue.editorialState, 'pending');
  for (const game of result.games) {
    assert.equal(game.editorialState, 'pending');
    assert.equal(game.clueLang, 'eu');
    assert.doesNotMatch(game.editorialNotes, /verificado/i);
  }
});

test('storage errors propagate and a failed save preserves the previously saved library', (t) => {
  const storage = mockStorage(t);
  const game = makeGame();
  localEditorialStorage.saveGame(game);
  const before = [...storage.values.entries()];
  storage.fail();
  assert.throws(() => localEditorialStorage.saveGame({ ...game, id: 'NEW-ID' }), /No se pudo guardar/);
  assert.deepEqual([...storage.values.entries()], before);
  assert.deepEqual(localEditorialStorage.listGames().map((entry) => entry.id), [game.id]);
  assert.throws(() => localEditorialStorage.savePrintSettings(DEFAULT_PRINT_SETTINGS), /No se pudo guardar/);
});

test('JSON import rejects malformed or unsupported records before any write', (t) => {
  const storage = mockStorage(t);
  assert.throws(() => parseLibraryBundleJson('[{"id":"bad"}]'), /JSON inválido/);
  assert.throws(() => parseLibraryBundleJson('{"schema":"future/v9","games":[],"magazines":[]}'), /no compatible/);
  const game = makeGame();
  assert.throws(() => localEditorialStorage.importLibraryBundle([game, { id: 'bad' } as any], []), /JSON inválido/);
  assert.equal(storage.writes(), 0);
  assert.throws(() => localEditorialStorage.importLibraryBundle([game], [makeIssue(['MISSING'])]), /referencia/);
  assert.equal(storage.writes(), 0);
  assert.throws(() => parseLibraryBundleJson(exportLibraryBundleJson([game, game], [])), /duplicados/);
});

test('an entire imported bundle commits in one write and failed imports change neither games nor magazines', (t) => {
  const storage = mockStorage(t);
  const game = makeGame();
  const issue = makeIssue([game.id]);
  const imported = localEditorialStorage.importLibraryBundle([game], [issue]);
  assert.equal(storage.writes(), 1);
  assert.deepEqual(localEditorialStorage.listGames(), JSON.parse(JSON.stringify(imported.games)));
  assert.deepEqual(localEditorialStorage.listMagazines(), imported.magazines);
  const before = [...storage.values.entries()];
  storage.fail();
  assert.throws(() => localEditorialStorage.importLibraryBundle([{ ...game, title: 'Changed' }], [{ ...issue, title: 'Changed' }]), /No se pudo guardar/);
  assert.deepEqual([...storage.values.entries()], before);
});

test('library JSON round-trips the actual payload of every game engine', () => {
  for (const meta of [...GAME_CATALOG, ...(['aditz_zirkuitua','hexahitz','osasunmetro','hitzizarrak','hitzsudokua','hitzlabirintoa'] as const).map(getGameMeta)]) {
    const game = generateGame(activityFixture(), {
      ...config, gameType: meta.id, wordCount: meta.defaultCount,
      seed: `IMPORT-${meta.id}`, includePhrases: meta.id === 'hitzeraikuntza',
    });
    assert.deepEqual(parseLibraryBundleJson(exportLibraryBundleJson([game], [])).games, JSON.parse(JSON.stringify([game])), meta.id);
  }
});
