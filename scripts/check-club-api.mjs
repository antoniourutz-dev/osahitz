// Local controller integration check. Run after the production build.
import assert from 'node:assert/strict';
process.env.VERCEL_ENV='production';
process.env.OSAHITZ_CLUB_SECRET='unit-test';
process.env.VITE_OPOSIK_SUPABASE_URL='https://mock.invalid';
process.env.VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY='test';
const {default:serve}=await import('../api/club.mjs');
const member={hasPassword:true,alias:'Iraia',centre:'Centro ficticio',score:null};
let identity;
globalThis.fetch=async (url,options)=>{
  if(url.endsWith('/osahitz_resume')){
    const {secret,actor,action,payload}=JSON.parse(options.body);
    assert.equal(actor,identity);
    assert.equal(action,undefined);
    assert.equal(secret,'unit-test');
    assert.equal(payload.alias,'Iraia');
    return Response.json({slots:{}});
  }
  assert.equal(url,'https://mock.invalid/rest/v1/rpc/osahitz_club');
  const {secret,action,actor,payload}=JSON.parse(options.body);
  assert.equal(secret,'unit-test');
  if(action==='status')return Response.json({centres:15,ready:true});
  if(action==='enter'){
    assert.equal(payload.password,undefined);
    assert.match(payload.proof,/^s2:[a-f0-9]{64}$/);
    assert.equal(payload.legacyProof,undefined);
    identity=actor;
    assert.equal(actor.length,64);
    assert.equal(payload.guard.length,64);
    return Response.json(member);
  }
  assert.equal(identity,actor);
  if(action==='password'){
    assert.equal(payload.password,undefined);
    assert.match(payload.proof,/^s2:[a-f0-9]{64}$/);
    return Response.json({saved:true});
  }
  if(action==='me')return Response.json(member);
  if(action==='vault')return Response.json({game:{id:'test',wordle:{word:'EZTUL'},crossword:{entries:[]},pairs:{words:[],images:[]},rebus:{id:'003',image:'/juegos/003__private.jpeg',answer:'private'}},revision:0,progress:null,score:null});
  if(action==='receipt')return Response.json({error:'edition'});
  if(action==='board')return Response.json({people:[],teams:[]});
  throw Error('unapproved route');
};
const send=async(action,cookie='',origin='https://test.invalid',password='Test23')=>{
  const headers={'content-type':'application/json',host:'test.invalid',origin,cookie};
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(raw){this.value=JSON.parse(raw);}};
  await serve({method:'POST',headers,body:{action,payload:{alias:'Iraia',code:'TST123',password,proof:'a'.repeat(64),legacyProof:'b'.repeat(64),confirm:true}}},res);
  return res;
};
assert.equal((await send('me')).value,null);
assert.equal((await send('resume')).value.error,'session');
assert.equal((await send('board')).value.error,'session');
assert.equal((await send('publish')).statusCode,400);
assert.equal((await send('enter','','https://other.invalid')).statusCode,403);
for(const invalid of ['12345','x'.repeat(129)]){
  assert.equal((await send('enter','',undefined,invalid)).value.error,'password');
}
assert.ok((await send('enter','',undefined,'123456')).headers['Set-Cookie']);
assert.equal((await send('enter','',undefined,'1234567')).value.error,'password');
const joined=await send('enter');
const cookie=joined.headers['Set-Cookie'];
assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);
assert.ok(!cookie.includes(identity));
assert.deepEqual((await send('resume',cookie)).value,{slots:{}});
assert.equal((await send('password',cookie,undefined,'12345')).value.error,'password');
assert.equal((await send('password',cookie,undefined,'123456')).value.saved,true);
assert.deepEqual((await send('me',cookie.split(';')[0])).value,{...member,canPrintCrosswords:false});
assert.deepEqual((await send('board',cookie.split(';')[0])).value.teams,[]);
const board=(await send('daily',cookie.split(';')[0])).value;
assert.equal(board.rebus.image,'/irudiak/jeroglifiko-003.jpeg');
assert.equal(board.rebus.answer,undefined);
assert.equal((await send('submit',cookie.split(';')[0])).value.error,'edition');
for(const a of ['vault','checkpoint','assets','deck','publish2'])assert.equal((await send(a,cookie)).statusCode,400);
process.env.VERCEL_ENV='preview';
assert.equal((await send('enter')).statusCode,403);
console.log('OK: cookie, session, same-origin, bounded operations, standings');

const {default:studio}=await import('../api/studio.mjs');
const {default:files}=await import('../server/studio.generated.mjs');
const generator=Object.keys(files).find(key=>key.startsWith('GameGeneratorView-'));
assert.ok(generator);
const getModule=async(session='',file=generator)=>{
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(raw){this.value=raw;}};
  await studio({method:'GET',headers:{cookie:session},query:{file,canEdit:true}},res);
  assert.equal(res.headers['Cache-Control'],'private, no-store');
  return res;
};
const token=cookie.split(';')[0];
assert.equal((await getModule(token)).statusCode,403);
process.env.VERCEL_ENV='production';
assert.equal((await getModule()).statusCode,403);
assert.equal((await getModule(token)).statusCode,403);
assert.equal((await getModule(token,'../server/club.mjs')).statusCode,404);
member.canEdit=true;
for(const file of Object.keys(files)){
  const served=await getModule(token,file);
  assert.equal(served.statusCode,200);
  assert.equal(served.value,files[file]);
}
member.canEdit=false;
assert.equal((await getModule(token)).statusCode,403);
console.log('OK: workshop denies previews, guests, players and revoked access. Editor can load protected modules.');
