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
