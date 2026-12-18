import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { allGroupIds } from '../src/data/oposikAdapter';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';
import { generateGame, gradeGame, validateGame } from '../src/engines/registry';
import { restorePhraseSelections, restoreMazeTrail, evaluateConnectionsGuess } from '../src/utils/boardInteractions';
import { normalizeAnswer } from '../src/engines/prng';
import { assembleExpressionFragments } from '../src/engines/phase2Engines';
import { computeHintPatch } from '../src/utils/gameFeel';
import type { GameType } from '../src/types/osasun';

const corpus = activityFixture();
function make(type: GameType, seed = 'MOBILE-AUDIT') {
  const meta = getGameMeta(type);
  return generateGame(corpus, { gameType: type, seed, title: '', selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [],
    wordCount: meta.defaultCount, difficulty: 'ertaina', clueLang: 'eu', includePhrases: meta.supportsPhrases,
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true });
}

test('all remaining public games agree on board solutions, grading and completed hints across seeds', () => {
  for (const meta of GAME_CATALOG.filter(m => m.id !== 'gurutzegrama')) for (let seed = 0; seed < 8; seed++) {
    const game = make(meta.id, `REMAINING-${seed}`);
    assert.ok(validateGame(game).valid, meta.id);
    assert.equal(gradeGame(game, game.solutions).scorePct, 100, meta.id);
    assert.equal(computeHintPatch(game, game.solutions), null, meta.id);
    const corrupted = structuredClone(game);
    corrupted.solutions[Object.keys(corrupted.solutions)[0]] = 'WRONG';
    assert.equal(validateGame(corrupted).valid, false, `${meta.id}: inconsistent answer key must be rejected`);
    if (['hexahitz', 'osasunmetro', 'hitzkodea', 'hitzeraikuntza', 'osasun_roskoa', 'osasun_espedientea'].includes(meta.id)) {
      const badClue = structuredClone(game); badClue.clues[0].answer = 'WRONG';
      assert.equal(validateGame(badClue).valid, false, `${meta.id}: clue answer must match board`);
    }
  }
});

test('piece-bank recovery preserves partial and wrong compositions without duplicating used fragments', () => {
  const game = make('hitzeraikuntza'); assert.equal(game.board.kind, 'hitzeraikuntza');
  const board = game.board, expression = board.expressions[0];
  const own = board.pool.filter(f => f.expressionId === expression.id).sort((a, b) => a.position - b.position);
  const partial = { [expression.id]: assembleExpressionFragments([own[0].text], expression.separator) };
  assert.deepEqual(restorePhraseSelections(board, partial)[expression.id], [own[0].id]);
  const reverse = own.slice().reverse();
  const wrong = { [expression.id]: assembleExpressionFragments(reverse.map(f => f.text), expression.separator) };
  const saved = { [expression.id]: reverse.map(f => f.id) };
  assert.deepEqual(restorePhraseSelections(board, wrong, saved)[expression.id], saved[expression.id]);
  const restored = restorePhraseSelections(board, game.solutions);
  const ids = Object.values(restored).flat();
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, board.pool.length);
  assert.deepEqual(restorePhraseSelections(board, { [expression.id]: 'other text' }, saved)[expression.id], []);
});

test('restored maze counter and step order agree with saved selections and removals', () => {
  const game = make('hitzlabirintoa'); assert.equal(game.board.kind, 'hitzlabirintoa');
  const selected = Object.keys(game.solutions).slice(0, 3);
  const answers = Object.fromEntries(selected.map(key => [key, '1']));
  const order = [selected[2], selected[0], selected[1]];
  assert.deepEqual(restoreMazeTrail(game.board, answers, order), order);
  delete answers[selected[0]];
  assert.deepEqual(restoreMazeTrail(game.board, answers, order), [selected[2], selected[1]]);
});

test('connections reject duplicate guesses and tiles assigned to inconsistent groups', () => {
  const game = make('hitz_multzoak'); assert.equal(game.board.kind, 'hitz_multzoak');
  const code = game.board.tiles[0].code;
  assert.equal(evaluateConnectionsGuess(game.board, [code, code, code, code]).matchedGroup, null);
  game.board.tiles[0].groupId = 'MISSING';
  assert.equal(validateGame(game).valid, false);
});


test('connections distinguish visible lemmas, including entries with different codes', () => {
  for (let seed = 0; seed < 20; seed++) {
    const game = make('hitz_multzoak', 'UNIQUE-' + seed);
    if (game.board.kind !== 'hitz_multzoak') throw Error('wrong board');
    assert.equal(new Set(game.board.tiles.map(t => normalizeAnswer(t.label))).size, 16);
    const original = game.board.tiles[0], duplicate = game.board.tiles[1];
    const group = game.board.groups.find(g => g.id === duplicate.groupId)!;
    group.terms.find(t => t.code === duplicate.code)!.lemma_eu = original.label;
    duplicate.label = original.label;
    assert.equal(validateGame(game).valid, false);
  }
});

test('Four-word crosswords have exactly two entries per direction and four-letter wheels change with the seed',()=>{
  const wheels=new Set<string>();
  const build=(gameType:'osasun_roskoa'|'gurutzegrama',seed:string)=>generateGame(corpus,{
    gameType,seed,title:'',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],
    difficulty:'ertaina',clueLang:'eu',wordCount:gameType==='osasun_roskoa'?12:4,
    includePhrases:false,excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true,
  });
  assert.ok(getGameMeta('gurutzegrama').countOptions.includes(4));
  for(let n=0;n<40;n++){
    const seed='FOUR-'+n;
    const cross=build('gurutzegrama',seed);
    assert.equal(cross.board.kind,'gurutzegrama');
    assert.equal(cross.board.entries.length,4);
    assert.equal(cross.board.entries.filter(e=>e.dir==='H').length,2);
    assert.ok(validateGame(cross).valid);
    const wheel=build('osasun_roskoa',seed);
    assert.equal(wheel.board.kind,'osasun_roskoa');
    assert.equal(wheel.board.slots.length,4);
    assert.equal(new Set(wheel.board.slots.map(s=>s.answer)).size,4);
    assert.equal(new Set(wheel.board.slots.map(s=>s.letter)).size,4);
    assert.deepEqual(wheel.board,build('osasun_roskoa',seed).board);
    assert.ok(validateGame(wheel).valid);
    wheels.add(wheel.board.slots.map(s=>s.letter).join(''));
  }
  assert.ok(wheels.size>30);
});
