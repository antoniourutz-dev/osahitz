import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

test('Temporary code opens the reset form without granting a session',async t=>{
  // Exercise the real HTTP handler before generated game assets exist.
  const bundled=await build({entryPoints:['api/club.mjs'],bundle:true,format:'esm',platform:'node',write:false,
    plugins:[{name:'skip-game-assets',setup(b){
      b.onResolve({filter:/edition\.generated\.mjs$/},()=>({path:'edition',namespace:'fixture'}));
      b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:
        'export let publishedEdition, wordleFeedback, wordleKeyboardFeedback, freeDeck, soupPaths;'}));
    }}]});
  const env=process.env;
  const fetchBefore=globalThis.fetch;
  t.after(()=>{process.env=env;globalThis.fetch=fetchBefore;});
  process.env={...env,VERCEL_ENV:'production',OSAHITZ_CLUB_SECRET:'test',
    VITE_OPOSIK_SUPABASE_URL:'https://test.invalid',VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY:'test'};
  const {default:serve}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
  const initial='ab12'.repeat(4);
  const digest=createHash('sha256').update(initial.toUpperCase()).digest('hex');
  let calls=0;
  globalThis.fetch=async (_url,opts)=>{
    const {payload}=JSON.parse(String(opts?.body));
    calls++;
    assert.equal(payload.initial,undefined);
    assert.equal(payload.password,undefined);
    assert.match(payload.proof,/^s2:[0-9a-f]{64}$/);
    if(!payload.activationDigest)return Response.json({error:'credentials'});
    assert.equal(payload.activationDigest,digest);
    if(!payload.finishActivation)return Response.json({error:'changeRequired'});
    return Response.json({alias:'Demo',hasPassword:true});
  };
  const enter=async (fields:Record<string,unknown>)=>{
    const headers:Record<string,string>={};
    let value;
    await serve({method:'POST',headers:{'content-type':'application/json'},
      body:{action:'enter',payload:{alias:'Demo',...fields}}},
      {setHeader(k:string,v:string){headers[k]=v;},end(raw:string){value=JSON.parse(raw);}});
    return {value,cookie:headers['Set-Cookie']};
  };
  const forged=await enter({password:'Pass12',activationDigest:digest,finishActivation:true});
  assert.deepEqual(forged.value,{error:'credentials'});
  assert.equal(forged.cookie,undefined);
  const first=await enter({password:initial,finishActivation:true});
  assert.deepEqual(first.value,{error:'changeRequired'});
  assert.equal(first.cookie,undefined);
  for(const password of ['short','seven77',initial]){
    assert.deepEqual((await enter({initial,password})).value,{error:'password'});
  }
  assert.equal(calls,2);
  const final=await enter({initial,password:'Pass12'});
  assert.match(final.cookie,/Secure; HttpOnly; SameSite=Lax/);
  assert.equal(calls,3);
});
