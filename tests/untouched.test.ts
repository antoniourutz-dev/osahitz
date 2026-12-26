import test from 'node:test';
import assert from 'node:assert/strict';
import {expiredEmpty,idleWindow,untouched} from '../src/storage/untouched';
import type {Slot} from '../src/storage/resume';

const start={draft:{gameId:'test',hintsUsed:0,answers:{},elapsedSec:33895},wrong:[],nudges:[],best:0,show:false};
test('timer alone never counts as an attempt, including old cross-device checkpoints',()=>{
  const body=JSON.stringify(start);
  for(const slot of ['osasun_roskoa','hitz_loturak','gurutzegrama','kontsulta'] as const){
    assert.equal(expiredEmpty(slot,body,1000,1000+idleWindow-1),false);
    assert.equal(expiredEmpty(slot,body,1000,1000+idleWindow),true);
    for(const edit of [{answers:{P1:'A'}},{hintsUsed:1},{assistedCodes:['OH']},{verifiedKeys:['A']},{blitzMode:true}]){
      assert.ok(!untouched(slot,{...start,draft:{...start.draft,...edit}}));
    }
    for(const edit of [{show:true},{wrong:['A']},{nudges:['A']},{filterAnswers:{T:'B'}},{played:true}]){
      assert.ok(!untouched(slot,{...start,...edit}));
    }
    assert.ok(!expiredEmpty(slot,'{',1000,1e9));
    assert.ok(!untouched(slot,{}));
  }
});
test('unanswered screens are distinct from an edit, a hint and a failed attempt',()=>{
  const slots:[Slot,object,object][]=[
    ['marathon',{...start,run:{currentRoundIdx:0,results:[]}},{run:{currentRoundIdx:1,results:[0]}}],
    ['word',{guesses:[]},{guess:'A'}],['word',{guesses:[]},{guesses:['ABERE']}],
    ['daily',{stage:0,attempts:0},{attempts:1}],['daily',{stage:0,attempts:0},{draft:'ET'}],
    ['daily',{stage:0,attempts:0},{stage:1}],['soup',{hits:{}},{hint:true}],
    ['rebus',{card:{}},{seen:true}],['signs',{index:0,answers:[]},{answers:[false]}],
    ['identify',{index:0,attempts:0},{attempts:1}],['pairs',{matched:{}},{selected:'i0'}],
    ['crossword',{answers:{}},{answers:{c:'A'}}],['atlas',{mode:'locate',step:0,attempts:0},{wrong:'p'}],
    ['stories',{runs:[],puzzles:[]},{saved:['p']}],
    ...(['training','review','lexical','recap'] as const).map((slot):[Slot,object,object]=>
      [slot,{firstCard:true,outcome:null},{outcome:false}])
  ];
  for(const [slot,empty,change] of slots){
    assert.ok(untouched(slot,empty),slot);
    assert.ok(!untouched(slot,{...empty,...change}),slot);
  }
  assert.ok(!untouched('training',{outcome:null,queue:[{}]}));
});
