// Local controller integration check. Run after the production build.
import assert from 'node:assert/strict';
process.env.VERCEL_ENV='production';
process.env.OSAHITZ_CLUB_SECRET='unit-test';
process.env.VITE_OPOSIK_SUPABASE_URL='https://mock.invalid';
process.env.VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY='test';
const {default:serve}=await import('../api/club.mjs');
const member={alias:'Iraia',centre:'Centro ficticio',score:null};
let identity;
globalThis.fetch=async (url,options)=>{
  assert.equal(url,'https://mock.invalid/rest/v1/rpc/osahitz_club');
  const {secret,action,actor,payload}=JSON.parse(options.body);
  assert.equal(secret,'unit-test');
  if(action==='status')return Response.json({centres:15,ready:true});
  if(action==='join'){
    identity=actor;
    assert.equal(actor.length,64);
    assert.equal(payload.guard.length,64);
    return Response.json(member);
  }
  assert.equal(identity,actor);
  if(action==='me')return Response.json(member);
  if(action==='daily')return Response.json({rebus:{id:'001'}});
  if(action==='board')return Response.json({people:[],teams:[]});
  throw Error('unapproved route');
};
const send=async(action,cookie='',origin='https://test.invalid')=>{
  const headers={'content-type':'application/json',host:'test.invalid',origin,cookie};
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(raw){this.value=JSON.parse(raw);}};
  await serve({method:'POST',headers,body:{action,payload:{alias:'Iraia',code:'TST123'}}},res);
  return res;
};
assert.equal((await send('me')).value,null);
assert.equal((await send('board')).value.error,'session');
assert.equal((await send('publish')).statusCode,400);
assert.equal((await send('join','','https://other.invalid')).statusCode,403);
const joined=await send('join');
const cookie=joined.headers['Set-Cookie'];
assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);
assert.ok(!cookie.includes(identity));
assert.deepEqual((await send('me',cookie.split(';')[0])).value,member);
assert.deepEqual((await send('board',cookie.split(';')[0])).value.teams,[]);
assert.equal((await send('daily',cookie.split(';')[0])).value.rebus.id,'001');
process.env.VERCEL_ENV='preview';
assert.equal((await send('join')).statusCode,403);
console.log('OK: cookie, session, same-origin, bounded operations, standings');
