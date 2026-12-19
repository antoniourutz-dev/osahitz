import { dailyEvidence } from '../src/data/egunero';
import { timedScore, timeLabel, practiceDates, readEguneroHistory, saveEguneroSession } from '../src/storage/egunero';

import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { createEguneroChallenge } from '../src/data/egunero';
import { madridDate } from '../src/data/activityRecords';
import { crosswordCells, visualCardsConflict } from '../src/data/visualLexicon';
import { newEguneroSession, parseEguneroSession, scoreEguneroPartial, scoreEguneroWordle, totalEguneroScore } from '../src/storage/egunero';
import { parseAppRouteFromSearch, buildSectionUrl } from '../src/utils/urlState';

test('Egunero always builds five compact activities from published content, deterministic per Madrid date',()=>{
  const source=activityFixture(), challenge=createEguneroChallenge(source);
  const again=createEguneroChallenge({...source,entries:[...source.entries].reverse(),consultations:[...(source.consultations||[])].reverse()});
  assert.deepEqual(again,challenge);
  assert.equal(challenge.date,madridDate());
  assert.equal(challenge.wordle.word,'EZTUL');
  assert.equal(challenge.crossword.entries.length,2);
  const solutions=crosswordCells(challenge.crossword,{},true);
  assert.equal(solutions.size,challenge.crossword.entries.reduce((n,e)=>n+e.word.length,0)-1);
  assert.ok([...solutions.values()].every(c=>!c.conflict&&c.letter===c.answer));
  assert.ok(challenge.crossword.entries.every(e=>e.word.length>=4&&e.word.length<=8&&e.card.practice));
  assert.ok(challenge.rebus.answer);
  assert.ok(challenge.crossword.entries.every(e=>e.card.id.startsWith('servier:')));
  assert.equal(challenge.soup.size,6);
  assert.equal(challenge.soup.words.length,3);
  assert.equal(new Set([challenge.wordle.word,...challenge.soup.words,...challenge.crossword.entries.map(e=>e.word),...challenge.pairs.images.map(c=>c.eu.toUpperCase())]).size,9);
  assert.equal(challenge.pairs.images.length,3);
  assert.deepEqual(challenge.pairs.images.map(c=>c.id).sort(),challenge.pairs.words.map(c=>c.id).sort());
  for(const p of challenge.pairs.images)assert.ok(challenge.crossword.entries.every(e=>!visualCardsConflict(e.card,p)));
});
test('Egunero refuses unpublished or missing daily word and does not require consultations',()=>{
  const corpus=activityFixture();
  assert.throws(()=>createEguneroChallenge({...corpus,dailyWordle:null}));
  assert.doesNotThrow(()=>createEguneroChallenge({...corpus,consultations:[]}));
  const blocked={...corpus,entries:corpus.entries.map(e=>e.code===corpus.dailyWordle?.entry_code?{...e,editorial_state:'blocked'}:e)};
  assert.throws(()=>createEguneroChallenge(blocked));
});
test('Egunero scoring is capped at 100, awards partial credit and has no speed penalty',()=>{
  assert.equal(scoreEguneroWordle(['EZTUL'],'EZTUL',false),20);
  assert.equal(scoreEguneroWordle(['ABERE','EZTUL'],'EZTUL',true),14);
  assert.equal(scoreEguneroWordle(['ABERE'],'EZTUL',false),0);
  assert.equal(scoreEguneroPartial(1,2),10);
  assert.equal(scoreEguneroPartial(2,3),13);
  assert.equal(scoreEguneroPartial(3,3),20);
  assert.equal(totalEguneroScore({...newEguneroSession(madridDate(),'id'),scores:[20,20,20,20,20]}),100);
});
test('Egunero restores partial answers, feedback and completed scores but rejects malformed records and other dates',()=>{
  const date=madridDate(),session={...newEguneroSession(date,'id'),guesses:['ABERE'],hint:true,scores:[17],reviewing:true,crossword:{image:'BESO'}};
  assert.deepEqual(parseEguneroSession(JSON.parse(JSON.stringify(session)),date),session);
  assert.equal(parseEguneroSession(session,'2025-01-01'),null);
  assert.equal(parseEguneroSession({...session,scores:[26]},date),null);
  assert.equal(parseEguneroSession({...session,scores:[0,0,0,0,0,0]},date),null);
  assert.equal(parseEguneroSession({...session,version:undefined,scores:[25,25,25,25],reviewing:false},date)?.scores.length,4);
});
test('Egunero is a bookmarkable separate learning route',()=>{
  assert.equal(parseAppRouteFromSearch('?section=daily')?.section,'daily');
  assert.equal(buildSectionUrl('https://osahitz.vercel.app/',{section:'daily'}),'https://osahitz.vercel.app/?section=daily');
});

test('daily vocabulary credits written terms separately from recognition and never credits skips',()=>{
  const challenge=createEguneroChallenge(activityFixture());
  const s=newEguneroSession(challenge.date,challenge.id);
  const [a,b]=challenge.crossword.entries;
  const [pair]=challenge.pairs.images;
  s.guesses=[challenge.wordle.word]; s.hint=true;
  s.crossword={[a.card.id]:a.word,[b.card.id]:'XXX'};
  s.pairs={[pair.id]:pair.id};
  s.scores=[17,10,20,7,0];
  assert.deepEqual(dailyEvidence(challenge,s),{
    date:challenge.date, recall:[a.card.code],
    recognition:[challenge.wordle.clue.sourceCode,pair.code], assisted:[challenge.wordle.clue.sourceCode],
  });
  for (const invalid of [{...s,scores:[0,0,0,0]},{...s,scores:[22,13,25]},{...s,challengeId:'old'}]){
    assert.deepEqual(dailyEvidence(challenge,invalid),{date:challenge.date,recall:[],recognition:[],assisted:[]});
  }
});

test('one activity day for multiple games, yesterday recap restored, zero points distinct from no result',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const db=Object.create(null);
  Object.defineProperties(db,{
    getItem:{value:(k:string)=>db[k]??null},setItem:{value:(k:string,v:string)=>{db[k]=v;}},
  });
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:db});
  try {
    const recap={prompt:'Egun on',answer:'Egun on, zer moduz?',terms:[{code:'abc',eu:'eztul'}]};
    saveEguneroSession({...newEguneroSession('2026-12-10','a'),scores:[0,0,0,0,0]});
    saveEguneroSession({...newEguneroSession('2026-12-11','b'),version:1,scores:[21,25,25,25],recap});
    saveEguneroSession({...newEguneroSession('2026-12-12','c'),scores:[20,20,20,20]});
    const result=readEguneroHistory('2026-12-12');
    assert.equal(result.streak,2);
    assert.equal(result.best,96);
    assert.deepEqual(result.history.slice(-3).map(h=>h.score),[0,96,null]);
    assert.deepEqual(result.yesterday?.recap,recap);
    assert.deepEqual(practiceDates(['2026-12-10','2026-12-12'],result.dates),['2026-12-10','2026-12-11','2026-12-12']);
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});

test('Recent editions rotate all rebus IDs and exclude the last five illustrated crosswords',()=>{
  const recent:{words:string[];rebus:string}[]=[];
  const images=Array.from({length:8},(_,n)=>({name:'juegos/'+String(3+n).padStart(3,'0')+'__pista'+n+'_.jpeg',version:4}));
  for(let i=0;i<20;i++){
    const c=createEguneroChallenge(activityFixture(),{images,recent,root:'https://mock.invalid'});
    assert.ok(!recent.slice(0,9).some(r=>r.rebus===c.rebus.id));
    const words=c.crossword.entries.map(e=>e.word);
    assert.ok(!recent.slice(0,5).some(day=>day.words.some(w=>words.includes(w))));
    recent.unshift({words,rebus:c.rebus.id});
  }
  assert.equal(new Set(recent.map(r=>r.rebus)).size,10);
});

test('Timing preserves old results and rewards speed only on earned points',()=>{
  const full=[20,20,20,20,20];
  assert.deepEqual(timedScore(full,120),{accuracy:90,speed:10,total:100});
  assert.deepEqual(timedScore(full,360),{accuracy:90,speed:5,total:95});
  assert.equal(timedScore(full,600).total,90);
  assert.equal(timedScore(full,3600).total,90);
  assert.equal(timedScore([0,0,0,0,0],1).total,0);
  assert.equal(timeLabel(301),'05:01');
  assert.equal(timedScore([20,20,10,0,0],120).speed,5);
  for(let base=0;base<=100;base++){
    let last=base;
    for(let t=0;t<=620;t++){
      const {total,speed}=timedScore([base],t);
      assert.ok(total<=last&&speed>=0&&speed<=10);
      last=total;
    }
  }
  const date='2026-12-19';
  const s={...newEguneroSession(date,'sample'),scores:full};
  assert.equal(totalEguneroScore(s),100);
  const timed=parseEguneroSession({...s,elapsedSeconds:360,finalScore:95},date)!;
  assert.equal(totalEguneroScore(timed),95);
  assert.equal(timed.elapsedSeconds,360);
  assert.equal(totalEguneroScore(parseEguneroSession({...timed,finalScore:100},date)!),95);
  assert.equal(parseEguneroSession({...timed,scores:[20]},date)?.elapsedSeconds,undefined);
});
