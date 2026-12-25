import test from 'node:test';
import assert from 'node:assert/strict';
import {newEguneroSession} from '../src/storage/egunero';
import {restoreDaily} from '../src/storage/dailyResume';
import {buildSectionUrl,parseAppRouteFromSearch} from '../src/utils/urlState';

const date='2026-12-25',id='fixture';
const draft={date,id,stage:0,attempts:0,draft:'ET',crossword:{c0:'AB'},rebusDraft:'az',pairs:{i0:'w2'},soup:{BESO:'3-6'}};
const progress={...newEguneroSession(date,id),elapsedSeconds:9,hint:true};
test('each daily activity restores its own unsubmitted input and preserves server accounting',()=>{
  const keys=['draft','crossword','rebusDraft','pairs','soup'] as const;
  keys.forEach((key,stage)=>{
    const verified={...progress,scores:Array(stage).fill(13)};
    const untrusted={...draft,stage,scores:[20,20,20],elapsedSeconds:0,hint:false,guesses:['ABERE']};
    const result=restoreDaily({id,date,progress:verified},null,untrusted);
    assert.deepEqual(result,{...verified,[key]:draft[key]});
  });
});
test('a different challenge, date, stage or accepted attempt invalidates a daily edit',()=>{
  for(const incompatible of [{id:'old'},{date:'2026-12-24'},{stage:2},{attempts:1}]){
    assert.equal(restoreDaily({date,id,progress},null,{...draft,...incompatible}).draft,undefined);
  }
  const game={id,date,progress:{...progress,guesses:['ABERE']}};
  assert.equal(restoreDaily(game,null,draft).draft,undefined);
  assert.equal(restoreDaily(game,null,{...draft,attempts:1}).draft,'ET');
});
test('a marathon round and a free board have independent reload links',()=>{
  for(const marathon of [false,true]){
    const target=new URL(buildSectionUrl('https://example.test/',{section:'play',gameType:'hitz_loturak',marathon}));
    const route=parseAppRouteFromSearch(target.search);
    assert.equal(Boolean(route?.marathon),marathon);
    assert.equal(route?.gameType,'hitz_loturak');
  }
});
