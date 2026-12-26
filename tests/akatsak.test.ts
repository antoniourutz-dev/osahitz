import test from 'node:test';
import assert from 'node:assert/strict';
test('Akatsak keeps private names and corrections off the initial board',async()=>{
  process.env.OSAHITZ_CLUB_SECRET='fixture';
  const {draw,find}=await import('../server/akatsak.mjs');
  const list=[1,2,3,4].map(n=>'kartela-00'+n+'.webp');
  for(let i=0;i<20;i++){
    const round=draw([...list,'unmarked.png']);
    assert.equal(round.length,4);
    const cards:{name:string;valid:boolean}[]=round.map((q:{id:string})=>find(list,q.id));
    assert.equal(new Set(cards.map(c=>c?.name)).size,4);
    assert.equal(cards.filter(c=>c?.valid).length,2);
    assert.doesNotMatch(JSON.stringify(round),/kartela-00|valid|correct|why/);
    assert.equal(find(list,round[0].id+'x'),undefined);
  }
  const names=['005__ondo.webp','006__oker__Eskerrik-asko.jpg','bad__oker.png'];
  assert.equal(draw(names).length,2);
});

test('mixed rounds preserve photo IDs and add two correct and two incorrect notices',async()=>{
  process.env.OSAHITZ_CLUB_SECRET='fixture';
  const {draw,find,newRound,lookupNotice}=await import('../server/akatsak.mjs');
  const files=[1,2,3,4].map(n=>'kartela-00'+n+'.webp');
  const original=draw(files);
  for(let i=0;i<20;i++){
    const round=newRound(files);
    assert.equal(round.length,8);
    assert.doesNotMatch(JSON.stringify(round),/kartela-00|"valid"|"correct"|"why"/);
    const notices=round.filter((c:{notice?:unknown})=>c.notice);
    assert.equal(notices.length,4);
    assert.equal(notices.filter((c:{id:string})=>lookupNotice(c.id)?.valid).length,2);
    for(const card of original)assert.ok(find(files,card.id));
  }
});
