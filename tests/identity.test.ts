import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {EguneroHomeCard} from '../src/components/EguneroHomeCard';
import {SectionHeading} from '../src/components/ui/SectionHeading';
import {ProgressView} from '../src/components/ProgressView';
import {Training} from '../src/components/Training';
import {readEguneroHistory} from '../src/storage/egunero';
import {defaultPlayerProgress, loadPlayerProgress} from '../src/storage/playerProgress';
import {buildDemoCorpus} from '../src/data/demoCorpus';
import {StudentDictionaryView} from '../src/components/StudentDictionaryView';

const noop=()=>{};
test('The daily challenge reads as an activity and carries the four original tiles and five activities',()=>{
  const snapshot=readEguneroHistory('2026-12-14');
  for(const lang of ['eu','es'] as const){
    const html=render(createElement(EguneroHomeCard,{lang,snapshot,onStart:noop}));
    assert.match(html,lang==='eu'?/Eguneko erronka <span>Egunero<\/span>/:/Reto diario <span>Egunero<\/span>/);
    assert.match(html,lang==='eu'?/Astelehena, abenduak 14/:/lunes, 14 de diciembre/);
    assert.equal(html.match(/<b[ >]/g)?.length,4);
    assert.equal(html.match(/<li /g)?.length,5);
    assert.match(html,/heart-organ\.svg/);
    assert.doesNotMatch(html,/egunero\.webp/);
  }
});

test('Section headers preserve context and give icon-only navigation a name',()=>{
  for(const section of ['atlas','catalog','dictionary','visual','studio','progress'] as const){
    const html=render(createElement(SectionHeading,{section,title:'Destino',onBack:noop,backLabel:'Volver'}));
    assert.match(html,/<h1[^>]*>Destino<\/h1>/);
    assert.match(html,/aria-label="Volver"/);
    assert.match(html,/class="topic-tile" aria-hidden="true"/);
  }
  const dict=render(createElement(StudentDictionaryView,{lang:'es',corpus:buildDemoCorpus(),savedCodes:[],
    onToggleSaved:noop,onPracticeSpecialty:noop,onOpenVisual:noop}));
  assert.match(dict,/data-testid="dictionary-visual"[^>]*aria-label="Diccionario visual"/);
});

test('Both entry points to progress expose just one area at a time and preserve settings',()=>{
  for(const initialArea of ['week','words'] as const){
    const html=render(createElement(ProgressView,{lang:'es',initialArea,progress:defaultPlayerProgress(),
      discoveredWords:[],onToggleReduceMotion:noop,onStartDailyChallenge:noop,onPracticeDiscoveredWords:noop,onToggleWordDifficult:noop}));
    for(const id of ['week','words','collection','settings']){
      const active=initialArea===id;
      assert.ok(html.includes('aria-pressed="'+active+'" aria-controls="progress-'+id+'"'));
      assert.equal(html.includes('id="progress-'+id+'" hidden=""'),!active);
    }
    assert.doesNotMatch(html,/sonido|soundEnabled/i);
  }
});

test('Saved games survive removal of the old effects preference',()=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'window');
  try {
    const data=JSON.stringify({...defaultPlayerProgress(),soundEnabled:true,totalPoints:346,solvedGameIds:['yesterday']});
    Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:()=>data}}});
    const result=loadPlayerProgress();
    assert.equal('soundEnabled' in result,false);
    assert.equal(result.totalPoints,346);
    assert.deepEqual(result.solvedGameIds,['yesterday']);
  }finally{
    if(prior)Object.defineProperty(globalThis,'window',prior);
    else Reflect.deleteProperty(globalThis,'window');
  }
});

test('Recall starts with a clue, progress and optional help, without giving away the answer',()=>{
  const corpus=buildDemoCorpus();
  const entry={...corpus.entries[0],lemma_eu:'ezkutatuta',meaning_es:'oculto',definition_eu:'Pista euskaraz'};
  const html=render(createElement(Training,{corpus,lang:'es',session:null,selection:[entry],onReview:noop}));
  assert.match(html,/Pista euskaraz/);
  assert.match(html,/data-state="current"/);
  assert.match(html,/>Pista<\/button>/);
  assert.doesNotMatch(html,/oculto|ezkutatuta/);
});

test('A matching Spanish translation cannot reveal the answer in dictionary practice',()=>{
  const corpus=buildDemoCorpus();
  const entry={...corpus.entries[0],lemma_eu:'alergia',meaning_es:'Alergia',definition_eu:'Definizioa'};
  const html=render(createElement(Training,{corpus,lang:'es',session:null,selection:[entry]}));
  assert.match(html,/Definizioa/);
  assert.doesNotMatch(html,/alergia/i);
});
