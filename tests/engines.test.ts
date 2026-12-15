import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import {
  allGroupIds,
  BROAD_SPECIALTY_GROUPS,
  deserializeGroupSelection,
  filterEligibleEntries,
  serializeGroupSelection,
  validatePublishableKey,
} from '../src/data/oposikAdapter';
import {
  buildCrosswordCandidate,
  validateCrosswordBoard,
} from '../src/engines/crosswordEngine';
import { countSudoku4x4Solutions } from '../src/engines/phase3Engines';
import { normalizeAnswer } from '../src/engines/prng';
import { generatePracticeGame, generateGame, gradeGame, validateGame } from '../src/engines/registry';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';
import type { GameConfig, GameType } from '../src/types/osasun';

const corpus = activityFixture();

function baseConfig(gameType: GameType, seed: string, wordCount?: number): GameConfig {
  const meta = getGameMeta(gameType);
  return {
    gameType,
    seed,
    title: `Test ${gameType}`,
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: wordCount ?? meta.defaultCount,
    difficulty: 'ertaina',
    includePhrases: gameType === 'hitzeraikuntza',
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  };
}

test('SUSTRAI parity: normalization strips accents and separators', () => {
  assert.equal(normalizeAnswer('Bihotz-birika'), 'BIHOTZBIRIKA');
  assert.equal(normalizeAnswer('e\u0301'), 'E');
  assert.equal(normalizeAnswer('tentsio arteriala'), 'TENTSIOARTERIALA');
});

test('SUSTRAI parity: crossword candidate refuses answer-in-clue and spaces unless phrases=true', () => {
  const baseEntry = corpus.entries[0];
  assert.equal(
    buildCrosswordCandidate({
      ...baseEntry,
      code: 'A',
      lemma_eu: 'odol',
      definition_eu: 'Odolaren definizioa.',
    }),
    null
  );
  assert.equal(
    buildCrosswordCandidate({
      ...baseEntry,
      code: 'B',
      lemma_eu: 'osasun publikoa',
      definition_eu: 'Kontzeptu medikoa',
    }),
    null
  );
  assert.ok(
    buildCrosswordCandidate(
      {
        ...baseEntry,
        code: 'B',
        lemma_eu: 'osasun publikoa',
        definition_eu: 'Kontzeptu medikoa',
      },
      { phrases: true }
    )
  );
});

test('SUSTRAI parity: crossword generates valid connected boards for 8, 10, 12, and 15 words', () => {
  for (const count of [8, 10, 12, 15]) {
    const game = generateGame(corpus, baseConfig('gurutzegrama', `seed-cw-${count}`, count));
    assert.equal(game.board.kind, 'gurutzegrama');
    assert.equal(game.board.entries.length, count);
    const cells = validateCrosswordBoard(game.board);
    assert.ok(
      [...cells.values()].some((c) => c.ids.length >= 2),
      'Crossword must have intersecting cells'
    );
    assert.equal(new Set(game.board.entries.map((e) => e.word)).size, count);
    assert.equal(validateGame(game).valid, true);
  }
});

test('SUSTRAI parity: does not pad crossword with invalid or insufficient terms', () => {
  const tinyCorpus = { ...corpus, entries: corpus.entries.slice(0, 2) };
  assert.throws(
    () => generateGame(tinyCorpus, baseConfig('gurutzegrama', 'tiny', 10)),
    /nahikoa hitz/
  );
});

test('SUSTRAI parity: 8 broad specialty groups serialize/deserialize accurately', () => {
  assert.equal(BROAD_SPECIALTY_GROUPS.length, 8);
  const sel = ['circulacion', 'respiracion', 'prevencion'];
  const serialized = serializeGroupSelection(sel);
  assert.equal(serialized, 'groups:circulacion,respiracion,prevencion');
  assert.deepEqual(deserializeGroupSelection(serialized), sel);
  assert.equal(serializeGroupSelection(allGroupIds()), 'all');
  assert.deepEqual(deserializeGroupSelection('cardiologia'), ['circulacion']);
});

test('Editorial & security guards: blocks blocked entries, rejected links, and service_role keys', () => {
  const { entries, entrySpecialtiesMap } = filterEligibleEntries(corpus, {
    selectedGroupIds: allGroupIds(),
  });
  assert.equal(
    entries.some((e) => e.editorial_state === 'blocked'),
    false,
    'Blocked entries must never be eligible'
  );
  assert.equal(
    entries.some((e) => e.editorial_state === 'draft'),
    false,
    'Draft entries must stay out unless explicitly enabled'
  );
  const rev1Links = entrySpecialtiesMap.get('DEMO-REV-001') || [];
  assert.equal(
    rev1Links.includes('cardiologia'),
    false,
    'Rejected specialty assignment must be excluded'
  );

  assert.equal(validatePublishableKey('sb_publishable_demo_safe_key').ok, true);
  assert.equal(validatePublishableKey('sb_secret_forbidden_123').ok, false);
  const fakeServiceJwt =
    'eyJhbGciOiJIUzI1NiJ9.' +
    Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url') +
    '.sig';
  assert.equal(validatePublishableKey(fakeServiceJwt).ok, false);
});

test('Public and legacy game engines generate reproducibly, pass validation, and grade 100% on true solutions', () => {
  const seeds = ['ALPHA-101', 'BETA-202', 'GAMMA-303'];

  for (const meta of [...GAME_CATALOG, ...(['aditz_zirkuitua','hexahitz','osasunmetro','hitzizarrak','hitzsudokua','hitzlabirintoa'] as const).map(getGameMeta)]) {
    for (const seed of seeds) {
      const cfg = baseConfig(meta.id, `${meta.id}-${seed}`);
      const gameA = generateGame(corpus, cfg);
      const gameB = generateGame(corpus, cfg);

      // Reproducibility check (same seed -> exact same board & solutions)
      assert.deepEqual(gameA.board, gameB.board, `Non-deterministic board for ${meta.id}`);
      assert.deepEqual(gameA.solutions, gameB.solutions, `Non-deterministic solutions for ${meta.id}`);

      // Structural validation
      const report = validateGame(gameA);
      assert.equal(
        report.valid,
        true,
        `Validation failed for ${meta.id} (${seed}): ${report.errors.join('; ')}`
      );

      // Provenance integrity: every sourceTerm has non-empty code and source
      assert.ok(gameA.sourceTerms.length > 0, `${meta.id} must record source terms`);
      for (const st of gameA.sourceTerms) {
        assert.ok(st.code && st.source, `Missing code/source in ${meta.id}`);
        assert.notEqual(st.editorial_state, 'blocked', `Blocked term leaked into ${meta.id}`);
      }

      // Specific mathematical invariants
      if (gameA.board.kind === 'hitzsudokua') {
        const grid = Array.from({ length: 4 }, () => Array(4).fill(0));
        for (const c of gameA.board.cells) {
          if (c.given) grid[c.r][c.c] = c.solutionSymbol;
        }
        assert.equal(countSudoku4x4Solutions(grid, 2), 1, 'Sudoku must have unique solution');
      }

      if (gameA.board.kind === 'hitzkodea') {
        const extracted = gameA.board.rows.map((r) => r.word[r.extractIndex]).join('');
        assert.equal(extracted, gameA.board.targetWord, 'Hitzkodea extracted letters must equal target');
      }

      // Grading check: passing gameA.solutions must yield 100%
      const grade = gradeGame(gameA, gameA.solutions);
      assert.equal(grade.scorePct, 100, `Grading true solutions did not score 100% for ${meta.id}`);
    }
  }
});

test('Two free crosswords avoid recent answers even if a seed repeats, without altering a shared edition',()=>{
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const db=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>db.get(k),setItem:(k:string,v:string)=>db.set(k,v)}});
  try{
    const cfg=baseConfig('gurutzegrama','duplicate-seed',6);
    const first=generatePracticeGame(corpus,cfg).board;
    const second=generatePracticeGame(corpus,cfg).board;
    assert.ok(first.kind==='gurutzegrama'&&second.kind==='gurutzegrama');
    assert.ok(first.entries.every(e=>!second.entries.some(n=>n.word===e.word)));
    assert.deepEqual(generateGame(corpus,cfg).board,first);
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});
