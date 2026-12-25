// Isolated SQL regression check. Requires @electric-sql/pglite, never connects to a live project.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create schema osahitz;
 grant usage on schema osahitz to anon;
 create table osahitz.players(id uuid primary key,alias text,passkey text,centre uuid);
 create table osahitz.centres(id uuid primary key default gen_random_uuid(),active boolean default true);
 create table osahitz.devices(token text,player uuid,verified boolean,expires timestamptz);
 create table osahitz.gateway(id boolean,digest bytea);
 insert into osahitz.gateway values(true,sha256(convert_to('test','UTF8')));
 insert into osahitz.centres default values;
 insert into osahitz.players select gen_random_uuid(),nick,'test',id from osahitz.centres,unnest(array['one','two']) nick;
 insert into osahitz.devices select alias||k,id,k!=3,now()+interval '1 hour' from osahitz.players,generate_series(1,3) k;`);
await db.exec(readFileSync('integrations/centros/resume.sql','utf8'));
await db.exec('set role anon');
const call=async(payload={},actor='one1',secret='test')=>(await db.query('select public.osahitz_resume($1,$2,$3) v',[secret,actor,{alias:'one',...payload}])).rows[0].v;
await assert.rejects(call({},'one1','wrong'),/denied/);
await assert.rejects(db.query('select * from osahitz.game_saves'),/denied/);
for(const token of ['two1','one3','guest'])assert.equal((await call({},token)).error,'session');
const first={slot:'word',base:null,version:randomUUID(),data:'{"guess":"HE"}'};
assert.ok((await call(first)).saved);
assert.ok((await call(first)).saved);
assert.equal((await call({},'one2')).slots.word.data,first.data);
assert.deepEqual((await call({alias:'two'},'two1')).slots,{});
const next={...first,base:first.version,data:null,version:randomUUID()};
assert.ok((await call(next,'one2')).saved);
assert.equal((await call(first)).saved,false);
assert.equal((await call({...next,version:randomUUID()})).saved,false);
assert.equal((await call()).slots.word.data,null);
assert.equal((await call({...first,slot:'scores'})).error,'invalid');
assert.equal((await call({...first,data:JSON.stringify({s:'a'.repeat(161000)})})).error,'invalid');
for(const slot of ['gurutzegrama','hitz_loturak','osasun_roskoa','kontsulta','stories','marathon',
    'soup','rebus','signs','identify','pairs','crossword','atlas','daily','training','review','lexical','recap']){
  assert.ok((await call({...first,slot,version:randomUUID()})).saved,slot);
}
assert.equal(Object.keys((await call({},'one2')).slots).length,19);
await db.exec("reset role; update osahitz.devices set expires=now() where token='one1';set role anon");
assert.equal((await call()).error,'session');
await db.exec('reset role; update osahitz.centres set active=false;set role anon');
assert.equal((await call({},'one2')).error,'session');
await db.close();
console.log('PASS account isolation, idempotency, competing devices, deletion markers and limits');
