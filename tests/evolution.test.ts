import test from 'node:test';
import assert from 'node:assert/strict';
import {activityFixture} from './activityFixture';
import {createEguneroChallenge} from '../src/data/egunero';
import {newEguneroSession,parseEguneroSession} from '../src/storage/egunero';
import {buildPractice,paths,reviewItem,sameTerm,missedTerms} from '../src/data/training';
import {leagueSubmission,leagueEdition} from '../src/data/league';
import {stamps} from '../src/components/EguneroRewards';
import {basqueVoice} from '../src/components/BasqueAudio';

test('Each track offers five published terms, honors exclusions and prioritizes overdue errors',()=>{
  const corpus=activityFixture(),date='2026-12-12';
  for(const path of paths){
    const plan={items:{},path:path.id};
    const set=buildPractice(corpus,plan,date);
    assert.equal(set.entries.length,5);
    const [a,b]=set.entries;
    const pending=buildPractice(corpus,reviewItem(plan,b.code,false,'2026-12-11'),date,[a.code],[a.code]);
    assert.equal(pending.entries[0].code,b.code);
    assert.ok(pending.entries.every(e=>e.status==='published'&&e.code!==a.code));
  }
});
test('Same-day correction cannot promote a term and successful recall widens intervals',()=>{
  let plan=reviewItem({items:{},path:'care'},'x',false,'2026-12-11');
  for(const [date,level,due] of [['11',0,'12'],['12',1,'13'],['13',2,'16'],['16',3,'23']] as const){
    plan=reviewItem(plan,'x',true,'2026-12-'+date);
    assert.equal(plan.items.x.level,level);
    assert.equal(plan.items.x.due,'2026-12-'+due);
  }
  assert.ok(sameTerm('  Odol‑presioa ','odol-presioa'));
  assert.ok(!sameTerm('odol','odol-presioa'));
});
test('Private review and points stay local, omitted answers cannot earn points',()=>{
  const c=createEguneroChallenge(activityFixture());
  const s=newEguneroSession(c.date,c.id);
  assert.throws(()=>leagueSubmission('room',s));
  s.scores=[20,20,0,13,20];s.skipped=[2];s.rebus=[c.rebus.answer];
  s.soup=Object.fromEntries(Object.entries(leagueEdition(c).paths).map(([k,v])=>[k,v[0]]));
  s.crossword=leagueEdition(c).grid;s.pairs=Object.fromEntries(c.pairs.images.slice(0,2).map(i=>[i.id,i.id]));
  assert.deepEqual(missedTerms(c,s),[c.pairs.images[2].code]);
  s.hint=true;
  assert.ok(missedTerms(c,s).includes(c.wordle.clue.sourceCode));
  s.recap={prompt:'private',answer:'private',terms:[],missed:missedTerms(c,s)};
  const restored=parseEguneroSession(s,c.date)!;
  assert.deepEqual(restored.recap,s.recap);
  const payload=leagueSubmission('room',restored);
  assert.ok('rebus' in payload.answers);
  assert.deepEqual(payload.answers.rebus,[]);
  assert.deepEqual(payload.answers.soup,s.soup);
  assert.deepEqual(Object.keys(payload).sort(),['answers','challenge','date','room']);
  assert.ok(!JSON.stringify(payload).includes('private'));
});
test('Stamps reward consistency and personal best independently',()=>{
  const count=(completed:number,best:number)=>stamps({completed,best}).filter(x=>x.earned).length;
  assert.equal(count(0,0),0);assert.equal(count(1,90),2);assert.equal(count(30,89),5);assert.equal(count(30,100),6);
});
test('Audio never substitutes a Spanish voice and prefers a local Basque voice',()=>{
  const voice=(lang:string,localService:boolean)=>({lang,localService} as SpeechSynthesisVoice);
  assert.equal(basqueVoice([voice('es-ES',true)]),undefined);
  assert.equal(basqueVoice([voice('eu',false),voice('eu-ES',true)]).lang,'eu-ES');
});

test('Egunero restores only valid drafts in the open word round without consuming an attempt',()=>{
  const date='2026-12-12';
  const base=newEguneroSession(date,'edition');
  for(const draft of ['A','ABER','ABERE']){
    const result=parseEguneroSession({...base,draft},date)!;
    assert.equal(result.draft,draft);
    assert.deepEqual(result.guesses,[]);
    assert.deepEqual(result.scores,[]);
    assert.equal(parseEguneroSession({...result,scores:[0]},date)?.draft,undefined);
  }
  for(const draft of ['ab','123','AA AA','AAAAAA',null,{}]){
    assert.equal(parseEguneroSession({...base,draft},date)?.draft,undefined);
  }
});

test('Daily review isolates all six eligible misses and drops reviewed or excluded terms',()=>{
  const corpus=activityFixture(),date='2026-12-12';
  const plan={items:{},path:'general'};
  const codes=buildPractice(corpus,plan,date).entries.map(e=>e.code);
  const extra=buildPractice(corpus,plan,date,[],codes).entries[0].code;
  const misses=[...codes,extra,extra,'missing'];
  const focus=buildPractice(corpus,plan,date,misses);
  assert.deepEqual(focus.todayErrors.map(e=>e.code),[...codes,extra]);
  assert.equal(focus.entries.length,5);
  const updated=reviewItem(plan,extra,true,date);
  assert.deepEqual(buildPractice(corpus,updated,date,misses,[codes[0]]).todayErrors.map(e=>e.code),codes.slice(1));
});
