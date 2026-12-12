import test from 'node:test';
import assert from 'node:assert/strict';
import { harreraFixture } from './harreraFixture';
import { buildDictionaryResources } from '../src/data/dictionaryResources';
import { parseKontsultaScenario } from '../src/data/activityRecords';
import { resolveStudyScopes } from '../src/data/oposikAdapter';
import { searchLexiko } from '../src/data/lexikoCore';
import { countNewGameEligible } from '../src/engines/newGames';
import { generateGame, validateGame, gradeGame } from '../src/engines/registry';
import type { GameConfig } from '../src/types/osasun';
const config=(scope='all',includedCodes:string[]=[]):GameConfig=>({gameType:'kontsulta',seed:'TEST-HARRERA',title:'Test',...resolveStudyScopes([scope]),wordCount:6,difficulty:'ertaina',includePhrases:false,clueLang:'eu',excludedCodes:[],includedCodes,restrictToIncludedCodes:includedCodes.length>0});
test('dictionary reuses 37 synthetic examples and 8 collocations; explicit secondary only, no duplicate record',()=>{
  const corpus=harreraFixture(),r=buildDictionaryResources(corpus);
  const first=r.get('TEST-HARRERA-01')!,second=r.get('TEST-HARRERA-02')!;
  const ex=[...r.values()].flatMap(x=>x.examples).filter(x=>/^TEST-example-\d+$/.test(x.item.id)&&Number(x.item.id.split('-').at(-1))<=37);
  const coll=[...r.values()].flatMap(x=>x.collocations);
  assert.equal(new Set(ex.map(x=>x.item.id)).size,37);
  assert.equal(ex.length,38);
  assert.equal(coll.length,8);
  assert.equal(second.examples.filter(x=>x.item.id==='TEST-example-1').length,1);
  assert.equal(second.examples.find(x=>x.item.id==='TEST-example-1')?.related,true);
  assert.equal(first.examples.find(x=>x.item.id==='TEST-example-1')?.related,false);
  assert.ok(first.examples.some(x=>x.item.id==='TEST-NO-SECONDARY'));
  assert.ok(!second.examples.some(x=>x.item.id==='TEST-NO-SECONDARY'));
  assert.ok(corpus.items.filter(x=>x.id==='TEST-example-1').length===1);
});
test('dictionary excludes draft, unreviewed, denied, context and unresolved senses; source evidence is public and item-specific',()=>{
  const r=buildDictionaryResources(harreraFixture());
  const all=[...r.values()].flatMap(x=>x.examples);
  for(const id of ['TEST-DRAFT-ITEM','TEST-UNREVIEWED','TEST-DENIED','TEST-CONTEXT','TEST-INVALID-SENSE'])assert.ok(!all.some(x=>x.item.id===id),id);
  assert.deepEqual(r.get('TEST-HARRERA-01')!.examples.find(x=>x.item.id==='TEST-example-1')!.sources,[{title:'Fuente sintética',locus:'PDF 1 · Test',url:'https://example.invalid/'}]);
});
test('all 12 synthetic scenarios parse and enter only their area, drafts and unchecked never enter',()=>{
  const c=harreraFixture();
  assert.equal(c.consultations!.filter(parseKontsultaScenario).length,12);
  for(const scope of ['all','sp:comunicacion_clinica','area_gestion'])assert.equal(countNewGameEligible(c,config(scope)),12,scope);
  for(const scope of ['sp:cardiologia','sp:pediatria','area_pediatria'])assert.equal(countNewGameEligible(c,config(scope)),0,scope);
});
test('each of 12 linked entries launches its own valid scenario, grades, and returns by exact code',()=>{
  const c=harreraFixture(),r=buildDictionaryResources(c);
  for(let i=1;i<=12;i++){
    const code='TEST-HARRERA-'+String(i).padStart(2,'0');
    assert.equal(r.get(code)?.consultations,1);
    const game=generateGame(c,config('all',[code]));
    if(game.board.kind!=='kontsulta')throw Error('wrong board');
    assert.equal(game.board.cards.length,1);
    assert.equal(game.board.cards[0].scenarioCode,'TEST-SCENARIO-'+i);
    assert.equal(validateGame(game).valid,true);
    assert.equal(gradeGame(game,{[game.board.cards[0].id]:game.board.cards[0].answer}).scorePct,100);
    assert.deepEqual(searchLexiko(c,{entryCode:code}).items.map(x=>x.entry.code),[code]);
  }
  const excluded=buildDictionaryResources(c,['TEST-HARRERA-01']);
  assert.equal(excluded.get('TEST-HARRERA-01')?.consultations,0);
});

test('Kontsulta quick rounds include all 12 approved cases without duplicates and preserve filters',()=>{ 
  const c=harreraFixture();
  for(const scope of ['all','sp:comunicacion_clinica','area_gestion']){
    const game=generateGame(c,{...config(scope),wordCount:12});
    if(game.board.kind!=='kontsulta')throw Error('wrong board');
    assert.equal(game.board.cards.length,12);
    assert.equal(new Set(game.board.cards.map(card=>card.id)).size,12);
    assert.equal(validateGame(game).valid,true);
    assert.equal(gradeGame(game,Object.fromEntries(game.board.cards.map(card=>[card.id,card.answer]))).scorePct,100);
  }
  assert.throws(()=>generateGame(c,{...config('sp:pediatria'),wordCount:12}));
  const short=generateGame(c,{...config(),wordCount:3});
  assert.equal(short.board.kind==='kontsulta'&&short.board.cards.length,3);
});

import { quickGameCount } from '../src/utils/learningNavigation';

test('Kontsulta free practice exposes the full bank while short rounds and dictionary restrictions still apply',()=>{
  const c=harreraFixture();
  const base=c.consultations!.filter(parseKontsultaScenario);
  c.consultations=Array.from({length:49},(_,i)=>({...base[i%base.length],code:'case-'+i}));
  const wordCount=quickGameCount('kontsulta',c.consultations);
  assert.equal(wordCount,49);
  const game=generateGame(c,{...config(),wordCount});
  if(game.board.kind!=='kontsulta')throw Error('wrong board');
  assert.equal(new Set(game.board.cards.map(x=>x.scenarioCode)).size,49);
  assert.equal(validateGame(game).valid,true);
  const scoped=generateGame(c,{...config('all',['TEST-HARRERA-01']),wordCount});
  assert.equal(scoped.board.kind==='kontsulta'&&scoped.board.cards.length,5);
  const short=generateGame(c,{...config(),wordCount:3});
  assert.equal(short.board.kind==='kontsulta'&&short.board.cards.length,3);
});
