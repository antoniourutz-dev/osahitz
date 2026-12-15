import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildDemoCorpus} from '../src/data/demoCorpus';
import {activityFixture} from './activityFixture';
import {createEguneroChallenge} from '../src/data/egunero';
import {knownLetters,openingWords} from '../src/data/wordleCoach';
import {dailyReviewTerms,reviewSelection,type Training} from '../src/data/training';
import {wordleFeedback} from '../src/engines/newGames';
import {newEguneroSession,parseEguneroSession} from '../src/storage/egunero';
import {compareModel,ConversationPractice} from '../src/components/ConversationPractice';

test('Opening suggestions are allowed editable guesses, never the answer',()=>{
  const {wordle}=createEguneroChallenge(activityFixture());
  const choices=openingWords({...wordle,word:'ZAURI',allowedGuesses:['ZAURI','HEZUR','GIHAR']});
  assert.deepEqual(choices.map(([word])=>word),['HEZUR','GIHAR']);
  assert.deepEqual(openingWords({...wordle,word:'GIHAR',allowedGuesses:['GIHAR']}),[]);
});

test('The coach derives only the positions and copies proven by prior feedback',()=>{
  const known=(...attempts:string[])=>knownLetters(5,attempts.map(guess=>({guess,marks:wordleFeedback('ABERE',guess)})));
  assert.deepEqual(known('EEEEE'),{fixed:'· · E · E',move:'',avoid:''});
  const first=known('EEZTU','EEZTU');
  assert.equal(first.move,'EE');
  assert.equal(first.avoid,'ZTU');
  const next=known('EEZTU','ZZEZZ');
  assert.equal(next.move,'E');
  assert.equal(next.fixed,'· · E · ·');
  assert.equal(known('EEZTU','EEEEE').move,'');
});

test('The comparison preserves the original and uses a repeated word only once per occurrence',()=>{
  const parts=compareModel('Bai, bai. Egun on!','BAI egun');
  assert.equal(parts.map(p=>p.part).join(''),'Bai, bai. Egun on!');
  assert.deepEqual(parts.filter(p=>p.shared).map(p=>p.part),['Bai','Egun']);
  const html=renderToStaticMarkup(createElement(ConversationPractice,{lang:'es',prompt:'Kaixo',answer:'Egun on!'}));
  assert.match(html,/Responder sin mirar/);
  assert.doesNotMatch(html,/Egun on!/);
});

test('Replay uses missed visual terms in demo, honours exclusions and never revives a withdrawn live entry',()=>{
  const corpus=buildDemoCorpus(), day='2026-12-14';
  const recap={prompt:'Kaixo',answer:'Bai',missed:['ONE','TWO','ONE'],terms:[
    {code:'ONE',eu:'begi',es:'ojo'},{code:'TWO',eu:'bihotz',es:'corazón'},{code:'THREE',eu:'hezur',es:'hueso'}]};
  const saved=parseEguneroSession({...newEguneroSession(day,'abc'),scores:[0,0,0,0,0],recap},day);
  assert.deepEqual(saved?.recap,recap);
  const plan:Training={path:'general',items:{}};
  const items=dailyReviewTerms(corpus,saved?.recap,plan,day,['ONE'],[]);
  assert.deepEqual(items.map(item=>item.lemma_eu),['bihotz']);
  assert.deepEqual(dailyReviewTerms({...corpus,sourceMode:'oposik'},recap,plan,day,[],[]),[]);
  plan.items.TWO={level:1,errors:1,due:day,last:day};
  assert.deepEqual(dailyReviewTerms(corpus,recap,plan,day,['ONE'],[]),[]);
  const legacy={...recap,terms:recap.terms.map(({code,eu})=>({code,eu}))};
  assert.deepEqual(parseEguneroSession({...saved,recap:legacy},day)?.recap,legacy);
});

test('Home review keeps the due order, even for one word, and never fills batches at random',()=>{
  const corpus=buildDemoCorpus();
  const codes=corpus.entries.filter(e=>e.status==='published'&&e.editorial_state!=='blocked').slice(0,4).map(e=>e.code);
  const [a,b,c]=codes;
  assert.deepEqual(reviewSelection(corpus,[c,b,a,c,'unknown'],[b]).map(e=>e.code),[c,a]);
  assert.deepEqual(reviewSelection(corpus,[b],[]).map(e=>e.code),[b]);
  assert.deepEqual(reviewSelection(corpus,[c],[c]),[]);
});

import {VocabularyReview} from '../src/components/VocabularyReview';

test('Victory starts with the assisted meanings, hides solutions and offers all terms',()=>{
  const terms=Array.from({length:8},(_,i)=>({code:''+i,eu:'answer'+i,es:'meaning'+i,priority:i===7}));
  const html=renderToStaticMarkup(createElement(VocabularyReview,{terms,lang:'es',onFlag(){}}));
  assert.ok(html.indexOf('meaning7')>=0&&html.indexOf('meaning7')<html.indexOf('meaning0'));
  assert.doesNotMatch(html,/answer[0-7]/);
  assert.match(html,/Ver todas las palabras/);
  assert.match(html,/Marcar para repasar/);
});
