import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame, gradeGame, validateGame } from '../src/engines/registry';
import { unlockedSecretLetters,canEditExpression } from '../src/utils/boardInteractions';
import { computeHintPatch } from '../src/utils/gameFeel';
import type { GameType, GameConfig } from '../src/types/osasun';
const c=activityFixture();
const config=(gameType:GameType,count=6):GameConfig=>({gameType,seed:'QA04',title:'QA04',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:count,difficulty:'ertaina',clueLang:'eu',includePhrases:gameType==='hitzeraikuntza',excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true});
test('secret code only unlocks letters from correct complete rows',()=>{
 const game=generateGame(c,config('hitzkodea'));
 if(game.board.kind!=='hitzkodea')throw Error('wrong board');
 const b=game.board,r=b.rows[0];
 const wrong=r.word.slice(0,r.extractIndex+1)+(r.extractIndex===r.word.length-1?'X':'');
 const partial=r.word.slice(0,-1);
 assert.ok(unlockedSecretLetters(b,{}).every(x=>!x));
 assert.equal(unlockedSecretLetters(b,{[r.code]:partial})[0],'');
 assert.equal(unlockedSecretLetters(b,{[r.code]:r.word+'X'})[0],'');
 assert.equal(unlockedSecretLetters(b,{[r.code]:r.word})[0],r.extractedLetter);
 assert.equal(unlockedSecretLetters(b,game.solutions).join(''),b.targetWord);
 assert.equal(unlockedSecretLetters(b,{},true).join(''),b.targetWord);
 const broken=structuredClone(game);if(broken.board.kind==='hitzkodea')broken.board.rows[0].extractedLetter='?';
 assert.equal(validateGame(broken).valid,false);
});
test('completed expressions cannot be edited or receive pieces',()=>{
 const game=generateGame(c,config('hitzeraikuntza',4));
 if(game.board.kind!=='hitzeraikuntza')throw Error('wrong board');
 const e=game.board.expressions[0];
 assert.ok(canEditExpression(game,{},e.id));
 assert.ok(!canEditExpression(game,{[e.id]:e.original},e.id));
 assert.ok(!canEditExpression(game,{},e.id,true));
 assert.ok(canEditExpression(game,{[e.id]:'ERROREA'},e.id));
});
test('domino difficulty supports longer chains without silently shortening the requested round',()=>{
 for(const count of [6,10,16]){
  const game=generateGame(c,config('hitz_loturak',count));
  if(game.board.kind!=='hitz_loturak')throw Error('wrong board');
  assert.equal(game.board.tiles.length,count);
  assert.equal(new Set(game.board.tiles.map(t=>t.term.toUpperCase())).size,count);
  assert.equal(gradeGame(game,game.solutions).scorePct,100);
  assert.ok(validateGame(game).valid);
 }
 assert.throws(()=>generateGame({...c,entries:c.entries.slice(0,2)},config('hitz_loturak',16)));
});
test('Rosco hints respect accepted forms, including documented article variations',()=>{
 const game=generateGame(c,config('osasun_roskoa',8));
 if(game.board.kind!=='osasun_roskoa')throw Error('wrong board');
 const slot=game.board.slots[0];
 slot.acceptedForms=[slot.original,slot.original+'a'];
 const answers={...game.solutions,[slot.letter]:slot.original+'a'};
 assert.equal(gradeGame(game,answers).scorePct,100);
 assert.equal(computeHintPatch(game,answers),null);
});
