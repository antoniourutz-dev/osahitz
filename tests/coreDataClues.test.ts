import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CorpusSnapshot, GameConfig, GameType, OsasunEntry, OsasunItem } from '../src/types/osasun';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import {
  allGroupIds, fetchPaginated, filterEligibleEntries, getValidItems,
  mapOposikEntry, mapOposikItem, mapOposikSense, mapOposikEvidence,
} from '../src/data/oposikAdapter';
import { buildClueFields, formatClueForEntry } from '../src/engines/prng';
import { buildCrosswordCandidate } from '../src/engines/crosswordEngine';
import { assembleExpressionFragments } from '../src/engines/phase2Engines';
import { generateGame, getGameAvailability, validateGame } from '../src/engines/registry';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';

const demo = buildDemoCorpus();
const example: OsasunEntry = {
  code: 'TEST-IRABIATU', lemma_eu: 'irabiatu', meaning_es: 'batir',
  definition_eu: 'Likido bat tresna batekin behin eta berriz mugitu.',
  entry_type: 'verb', category_general: 'Zainketak',
  editorial_state: 'FORMA DOKUMENTATUA · BERRIKUSTEKE', status: 'published',
};

function config(gameType: GameType, overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    gameType, seed: 'CORE-REGRESSION-20261205', title: '', selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [], wordCount: getGameMeta(gameType).defaultCount,
    difficulty: 'ertaina', includePhrases: gameType === 'hitzeraikuntza', clueLang: 'eu',
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true, ...overrides,
  };
}

function corpus(entries: OsasunEntry[]): CorpusSnapshot {
  return { sourceMode: 'oposik', sourceLabel: 'Test fixture', loadedAt: '2026-12-05',
    entries, assignments: [], specialties: [], items: [], senses: [], sources: [], evidence: [] };
}

test('Basque clues stay Basque at every difficulty; missing definitions never become translation-only clues', () => {
  for (const difficulty of ['oinarrizkoa', 'ertaina', 'aurreratua'] as const) {
    assert.equal(formatClueForEntry(example, 'eu', difficulty), example.definition_eu);
    assert.deepEqual(buildClueFields(example, 'bilingual', difficulty), {
      clue: example.definition_eu, definition_eu: example.definition_eu, translation_es: 'batir',
    });
    for (const definition of [null, '', '  \n  ']) {
      const missing = { ...example, definition_eu: definition } as OsasunEntry;
      for (const clueLang of ['eu', 'bilingual', 'es'] as const) {
        assert.equal(formatClueForEntry(missing, clueLang, difficulty), '');
        assert.equal(buildCrosswordCandidate(missing, { clueLang, difficulty }), null);
      }
    }
  }
});

test('structured definition and translation survive crossword placement and game serialization', () => {
  for (const clueLang of ['eu', 'bilingual', 'es'] as const) {
    const game = generateGame(demo, config('gurutzegrama', { clueLang }));
    assert.equal(game.board.kind, 'gurutzegrama');
    if (game.board.kind !== 'gurutzegrama') return;
    for (const row of game.board.entries) {
      assert.ok(row.definition_eu?.trim());
      assert.ok(row.translation_es?.trim());
      const clue = game.clues.find((item) => item.id === row.id)!;
      assert.equal(clue.definition_eu, row.definition_eu);
      assert.equal(clue.translation_es, row.translation_es);
      if (clueLang !== 'es') assert.equal(row.clue, row.definition_eu);
    }
    assert.equal(validateGame(JSON.parse(JSON.stringify(game))).valid, true);
  }
});

test('edited and legacy crossword clues reject spaces, ES-only fallbacks and revealed answers', () => {
  const game = generateGame(demo, config('gurutzegrama'));
  if (game.board.kind !== 'gurutzegrama') throw new Error('Wrong board');
  const id = game.board.entries[0].id;
  for (const value of ['', '   ', '(ES: batir)', '[ES: cita (acepción asistencial)]', game.board.entries[0].word]) {
    const changed = structuredClone(game);
    if (changed.board.kind !== 'gurutzegrama') throw new Error('Wrong board');
    changed.board.entries.find((row) => row.id === id)!.clue = value;
    changed.clues.find((row) => row.id === id)!.clue = value;
    assert.equal(validateGame(changed).valid, false, JSON.stringify(value));
  }
  const exportOnlyChange = structuredClone(game);
  exportOnlyChange.clues[0].clue = '   ';
  assert.equal(validateGame(exportOnlyChange).valid, false);
});

test('all definition games refuse a corpus with no usable Basque definitions', () => {
  const empty = { ...demo, entries: demo.entries.map((entry) => ({ ...entry, definition_eu: '   ' })) };
  const definitionGames: GameType[] = ['gurutzegrama', 'hexahitz', 'osasunmetro', 'hitzkodea', 'hitzeraikuntza', 'osasun_roskoa', 'osasun_espedientea'];
  for (const gameType of definitionGames) assert.throws(() => generateGame(empty, config(gameType)), gameType);
});

test('publication and provisional filters apply before all-groups and explicit inclusion shortcuts', () => {
  const entries = [example, { ...example, code: 'BLOCKED', status: 'blocked' }, { ...example, code: 'DRAFT', status: 'draft' }];
  const data = corpus(entries);
  data.assignments = [{ entry_code: example.code, specialty_code: 'enfermeria', review_state: 'suggested' }];
  assert.deepEqual(filterEligibleEntries(data).entries.map((entry) => entry.code), [example.code]);
  assert.equal(filterEligibleEntries(data, { selectedGroupIds: allGroupIds(), allowProvisionalSpecialties: false }).entries.length, 0);
  assert.equal(filterEligibleEntries(data, { selectedGroupIds: allGroupIds(), allowProvisionalSpecialties: false, includedCodes: [example.code] }).entries.length, 0);
  data.assignments.push({ entry_code: example.code, specialty_code: 'enfermeria', review_state: 'approved' });
  assert.equal(filterEligibleEntries(data, { allowProvisionalSpecialties: false }).entries.length, 1);
  assert.equal(filterEligibleEntries(data, { includedCodes: [example.code], excludedCodes: [example.code] }).entries.length, 0);
});

test('album practice restricts selection to its words and keeps hard exclusions', () => {
  const entries = [example, { ...example, code: 'OTHER' }, { ...example, code: 'BLOCKED', status: 'blocked' }];
  const data = corpus(entries);
  const options = { includedCodes: [example.code, 'BLOCKED'], restrictToIncludedCodes: true };
  assert.deepEqual(filterEligibleEntries(data, options).entries.map((entry) => entry.code), [example.code]);
  assert.equal(filterEligibleEntries(data, { ...options, excludedCodes: [example.code] }).entries.length, 0);
  assert.equal(filterEligibleEntries(data, { restrictToIncludedCodes: true, includedCodes: [] }).entries.length, 0);
  const initial = generateGame(demo, config('gurutzegrama'));
  const codes = initial.sourceTerms.map((term) => term.code);
  const practice = generateGame(demo, config('gurutzegrama', { includedCodes: codes, restrictToIncludedCodes: true, wordCount: 4 }));
  assert.ok(practice.sourceTerms.every((term) => codes.includes(term.code)));
});

test('pagination reads beyond 8000, uses both ordering columns and tolerates a smaller server page limit', async () => {
  const rows = Array.from({ length: 8448 }, (_, index) => ({ entry_code: `E${String(index).padStart(5, '0')}`, specialty_code: 'care' }));
  const requests: { from: number; orders: string[] }[] = [];
  const client = {
    from() {
      let start = 0; let end = 0; const orders: string[] = [];
      const query = {
        select() { return query; }, order(column: string) { orders.push(column); return query; },
        range(from: number, to: number) { start = from; end = to; return query; }, eq() { return query; },
        abortSignal(signal: AbortSignal) { assert.ok(signal instanceof AbortSignal); return query; },
        then(resolve: (result: unknown) => unknown, reject: (error: unknown) => unknown) {
          requests.push({ from: start, orders: [...orders] });
          return Promise.resolve({ data: rows.slice(start, Math.min(end + 1, start + 500)), error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  } as unknown as SupabaseClient;
  const loaded = await fetchPaginated(client, 'osasun_entry_specialties', '*', ['entry_code', 'specialty_code']);
  assert.deepEqual(loaded, rows);
  assert.ok(requests.some((request) => request.from >= 8000));
  assert.ok(requests.every((request) => request.orders.join(',') === 'entry_code,specialty_code'));
});

test('real schema mapping preserves stable codes, metadata and evidence targets without inventing linguistic fields', () => {
  const entry = mapOposikEntry({ ...example, definition_eu: null, note_eu: 'Berrikusteke', metadata: { source_url: 'https://example.test/guide', source_locus: 'PDF 4' } });
  assert.equal(entry.definition_eu, '');
  assert.equal(entry.editorial_notes, 'Berrikusteke');
  assert.equal(entry.source_locus, 'PDF 4');
  const item = mapOposikItem({ code: 'ITEM-C', entry_code: example.code, item_type: 'collocation', text_eu: 'ospitaleratze programatua baieztatu',
    payload: { meaning_es: 'ingreso programado' }, validation: { review: 'pending_independent_audit', publication_authorized: false }, status: 'draft' });
  assert.equal(item.id, 'ITEM-C');
  assert.equal(item.verb_eu, undefined);
  assert.equal(item.complement_eu, undefined);
  assert.equal(item.text_es, '');
  assert.equal(item.meaning_es, 'ingreso programado');
  assert.equal(item.validation_state, 'pending_independent_audit');
  const explicit = mapOposikItem({ code: 'EXPLICIT', entry_code: example.code, payload: { verb_eu: 'egin', complement_eu: 'proba', text_es: 'hacer la prueba' }, validation: { state: 'reviewed' }, status: 'published' });
  assert.equal(explicit.verb_eu, 'egin');
  assert.equal(explicit.text_es, 'hacer la prueba');
  assert.equal(mapOposikSense({ code: 'SENSE-C', entry_code: example.code, definition_eu: null }).id, 'SENSE-C');
  const evidence = mapOposikEvidence({ code: 'EV-C', target_type: 'entry', target_code: example.code, source_code: 'SOURCE', locus: 'PDF 4', source_url: 'https://example.test/guide' });
  assert.equal(evidence.entry_code, example.code);
  assert.equal(evidence.source_locus, 'PDF 4');
  assert.equal(mapOposikEvidence({ code: 'EV-S', target_type: 'sense', target_code: 'SENSE-C' }, new Map([['sense:SENSE-C', example.code]])).entry_code, example.code);
});

function verbFixture(): CorpusSnapshot {
  const data = corpus(Array.from({ length: 4 }, (_, index) => ({ ...example, code: `P${index}` })));
  data.items = data.entries.map((entry, index): OsasunItem => ({
    id: `V${index}`, entry_code: entry.code, item_type: 'collocation', text_eu: `osagarri${index} aditz${index}`,
    text_es: '', verb_eu: `aditz${index}`, complement_eu: `osagarri${index}`, validation_state: 'reviewed', status: 'published',
  }));
  data.items.push({ ...data.items[0], id: 'ALTERNATIVE', verb_eu: 'bestelako', text_eu: 'osagarri0 bestelako' });
  return data;
}

test('verb circuits honor publication and exclusions and expose documented alternative verbs in the bank', () => {
  const data = verbFixture();
  data.items.push({ ...data.items[0], id: 'DRAFT-ITEM', status: 'draft' }, { ...data.items[0], id: 'REJECTED', validation_state: 'rejected' });
  assert.equal(getValidItems(data).length, 5);
  const game = generateGame(data, config('aditz_zirkuitua'));
  if (game.board.kind !== 'aditz_zirkuitua') throw new Error('Wrong board');
  const pair = game.board.pairs.find((row) => row.complement_eu === 'osagarri0')!;
  assert.deepEqual([...pair.acceptedVerbs].sort(), ['aditz0', 'bestelako']);
  assert.ok(pair.acceptedVerbs.every((verb) => game.board.kind === 'aditz_zirkuitua' && game.board.verbs.includes(verb)));
  const excluded = config('aditz_zirkuitua', { excludedCodes: ['P0'] });
  assert.equal(getGameAvailability(data, excluded).available, false);
  assert.throws(() => generateGame(data, excluded));
});

test('fragment assembly preserves hyphens and removes only decorative continuation boundaries', () => {
  assert.equal(assembleExpressionFragments(['odol', 'presio'], '-'), 'odol-presio');
  assert.equal(assembleExpressionFragments(['odol', 'presio'], ' '), 'odol presio');
  assert.equal(assembleExpressionFragments(['baimen', 'infor…', '…matua'], ' '), 'baimen informatua');
  assert.notEqual(assembleExpressionFragments(['…matua', 'baimen', 'infor…'], ' '), 'baimen informatua');
});
