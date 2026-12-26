import test from 'node:test';
import assert from 'node:assert/strict';
import type {CorpusSnapshot,GameConfig,OsasunEntry} from '../src/types/osasun';
import {allGroupIds,createEmptyCorpus,filterEligibleEntries} from '../src/data/oposikAdapter';
import {applyRelease as previous} from '../src/data/lexicon/release';
import {applyRelease} from '../src/data/lexicon/review';
import {eligibleSolution} from '../src/data/lexicon/core';
import {dailyCorpus} from '../src/data/lexicon/origin';
import {generateGame,validateGame} from '../src/engines/registry';
import {gradeNewGame,reviewedPairPool,wordleDictionary} from '../src/engines/newGames';
import {isValidDefinitionClue,normalizeAnswer} from '../src/engines/prng';
import {createChallengeSpec,restoreChallengeGame} from '../src/utils/challengeLink';
import {practiceEligible} from '../src/data/training';
import expressions from '../src/data/lexicon/expressions.json';
import edits from '../src/data/lexicon/pairEdits.json';
import holds from '../src/data/lexicon/pairHolds.json';
import words from '../src/data/lexicon/wordReviews.json';
import references from '../src/data/lexicon/reference.json';
import {activityFixture} from './activityFixture';

const settings:GameConfig={gameType:'hitz_loturak',title:'Loturak',seed:'links-test-12',wordCount:6,
  selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],includedCodes:[],excludedCodes:[],
  includePhrases:true,clueLang:'es',difficulty:'ertaina',allowProvisionalSpecialties:true};
const clinicalNote='Do not use this note in play.';
function fixture():CorpusSnapshot{
  const ids=new Set(['OS-C023',...expressions.map(row=>row[3])]);
  const entries=new Map<string,OsasunEntry>();
  for(const code of ids)entries.set(code,{code,lemma_eu:'jatorria',meaning_es:'origen',definition_eu:'Jatorrizko forma.',
    category_general:'Test',entry_type:'term',status:'published',editorial_state:'reviewed'});
  for(const [code,lemma_eu,meaning_es,flag,,,,,,,definition] of words){
    entries.set(code,{code,lemma_eu,meaning_es,definition_eu:definition||clinicalNote,category_general:'Test',
      entry_type:'term',status:'published',editorial_state:'reviewed',
      metadata:flag?{publication_authorized:flag==='true'}:{}});
  }
  return {...createEmptyCorpus(),entries:[...entries.values()]};
}

test('complete linguistic edition, no omissions, leaked cues or double counting',()=>{
  const raw=fixture(),before=previous(raw);
  const old=structuredClone(before);
  const edition=applyRelease(raw);
  assert.deepEqual(before,old);
  assert.equal(applyRelease(edition),edition);
  assert.equal(applyRelease(before),edition);
  assert.deepEqual(new Set(words.map(([code])=>code)),new Set(references));
  assert.equal(words.length,798);
  assert.equal(edits.length,665);
  assert.equal(holds.length,40);
  assert.equal(edition.entries.length,before.entries.length+5);
  const pool=reviewedPairPool(edition,settings);
  const byUse=(s:string)=>pool.filter(e=>e.metadata?.reviewUse===s);
  assert.deepEqual(['expression','pair','term','new'].map(k=>byUse(k).length),[4300,604,130,5]);
  assert.equal(new Set(pool.map(e=>e.code)).size,5039);
  const allExpressions=edition.entries.filter(e=>e.metadata?.expression);
  assert.equal(new Set(allExpressions.map(e=>normalizeAnswer(e.lemma_eu))).size,4340);
  assert.equal(new Set(allExpressions.map(e=>normalizeAnswer(e.meaning_es))).size,4340);
  for(const e of pool){
    assert.ok(isValidDefinitionClue({clue:String(e.metadata?.translationCue||e.meaning_es)},e.lemma_eu,'es'),e.code);
    assert.ok(!eligibleSolution(e));
  }
  const ordinary=new Set(filterEligibleEntries(edition).entries.map(e=>e.code));
  for(const e of edition.entries.filter(e=>e.metadata?.reviewHold||e.metadata?.reviewUse==='pair')){
    assert.ok(!ordinary.has(e.code)&&!practiceEligible(e));
  }
  for(const e of byUse('pair'))assert.equal(e.metadata?.publication_authorized,false);
  for(const e of [...byUse('new'),...byUse('term')])assert.ok(ordinary.has(e.code));
  assert.equal(edition.entries.filter(e=>e.metadata?.reviewHold).length,104);
  assert.deepEqual(wordleDictionary(edition,5),wordleDictionary(before,5));
});

test('translation rounds contain only the chosen senses and respect exclusions and review changes',()=>{
  const raw=fixture();
  const candidates=words.filter(w=>w[7]==='term').map(w=>raw.entries.find(e=>e.code===w[0])!);
  candidates[0].metadata={publication_authorized:false};
  candidates[1].lemma_eu='Aldaketa';
  candidates[2].status='draft';
  candidates[3].editorial_state='blocked';
  candidates[4].definition_eu='Beste definizio bat.';
  const edition=applyRelease(raw);
  const pool=reviewedPairPool(edition,settings);
  assert.equal(pool.length,5034);
  const pairs=pool.filter(e=>e.metadata?.reviewUse==='pair');
  const includedCodes=pairs.slice(0,12).map(e=>e.code);
  const game=generateGame(edition,{...settings,restrictToIncludedCodes:true,includedCodes,excludedCodes:includedCodes.slice(0,3)});
  assert.ok(validateGame(game).valid);
  assert.ok(game.clues.every(e=>includedCodes.slice(3).includes(e.sourceCode)));
  assert.equal(gradeNewGame(game,game.solutions).scorePct,100);
  assert.ok(!JSON.stringify(game).includes(clinicalNote));
  assert.equal(new Set(game.clues.map(c=>c.clue)).size,6);
  assert.equal(new Set(game.clues.map(c=>c.original)).size,6);
  assert.throws(()=>generateGame(edition,{...settings,restrictToIncludedCodes:true,includedCodes:includedCodes.slice(0,3)}));
});

test('previous challenge links and the frozen daily edition survive the upgrade',async()=>{
  const raw=activityFixture();
  raw.sourceMode='oposik';
  const extra=fixture().entries.filter(e=>!raw.entries.some(x=>x.code===e.code));
  raw.entries.push(...extra);
  const before=previous(raw),current=applyRelease(raw);
  assert.deepEqual(dailyCorpus(current),before);
  const daily:GameConfig={...settings,gameType:'hitz_ezkutua',clueLang:'eu',includePhrases:false};
  assert.deepEqual(generateGame(current,daily).board,generateGame(before,daily).board);
  for(const edition of [raw,before,current]){
    const game=generateGame(edition,settings);
    const spec=await createChallengeSpec(game,edition);
    const restored=await restoreChallengeGame(current,spec);
    assert.deepEqual(restored.board,game.board);
    assert.deepEqual(restored.solutions,game.solutions);
    assert.deepEqual(restored.clues,game.clues);
  }
});
