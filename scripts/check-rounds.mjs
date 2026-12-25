// Run with node --import tsx scripts/check-rounds.mjs after building.
import assert from 'node:assert/strict';
import {activityFixture} from '../tests/activityFixture.ts';
import {createEguneroChallenge} from '../src/data/egunero.ts';
import {initial,step,view,practice} from '../server/rounds.mjs';
import {soupPaths} from '../server/edition.generated.mjs';
const images=['003__proba_.jpeg','004__sekretua.jpeg','005__bestea.webp'].map(name=>({name:'juegos/'+name,version:5}));
const game=createEguneroChallenge(activityFixture(),{images,privateOnly:true});
const deck={daily:game.rebus.id,images,weekly:images.map(x=>x.name.split("__")[0].split("/")[1]).filter(id=>id!==game.rebus.id)};
const free=practice(deck,'riddles',{});
assert.ok(free.every(c=>!c.answer&&!c.image.includes('__')&&c.id!==game.rebus.id));
assert.equal(practice(deck,'solve',{id:game.rebus.id,show:true}).error,'edition');
assert.deepEqual(practice(deck,'solve',{id:free[0].id,guess:'invalid'}),{ok:false});
assert.ok(practice(deck,'solve',{id:free[0].id,show:true}).card.answer);
const move=(state,kind,data)=>step(game,state,{kind,data,stage:state.scores.length,challenge:game.id});
const start=initial();
const masked=view(game,start,0);
assert.ok(!masked.wordle.word&&!masked.wordle.clue.sourceCode&&!masked.rebus.answer&&!masked.rebus.hint_eu);
assert.ok(!JSON.stringify(masked).includes('__'));
assert.ok(!masked.pairs.images.some(c=>masked.pairs.words.some(w=>w.id===c.id)));
assert.equal(step(game,start,{stage:2,kind:'answer',challenge:game.id,data:game.rebus.answer}),null);
// The client may prepare only the next images while waiting for Continue.
for(const [i,urls] of [masked.crossword.entries.map(e=>e.card.src),[masked.rebus.image],masked.pairs.images.map(c=>c.src)].entries()){
  const paused=view(game,{...start,pauseMs:1,scores:Array(i+1).fill(20)},i+1);
  assert.deepEqual(paused.preload,urls);
  assert.ok(!JSON.stringify(paused.preload).includes('__'));
  assert.equal(paused.pairs.words.length,0);
  if(i<2)assert.deepEqual(paused.rebus,{});
}
let s=move(start,'hint').progress;
const guess=game.wordle.allowedGuesses.find(g=>g!==game.wordle.word);
s=move(s,'answer',guess).progress;
assert.equal(view(game,s,1).wordle.marks[0].length,5);
assert.equal(move(s,'answer',guess),null);
s=move(s,'answer',game.wordle.word).progress;
s.scores=[14];
s=move(s,'answer',Object.fromEntries(game.crossword.entries.map((c,i)=>['c'+i,c.word]))).progress;
s.scores.push(20);
s=move(s,'hint').progress;
assert.equal(view(game,s,3).rebus.hint_eu,game.rebus.hint_eu);
for(const value of ['one','two']){
  s=move(s,'answer',value).progress;
  assert.equal(view(game,s,5).rebus.answer,undefined);
}
assert.equal(move(s,'answer','three').done,true);
assert.equal(move(s,'skip').done,true);
s=move(s,'answer',game.rebus.answer).progress;
s.scores.push(9);
assert.equal(view(game,s,6).rebus.answer,game.rebus.answer);
assert.equal(move(s,'answer',{i0:'w0',i1:'w0',i2:'w0'}),null);
s=move(s,'answer',Object.fromEntries(game.pairs.images.map((c,i)=>['i'+i,'w'+game.pairs.words.findIndex(w=>w.id===c.id)]))).progress;
s.scores.push(20);
assert.equal(move(s,'answer',{x:'0-1'}),null);
s=move(s,'answer',Object.fromEntries(Object.entries(soupPaths(game.soup)).map(([k,v])=>[k,v[0]]))).progress;
s.scores.push(20);
assert.equal(move(s,'skip'),null);
console.log('OK: daily redaction, free play isolation, hints, moves, skips and all five stages.');
