import test from 'node:test';
import assert from 'node:assert/strict';
import {allGroupIds,createEmptyCorpus,filterEligibleEntries} from '../src/data/oposikAdapter';
import {applyRelease} from '../src/data/lexicon/release';
import {eligibleSolution,linkImage} from '../src/data/lexicon/core';
import {studyOptions} from '../src/data/lexicon/origin';
import {variants} from '../src/data/lexicon/answers';
import expressions from '../src/data/lexicon/expressions.json';
import terms from '../src/data/lexicon/terms.json';
import fixes from '../src/data/lexicon/clues.json';
import daily from '../src/data/lexicon/daily.json';
import verbs from '../src/data/lexicon/verbs.json';
import {buildDemoCorpus} from '../src/data/demoCorpus';
import {generateGame} from '../src/engines/registry';
import {createChallengeSpec,restoreChallengeGame} from '../src/utils/challengeLink';
import {searchLexiko} from '../src/data/lexikoCore';

const entry=(code:string,lemma_eu:string,definition_eu='Testua')=>({
  code,lemma_eu,definition_eu,meaning_es:'Prueba',entry_type:'term',editorial_state:'reviewed',
  status:'published',area:'ZELADOREAK',category_general:'Test'
});
const clean=(s:string)=>s.toLowerCase().replace(/[^a-z]/g,'');
test('the supplement is bilingual, linked and confined to study',()=>{
  assert.equal(terms.length,20);
  assert.equal(expressions.length,4340);
  assert.equal(new Set(expressions.map(x=>clean(x[1]))).size,4340);
  assert.equal(new Set(expressions.map(x=>x[2].toLowerCase())).size,4340);
  const anchors=[...new Set([...terms,...expressions].map(x=>x[3]))];
  const raw={...createEmptyCorpus(),entries:anchors.map(code=>entry(code,'jatorria'))};
  const edition=applyRelease(raw);
  assert.equal(edition.entries.length,anchors.length+4360);
  assert.equal(new Set(edition.entries.map(x=>x.code)).size,edition.entries.length);
  assert.equal(applyRelease(edition),edition);
  assert.equal(raw.entries.length,anchors.length);
  assert.equal(searchLexiko(edition).total,edition.entries.length);
  assert.equal(filterEligibleEntries(edition).entries.some(e=>e.metadata?.supplement),false);
  assert.ok(filterEligibleEntries(edition,studyOptions(edition)).entries.some(e=>e.lemma_eu==='hitzordua hartu'));
  assert.ok(edition.entries.every(e=>e.definition_eu.trim()&&e.meaning_es.trim()&&e.lemma_eu.trim()));
  const pairs=new Map(edition.entries.map(e=>[e.code,e]));
  assert.equal(linkImage('diafragma',pairs)?.meaning_es,'diafragma respiratorio');
  assert.equal(linkImage('odola',pairs)?.lemma_eu,'odol');
});
test('correct only matched versions and keep the original snapshot',()=>{
  const raw={...createEmptyCorpus(),entries:[entry('OS-C023','hitzordu'),...fixes.map(([code,lemma,before])=>entry(code,lemma,before))]};
  const snapshot=structuredClone(raw);
  const edition=applyRelease(raw);
  assert.deepEqual(raw,snapshot);
  assert.equal(fixes.length,71);
  for(const [code,lemma,,after] of fixes){
    assert.equal(edition.entries.find(e=>e.code===code)?.definition_eu,after);
    assert.ok(after&&!clean(after).includes(clean(lemma)));
  }
  assert.equal(verbs.length,112);
  assert.ok(variants({code:'OS-G14-E054EFBC76D015D43F',lemma_eu:'eskutur'}).includes('eskumutur'));
  assert.deepEqual(variants({code:'OS-C361',lemma_eu:'baba'}),[]);
});
test('solution selection fails closed on a changed role, owner or veto',()=>{
  const [code,word]=daily[0];
  const metadata={wordle_role:'clinical_candidate',wordle_candidate_owner_approved:true,publication_authorized:'true'};
  const e={...entry(code,word),metadata};
  assert.ok(eligibleSolution(e));
  for(const override of [{wordle_role:'hold'},{wordle_role:'guess_only'},{daily_solution_approved:'false'},
      {wordle_candidate_owner_approved:false},{publication_authorized:'false'}])
    assert.equal(eligibleSolution({...e,metadata:{...metadata,...override}}),false);
  assert.equal(eligibleSolution({...e,definition_eu:word}),false);
});
test('links created before the expansion reproduce the same board or fail integrity checks',async()=>{
  const raw=buildDemoCorpus();
  raw.sourceMode='oposik';
  raw.entries.push(entry('OS-C023','hitzordu'));
  const config={gameType:'gurutzegrama' as const,seed:'SHARE-INTEGRITY-08',title:'Original',selectedGroupIds:allGroupIds(),
    selectedSpecialtyCodes:[],wordCount:8,difficulty:'ertaina' as const,includePhrases:false,clueLang:'eu' as const,
    excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true};
  const game=generateGame(raw,config);
  const spec=await createChallengeSpec(game,raw);
  const edition=applyRelease(raw);
  assert.notEqual(raw,edition);
  assert.deepEqual((await restoreChallengeGame(edition,spec)).board,game.board);
  await assert.rejects(restoreChallengeGame(edition,{...spec,boardHash:'0'.repeat(64)}));
});
