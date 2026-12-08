import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { eligibleForDailySolution, eligibleForGame, gameplayRole, lexicalForms, lexicalMatch, uniqueGameConcepts } from '../src/data/gameLexicon';
import { allGroupIds, filterEligibleEntries } from '../src/data/oposikAdapter';
import { generateGame, gradeGame, countEligibleTerms } from '../src/engines/registry';
import { wordleDictionary } from '../src/engines/newGames';
import { isSingleItemCorrect } from '../src/utils/boardInteractions';
import type { GameConfig, GameInstance, GameType, OsasunEntry } from '../src/types/osasun';

const c = activityFixture();
const seed = c.entries[0];
function entry(code:string, lemma_eu:string, metadata:Record<string,unknown> = {}): OsasunEntry {
  return {...seed, code, lemma_eu, metadata, definition_eu:'Definizio berezia.', meaning_es:'Prueba'};
}
function config(gameType:GameType):GameConfig {
  return {gameType,seed:'QA02',title:'QA02',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:6,difficulty:'ertaina',clueLang:'eu',includePhrases:false,includedCodes:[],excludedCodes:[]};
}
test('publication and game eligibility are distinct; guess-only remains visible in dictionary and Wordle attempts',()=>{
  const guess=entry('TEST-GUESS','osaba',{wordle_role:'guess_only'});
  const held=entry('TEST-HOLD','abcde',{wordle_role:'hold'});
  const contextual=entry('OS-G14-077073FBCBC5AF8786','babarrun');
  const clinical=entry('TEST-CLINICAL','eztul',{wordle_role:'clinical_candidate'});
  const extended={...c,entries:[...c.entries,guess,held,contextual,clinical]};
  assert.equal(gameplayRole(guess),'guess_only'); assert.equal(gameplayRole(contextual),'contextual');
  assert.ok(filterEligibleEntries(extended).entries.some(e=>e.code===guess.code));
  for (const type of ['gurutzegrama','hitzkodea','hitz_loturak','hitz_multzoak','osasun_roskoa','osasun_espedientea'] as const) {
    const codes=filterEligibleEntries(extended,config(type)).entries.map(e=>e.code);
    assert.ok(!codes.includes(guess.code)&&!codes.includes(held.code)&&!codes.includes(contextual.code),type);
    assert.ok(codes.includes(clinical.code),type);
  }
  assert.equal(eligibleForGame(contextual,'hitzeraikuntza'),true);
  assert.ok(wordleDictionary(extended,5).includes('OSABA'));
  assert.ok(!wordleDictionary(extended,5).includes('ABCDE'));
  assert.equal(eligibleForDailySolution(guess,false),false);
  assert.equal(eligibleForDailySolution(held,false),false);
  assert.equal(eligibleForDailySolution(clinical,false),true);
  const target=c.dailyWordle!.entry_code;
  assert.throws(()=>generateGame({...c,entries:c.entries.map(e=>e.code===target?{...e,metadata:{wordle_role:'guess_only'}}:e)},config('hitz_ezkutua')));
});
test('forced included codes cannot bypass game policy or create an eligible count',()=>{
  const auxiliary=entry('TEST-ONLY','aurre',{wordle_role:'guess_only'});
  const cfg={...config('gurutzegrama'),includedCodes:[auxiliary.code],restrictToIncludedCodes:true};
  const data={...c,entries:[...c.entries,auxiliary]};
  assert.equal(countEligibleTerms(data,cfg),0);
  assert.throws(()=>generateGame(data,cfg));
});
test('variants are explicitly scoped by concept and preserve word boundaries and intrinsic final a',()=>{
  const a=entry('OS-C051','apositu'), b=entry('OS-C378','apositua'), l=entry('OS-S26C-0049','lotailua');
  assert.deepEqual(uniqueGameConcepts([a,b]).map(e=>e.code),[a.code]);
  assert.deepEqual(uniqueGameConcepts([b]).map(e=>e.code),[b.code]);
  assert.ok(lexicalMatch('  LOTAILU ',lexicalForms(l)));
  assert.ok(lexicalMatch('apositua',lexicalForms(a)));
  assert.ok(!lexicalMatch('ligamentu',lexicalForms(l)));
  assert.ok(!lexicalMatch('gorreria',['gortasun']));
  assert.ok(!lexicalMatch('bortxaketa',['bortxatu']));
  assert.ok(!lexicalMatch('famili',['familia']));
  assert.ok(!lexicalMatch('osa sun',['osasun']));
  assert.ok(!lexicalMatch('odolpresioa',['odol-presioa']));
  assert.ok(lexicalMatch(' ODOL\u2011PRESIOA ',['odol-presioa']));
  assert.deepEqual(lexicalForms(entry('OTHER','lotailua')),['lotailua']);
});
test('Rosco and dossier use exactly the same live feedback and final grading',()=>{
  const rosco={board:{kind:'osasun_roskoa',slots:[{letter:'L',answer:'LOTAILUA',original:'lotailua',acceptedForms:['lotailua','lotailu']}]},gameType:'osasun_roskoa'} as unknown as GameInstance;
  const dossier={board:{kind:'osasun_espedientea',tasks:[{id:'D',answer:'odol-presioa',acceptableAnswers:['odol-presioa']}]},gameType:'osasun_espedientea'} as unknown as GameInstance;
  for(const [game,id,yes,no] of [[rosco,'L','lotailu','ligamentu'],[dossier,'D','ODOL-PRESIOA','odolpresioa']] as const){
    assert.ok(isSingleItemCorrect(game,id,yes));
    assert.equal(gradeGame(game,{[id]:yes}).scorePct,100);
    assert.ok(!isSingleItemCorrect(game,id,no));
    assert.equal(gradeGame(game,{[id]:no}).scorePct,0);
  }
  const old={...rosco,board:{kind:'osasun_roskoa',slots:[{letter:'L',answer:'LOTAILUA'}]}} as unknown as GameInstance;
  assert.ok(isSingleItemCorrect(old,'L','lotailua'));assert.ok(!isSingleItemCorrect(old,'L','lotailu'));
});
