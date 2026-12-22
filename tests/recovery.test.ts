import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync,mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

test('Recovery API isolates proofs, rejects guests and only discloses approved codes',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'osahitz-recovery-'));
  const original=globalThis.fetch;
  const env={...process.env};
  t.after(()=>{globalThis.fetch=original;process.env=env;rmSync(dir,{recursive:true,force:true});});
  Object.assign(process.env,{VERCEL_ENV:'production',OSAHITZ_CLUB_SECRET:'fixture',
    VITE_OPOSIK_SUPABASE_URL:'https://mock.invalid',VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY:'fixture'});
  copyFileSync('server/musai.mjs',join(dir,'musai.mjs'));
  copyFileSync('server/club.mjs',join(dir,'club.mjs'));
  copyFileSync('server/crosswordPrint.mjs',join(dir,'crosswordPrint.mjs'));
  writeFileSync(join(dir,'rounds.mjs'),'export const play=null, storageImage=null;');
  writeFileSync(join(dir,'edition.generated.mjs'),'export const publishedEdition=null;');
  writeFileSync(join(dir,'handler.mjs'),readFileSync('api/club.mjs','utf8').replaceAll('../server/','./'));
  const {default:serve}=await import(pathToFileURL(join(dir,'handler.mjs')).href);
  let approved=false;
  const calls:Array<{action:string;payload:Record<string,string>}>=[];
  globalThis.fetch=async (url,options)=>{
    assert.equal(url,'https://mock.invalid/rest/v1/rpc/osahitz_club');
    const call=JSON.parse(String(options?.body));
    calls.push(call);
    return Response.json(call.action==='issue'&&!approved?{error:'denied'}:{saved:true});
  };
  async function send(action:string,payload:object={},active=true){
    const headers={'content-type':'application/json',host:'mock.invalid',origin:'https://mock.invalid',
      cookie:active?'__Host-osahitz='+'a'.repeat(64):''};
    let out='';
    await serve({method:'POST',headers,body:{action,payload}},{setHeader(){},end(s:string){out=s;}});
    return JSON.parse(out);
  }
  for(const action of ['requests','issue','dismiss','change'])assert.equal((await send(action,{},false)).error,'session');
  assert.equal(calls.length,0);
  assert.ok((await send('recover',{alias:' Test ',code:'abc-123',canEdit:true},false)).saved);
  assert.deepEqual(calls[0].payload,{alias:'Test',code:'ABC123'});
  const ticket='12345678-0000-0000-0000-123456789012';
  assert.deepEqual(await send('issue',{ticket}),{error:'denied'});
  approved=true;
  const {code}=await send('issue',{ticket,digest:'ignore'});
  assert.match(code,/^[A-F0-9]{16}$/);
  assert.deepEqual(calls[2].payload,{ticket,digest:createHash('sha256').update(code).digest('hex')});
  assert.equal((await send('change',{alias:'Test',current:'abcdef',password:'abcdef'})).error,'same');
  assert.ok((await send('change',{alias:'Test',current:'abcdef',password:'ghijkl',currentProof:'ignore'})).saved);
  assert.deepEqual(Object.keys(calls[3].payload).sort(),['alias','currentProof','oldLegacy','proof']);
  assert.match(calls[3].payload.currentProof,/^s2:[a-f0-9]{64}$/);
  assert.notEqual(calls[3].payload.currentProof,calls[3].payload.proof);
});
