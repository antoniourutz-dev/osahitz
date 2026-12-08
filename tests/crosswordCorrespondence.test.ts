import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame, validateGame } from '../src/engines/registry';
import { validateCrosswordBoard } from '../src/engines/crosswordEngine';
import { getClueParts } from '../src/utils/clueFormatter';
import { normalizeAnswer } from '../src/engines/prng';

const corpus = buildDemoCorpus();
function make(seed: string, wordCount = 10) {
  return generateGame(corpus, { gameType: 'gurutzegrama', seed, title: '', selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [], wordCount, difficulty: 'ertaina', clueLang: 'eu', includePhrases: false,
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true });
}

test('every displayed crossword answer has the same letters and length in its cells, clue and source term', () => {
  for (const count of [8, 10, 12, 15]) for (let seed = 0; seed < 10; seed++) {
    const game = make(`CORRESPONDENCE-${seed}`, count);
    assert.equal(game.board.kind, 'gurutzegrama');
    const cells = validateCrosswordBoard(game.board, game.clueLang);
    for (const entry of game.board.entries) {
      const actual = Array.from({ length: entry.word.length }, (_, i) => cells.get(
        `${entry.r + (entry.dir === 'V' ? i : 0)},${entry.c + (entry.dir === 'H' ? i : 0)}`)!.letter).join('');
      assert.equal(actual, entry.word);
      assert.equal(game.clues.find(c => c.id === entry.id)!.answer, actual);
      assert.equal(normalizeAnswer(game.sourceTerms.find(t => t.code === entry.id)!.lemma_eu), actual);
    }
    assert.ok(validateGame(game).valid);
    assert.equal(new Set(game.board.entries.map(e=>normalizeAnswer(getClueParts(e,game.clueLang).main))).size,count);
  }
});

test('mismatched answers, clue text, source words and clue lengths are rejected', () => {
  const game = make('CORRESPONDENCE-BROKEN');
  for (const change of [
    (g: typeof game) => { g.clues[0].answer = 'BESTE'; },
    (g: typeof game) => { g.clues[0].clue = 'Beste kontzeptu bati dagokion pista.'; },
    (g: typeof game) => { g.clues[0].meta = { ...g.clues[0].meta, length: g.clues[0].answer.length + 1 }; },
    (g: typeof game) => { g.sourceTerms[0].lemma_eu = 'bestelakoa'; },
    (g: typeof game) => { g.solutions[g.clues[0].id] = 'BESTE'; },
  ]) {
    const broken = structuredClone(game); change(broken);
    assert.equal(validateGame(broken).valid, false);
  }
});

 test('quality search retains deterministic crossword layouts',()=>{assert.deepEqual(make('QUALITY',8).board,make('QUALITY',8).board);});
