import test from 'node:test';
import assert from 'node:assert/strict';
import type { CorpusSnapshot, OsasunEntry } from '../src/types/osasun';
import { normalizeLexikoText, listLexikoSpecialties, searchLexiko } from '../src/data/lexikoCore';
import { filterEligibleEntries } from '../src/data/oposikAdapter';

const entry = (code: string, eu: string, es: string): OsasunEntry => ({
  code, lemma_eu: eu, meaning_es: es, definition_eu: 'Euskarazko azalpen erabilgarria.',
  entry_type: 'term', category_general: 'Osasuna', editorial_state: 'reviewed', status: 'published',
});
const corpus: CorpusSnapshot = {
  sourceMode: 'oposik', sourceLabel: 'Unit test', loadedAt: '2026-12-05',
  entries: [
    entry('a', 'azkura', 'picor'),
    entry('b', 'sukarra', 'fiebre'),
    entry('c', 'eztarria', 'garganta'),
    entry('d', 'gihar', 'músculo'),
    entry('e', 'bihotza', 'corazón'),
    { ...entry('blocked', 'debekatua', 'bloqueado'), status: 'blocked' },
  ],
  assignments: [
    { entry_code: 'a', specialty_code: 'pediatria', review_state: 'suggested' },
    { entry_code: 'b', specialty_code: 'pediatria.salud_infantil', review_state: 'suggested' },
    { entry_code: 'c', specialty_code: 'pediatria', review_state: 'rejected' },
    { entry_code: 'd', specialty_code: 'rehabilitacion', review_state: 'suggested' },
    { entry_code: 'e', specialty_code: 'rehabilitacion', review_state: 'approved' },
    { entry_code: 'blocked', specialty_code: 'pediatria', review_state: 'approved' },
  ],
  specialties: [
    { code: 'pediatria', name_eu: 'Pediatria', name_es: 'Pediatría', active: true },
    { code: 'pediatria.salud_infantil', name_eu: 'Haurren osasuna', name_es: 'Salud infantil', parent_code: 'pediatria', active: true },
    { code: 'rehabilitacion', name_eu: 'Errehabilitazioa', name_es: 'Rehabilitación', active: true },
  ],
  senses: [], items: [], sources: [], evidence: [],
};

test('dictionary normalizes Basque and Spanish accents/case', () => {
  assert.equal(normalizeLexikoText('  MÚSCULO  '), 'musculo');
  assert.equal(normalizeLexikoText('Pediatría'), 'pediatria');
  assert.equal(searchLexiko(corpus, { query: 'picor' }).items[0].entry.code, 'a');
  assert.equal(searchLexiko(corpus, { query: 'AZKURA' }).items[0].entry.code, 'a');
  assert.equal(searchLexiko(corpus, { query: 'musculo' }).items[0].entry.code, 'd');
  assert.equal(searchLexiko(corpus, { query: 'CORAZÓN' }).items[0].entry.code, 'e');
});

test('dictionary hides blocked records and respects exact specialty and descendants', () => {
  assert.equal(searchLexiko(corpus).total, 5);
  assert.deepEqual(searchLexiko(corpus, { specialtyCodes: ['pediatria'] }).items.map((x) => x.entry.code), ['a', 'b']);
  assert.deepEqual(searchLexiko(corpus, { specialtyCodes: ['pediatria.salud_infantil'] }).items.map((x) => x.entry.code), ['b']);
  assert.deepEqual(searchLexiko(corpus, { specialtyCodes: ['pediatria', 'rehabilitacion'] }).items.map((x) => x.entry.code), ['a', 'e', 'd', 'b']);
  assert.equal(searchLexiko(corpus, { specialtyCodes: ['unknown'] }).total, 0);
});

test('dictionary uses same eligibility filter as games, including provisional policy', () => {
  const lexical = searchLexiko(corpus, { specialtyCodes: ['pediatria'], allowProvisionalSpecialties: false });
  const game = filterEligibleEntries(corpus, { selectedSpecialtyCodes: ['pediatria'], allowProvisionalSpecialties: false });
  assert.deepEqual(lexical.items.map((x) => x.entry.code), game.entries.map((x) => x.code));
  assert.equal(lexical.total, 0);
  assert.deepEqual(searchLexiko(corpus, { specialtyCodes: ['rehabilitacion'], allowProvisionalSpecialties: false }).items.map((x) => x.entry.code), ['e']);
});

test('dictionary returns deterministic pagination and never truncates filtered matches', () => {
  const first = searchLexiko(corpus, { pageSize: 2 });
  const second = searchLexiko(corpus, { pageSize: 2, page: 2 });
  assert.equal(first.total, 5);
  assert.equal(first.totalPages, 3);
  assert.equal(first.items.length, 2);
  assert.equal(second.items.length, 2);
  assert.notDeepEqual(first.items.map((x) => x.entry.code), second.items.map((x) => x.entry.code));
  assert.equal(searchLexiko(corpus, { page: 999, pageSize: 2 }).page, 3);
  assert.deepEqual(searchLexiko(corpus, { savedCodes: ['a','d'] }).items.map((x) => x.entry.code), ['a','d']);
  assert.equal(searchLexiko(corpus, { savedCodes: [] }).total, 0);
});

test('specialty facets count distinct eligible words, including hierarchical descendants', () => {
  const facets = listLexikoSpecialties(corpus);
  const pediatria = facets.find((x) => x.code === 'pediatria');
  const child = facets.find((x) => x.code === 'pediatria.salud_infantil');
  assert.equal(pediatria?.count, 2);
  assert.equal(child?.count, 1);
});

test('searching Spanish and Euskera uses exact form precedence', () => {
  const results = searchLexiko(corpus, { query: 'azkura' });
  assert.equal(results.items[0]?.entry.lemma_eu, 'azkura');
  assert.equal(results.items[0]?.entry.meaning_es, 'picor');
  assert.ok(results.items[0]?.entry.definition_eu);
});
