import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditLexicon } from '../scripts/auditLexicon';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { searchLexiko } from '../src/data/lexikoCore';
import { buildClueFields, isValidDefinitionClue, normalizeAnswer, normalizePhrase } from '../src/engines/prng';
import { buildCrosswordCandidate } from '../src/engines/crosswordEngine';
import { generateGame, validateGame } from '../src/engines/registry';
import { getGameMeta } from '../src/i18n/translations';
import type { GameType, OsasunEntry } from '../src/types/osasun';

const review = JSON.parse(readFileSync(new URL('../reviews/lexicon-eu-2026-12-06.json', import.meta.url), 'utf8'));
const demo = buildDemoCorpus();
const make = (gameType: GameType) => generateGame(demo, {
  gameType, seed: 'LEXICAL-CORRESPONDENCE', title: '', selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [],
  wordCount: getGameMeta(gameType).defaultCount, difficulty: 'ertaina', clueLang: 'eu', includePhrases: true,
  excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
});

test('reviewed definitions remain attached to their exact lemma and separate Spanish translation', () => {
  for (const change of review.changes) {
    const entry: OsasunEntry = { ...change, definition_eu: change.after, entry_type: 'term', category_general: 'Osasuna', editorial_state: 'pending', status: 'published' };
    const result = searchLexiko({ ...demo, entries: [entry], senses: [] }, { query: `"${entry.lemma_eu}"`, searchLanguage: 'eu' });
    assert.equal(result.items[0]?.entry.definition_eu, change.after);
    assert.equal(result.items[0]?.entry.meaning_es, change.meaning_es);
    for (const difficulty of ['oinarrizkoa', 'ertaina', 'aurreratua'] as const) {
      for (const lang of ['eu', 'bilingual'] as const) {
        const fields = buildClueFields(entry, lang, difficulty);
        assert.equal(fields.clue, result.items[0]?.entry.definition_eu);
        assert.equal(fields.translation_es, change.meaning_es);
        assert.ok(isValidDefinitionClue(fields, entry.lemma_eu, lang), change.code);
      }
    }
    assert.notEqual(change.before, change.after);
    assert.ok(change.reason && change.sources.every((url: string) => new URL(url).protocol === 'https:'));
  }
});

test('a numeric qualifier is never silently discarded by a letters-only crossword', () => {
  const definition_eu = 'Intsulina ekoizten duten pankreako zelulen galerarekin lotutako diabetes-mota.';
  const numeric = { ...demo.entries[0], code: 'OS-S26E-0060', lemma_eu: '1 motako diabetesa', definition_eu };
  assert.equal(normalizeAnswer(numeric.lemma_eu), normalizeAnswer('2 motako diabetesa'));
  assert.notEqual(normalizePhrase(numeric.lemma_eu), normalizePhrase('2 motako diabetesa'));
  const dictionary = searchLexiko({ ...demo, entries: [numeric], senses: [] }, { query: '"1 motako diabetesa"' });
  assert.equal(dictionary.items[0]?.entry.lemma_eu, numeric.lemma_eu);
  assert.equal(buildCrosswordCandidate(numeric, { phrases: true }), null);
  const game = make('gurutzegrama');
  if (game.board.kind !== 'gurutzegrama') throw new Error('Wrong board');
  // An old snapshot must be rejected even if its stored letters still agree.
  game.board.entries[0].original = `1 ${game.board.entries[0].original}`;
  assert.equal(validateGame(game).valid, false);
});

test('definition games reject stale board/export copies and contradictory structured fields', () => {
  for (const type of ['gurutzegrama', 'hexahitz', 'osasunmetro', 'hitzkodea', 'hitzeraikuntza', 'osasun_roskoa'] as const) {
    const game = make(type);
    const corrupted = structuredClone(game);
    corrupted.clues[0].clue = 'Euskarazko beste definizio bat.';
    corrupted.clues[0].definition_eu = corrupted.clues[0].clue;
    assert.equal(validateGame(corrupted).valid, false, `${type}: changed clue text only`);
    const translation = structuredClone(game);
    translation.clues[0].translation_es = 'Otra acepción';
    assert.equal(validateGame(translation).valid, false, `${type}: changed translation only`);
    const missing = structuredClone(game); missing.clues.pop();
    assert.equal(validateGame(missing).valid, false, `${type}: missing clue`);
  }
  assert.equal(isValidDefinitionClue({ clue: 'Beste organo baten azalpena.', definition_eu: 'Odola ponpatzen duen organoa.' }, 'bihotz'), false);
  assert.equal(isValidDefinitionClue({ clue: 'Odola ponpatzen duen organoa. (ES: corazón (anatomía))', definition_eu: 'Odola ponpatzen duen organoa.' }, 'bihotz'), true);
});

test('lexical screening reports ambiguity without modifying legitimate synonyms or source data', () => {
  const rows = [
    { code: 'a', lemma_eu: 'bekain', meaning_es: 'ceja', definition_eu: 'Begi gaineko ile-zerrenda.' },
    { code: 'b', lemma_eu: 'bepuru', meaning_es: 'ceja', definition_eu: 'Begi gaineko ile-zerrenda.' },
    { code: 'c', lemma_eu: '1 motako diabetesa', meaning_es: 'diabetes tipo 1', definition_eu: '' },
    { code: 'd', lemma_eu: '2 motako diabetesa', meaning_es: 'diabetes tipo 2', definition_eu: 'Beste mota bat.' },
  ];
  const before = structuredClone(rows);
  const audit = auditLexicon(rows);
  assert.deepEqual(audit.missingDefinitions, ['c']);
  assert.equal(audit.numericLemmas.length, 2);
  assert.deepEqual(audit.normalizedFormCollisions[0].entries.map(row => row.code), ['c', 'd']);
  assert.deepEqual(audit.sharedDefinitions[0].entries.map(row => row.code), ['a', 'b']);
  assert.deepEqual(rows, before);
});
