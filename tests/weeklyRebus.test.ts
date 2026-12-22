import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

test('free rebuses enforce the session deck for draws, answers and private images',async()=>{
  const bundle=await build({entryPoints:['server/rounds.mjs'],bundle:true,format:'esm',platform:'node',write:false,
    plugins:[{name:'fixture',setup(b){
      b.onResolve({filter:/edition\.generated\.mjs$/},()=>({path:'edition',namespace:'fixture'}));
      b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:
        'export let wordleFeedback,wordleKeyboardFeedback,soupPaths;export const freeDeck=images=>images;'}));
    }}]});
  const {practice,canViewImage}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  const images=['bat','bi','hiru','bi'].map((answer,i)=>({id:'00'+i,answer,image:'test.webp'}));
  const deck={images,daily:'001',weekly:['000','003'],allRebuses:false};
  const solve=(d:object,id:string)=>practice(d,'solve',{id,show:true,allRebuses:true});
  const [draw]=practice(deck,'riddles',{previous:'000'});
  assert.equal(draw.id,'000');
  assert.equal(draw.weekly,true);
  assert.equal(draw.answer,undefined);
  assert.equal(solve(deck,'000').card.answer,'bat');
  for(const id of ['001','002','003'])assert.equal(solve(deck,id).error,'edition');
  assert.equal(canViewImage(deck,'001'),true);
  assert.equal(canViewImage(deck,'002'),false);
  assert.equal(canViewImage({error:'session'},'001'),false);
  assert.deepEqual(practice({images},'riddles',{}),[]);
  assert.equal(solve({...deck,weekly:['000','001']},'001').card.answer,'bi');
  for(const {id,answer} of images){
    const full={...deck,allRebuses:true};
    assert.equal(solve(full,id).card.answer,answer);
    assert.equal(canViewImage(full,id),true);
  }
});
