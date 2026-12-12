import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { GAME_CATALOG } from '../src/i18n/translations';
import { generateGame, gradeGame } from '../src/engines/registry';
import { quickGameCount } from '../src/utils/learningNavigation';
import { affectedCodes } from '../src/storage/reviewEvidence';
import { defaultPlayerProgress, recordCompletedGame } from '../src/storage/playerProgress';
import { recordGameReviewInSrs, evaluateSpacedReview } from '../src/storage/spacedRepetition';

test('same-day and early practice cannot replace spaced recall',()=>{
  const review = (todayStr:string) => ({todayStr,hintsUsed:0});
  let state=recordGameReviewInSrs({},['a','b'],review('2026-12-01'));
  for(let i=0;i<4;i++) state=recordGameReviewInSrs(state,['a','b'],review('2026-12-01'));
  assert.equal(state.a.box,1);
  assert.equal(state.b.successCount,1);
  state=recordGameReviewInSrs(state,['a','b'],{todayStr:'2026-12-02',hintsUsed:1,assistedCodes:['a']});
  assert.equal(state.a.lapseCount,1);
  assert.equal(state.a.successCount,1);
  assert.equal(state.b.lapseCount,0);
  assert.equal(state.b.box,2);
  assert.equal(recordGameReviewInSrs(state,['b'],review('2026-12-03')).b,state.b);
  assert.equal(recordGameReviewInSrs(state,['b'],{...review('2026-12-05'),recognitionOnly:true}).b,state.b);
  for(const day of ['2026-12-05','2026-12-12']) state=recordGameReviewInSrs(state,['b'],review(day));
  assert.equal(state.b.box,4);
  const words=[{code:'b',lemma_eu:'odol',definition_eu:'',meaning_es:'sangre',specialty:'',timesSolved:4,lastSeenDate:'2026-12-12',difficult:false}];
  assert.equal(evaluateSpacedReview(state,words,'2026-12-12').masteredCount,1);
  const legacy={b:{...state.b,verifiedSpacing:undefined}};
  assert.equal(evaluateSpacedReview(legacy,words,'2026-12-12').masteredCount,0);
  assert.equal(legacy.b.successCount,4);
});

for (const {id} of GAME_CATALOG) test(id+' · grading, help and duplicate completion',()=>{
  const corpus=['kontsulta','hitz_ezkutua'].includes(id)?activityFixture():buildDemoCorpus();
  const game=generateGame(corpus,{gameType:id,seed:'KOR-TEST',title:'Practice',selectedGroupIds:allGroupIds(),
    selectedSpecialtyCodes:[],wordCount:id==='kontsulta'?3:quickGameCount(id),difficulty:'ertaina',
    includePhrases:id==='hitzeraikuntza',clueLang:'eu',excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true});
  assert.equal(gradeGame(game,game.solutions).scorePct,100);
  assert.ok(gradeGame(game,{}).scorePct<100);
  const params={gameId:game.id,gameType:id,difficulty:game.difficulty,hintsUsed:0,isDaily:id==='hitz_ezkutua',elapsedSec:30};
  const clean=recordCompletedGame(defaultPlayerProgress(),params);
  assert.ok(recordCompletedGame(defaultPlayerProgress(),{...params,hintsUsed:1}).pointsAwarded<clean.pointsAwarded);
  assert.equal(recordCompletedGame(clean.next,params).pointsAwarded,0);
  assert.deepEqual(affectedCodes(game,'*'),game.sourceTerms.map(t=>t.code));
  if(game.board.kind==='gurutzegrama') assert.deepEqual(affectedCodes(game,game.board.entries[0].id),[game.board.entries[0].id]);
  if(game.board.kind==='osasun_roskoa') assert.deepEqual(affectedCodes(game,game.board.slots[0].letter),[game.board.slots[0].code]);
  if(game.board.kind==='kontsulta') {
    assert.ok(game.board.cards.length<=3);
    assert.deepEqual(affectedCodes(game,game.board.cards[0].id),game.board.cards[0].entryCodes);
  }
});
