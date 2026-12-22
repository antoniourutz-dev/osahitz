import test from 'node:test';
import assert from 'node:assert/strict';
import {createEguneroChallenge} from '../src/data/egunero';
import {activityFixture} from './activityFixture';
import {signRound,signs} from '../src/components/SignGame';

test('Musai uses separate opaque handles for dictionary, daily and free rounds',async()=>{
  process.env.OSAHITZ_CLUB_SECRET='test-session';
  const {dictionary,freePairs,lookup,checkPair}=await import('../server/musai.mjs');
  const files=['eskua','odol-lagina','bihotza','gibela','hezurra','azala','burua','birikak'].map(s=>s+'.webp');
  const cards=dictionary(files,'g');
  const {pairs}=createEguneroChallenge(activityFixture(),{musai:cards});
  assert.equal(pairs.images.length,3);
  assert.ok(pairs.images.every(c=>c.id.startsWith('musai:')));
  const free=freePairs(files);
  const names=new Set<string>();
  for(const src of free.images){
    const id=src.split('=')[1];
    const file=lookup(files,id);
    assert.ok(file);
    const word=file.split('.')[0].replaceAll('-',' ');
    names.add(word);
    assert.ok(checkPair(files,id,word));
    assert.ok(!checkPair(files,id,'other'));
    assert.ok(!src.includes(word));
    assert.ok(!checkPair(files,cards[files.indexOf(file)].src.split('=')[1],word));
  }
  assert.deepEqual(names,new Set(free.words));
  assert.equal(lookup(files,'../bad'),undefined);
});
test('each sign round mixes correct and incorrect signs without duplicates',()=>{
  for(const [,title,good,bad,why] of signs){assert.notEqual(good,bad,title);assert.ok(why);}
  for(let i=0;i<30;i++){
    const round=signRound(String(i));
    assert.equal(new Set(round.map(s=>s.item[1])).size,5);
    assert.equal(new Set(round.map(s=>s.valid)).size,2);
  }
});
