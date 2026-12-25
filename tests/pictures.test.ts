import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {renderPicture,sendPicture,recordPictureIssue} from '../server/pictures.mjs';
import {pictureVariant} from '../src/data/pictures';

test('variants preserve opaque ids, original fallback and external signatures',()=>{
  const r='/irudiak/jeroglifiko-001.jpg';
  assert.deepEqual([0,1,2,3].map(i=>pictureVariant(r,i)),[r+'?variant=webp',r+'?variant=webp',r+'?variant=jpeg',r]);
  for(const src of ['/api/akatsak?image=x','/api/musai?image=y']){
    assert.equal(pictureVariant(src,0),src);
    assert.equal(pictureVariant(src,2),src+'&variant=jpeg');
  }
  const signed='https://example.test/a.webp?token=x';
  assert.equal(pictureVariant(signed,3),signed);
});
test('all local illustrations decode completely',async t=>{
  const paths=(await readdir('public',{recursive:true})).filter(p=>/\.(svg|png|jpe?g|webp)$/i.test(p));
  assert.ok(paths.length>150);
  for(const path of paths){
    const {info}=await sharp('public/'+path,{failOn:'warning'}).raw().toBuffer({resolveWithObject:true});
    assert.ok(info.width&&info.height,path);
  }
  t.diagnostic('Decoded '+paths.length+' local images');
});
test('server produces readable WebP and JPEG, private caching, no empty response',async()=>{
  const sample=await readFile('public/jeroglificos/001.webp');
  const jpg=await renderPicture(sample,'jpeg');
  assert.equal((await sharp(jpg).metadata()).format,'jpeg');
  const headers=new Map();
  let body:Buffer|undefined;
  const res={setHeader:(k:string,v:string)=>headers.set(k,v),end:(b:Buffer)=>{body=b;}};
  const req={query:{variant:'webp'}};
  await sendPicture(req,res,new Response(new Uint8Array(jpg),{headers:{'content-type':'image/jpeg; charset=binary'}}),'test');
  assert.equal(headers.get('Content-Type'),'image/webp');
  assert.match(headers.get('Cache-Control'),/^private/);
  assert.equal(headers.get('Vary'),'Cookie');
  assert.equal((await sharp(body).metadata()).format,'webp');
  assert.equal(Number(headers.get('Content-Length')),body!.length);
  await assert.rejects(sendPicture(req,res,new Response(null),'test'),/empty/);
  await assert.rejects(sendPicture(req,res,new Response('html'),'test'),/format/);
});
test('telemetry accepts fixed categories only',()=>{
  const res={statusCode:0,end(){}};
  recordPictureIssue({headers:{'sec-fetch-site':'same-origin','content-type':'application/json'},body:{source:'private-url',reason:'invalid',result:'failed'}},res);
  assert.equal(res.statusCode,400);
});

import {numberPictures} from '../integrations/centros/catalog.mjs';
import {imageRiddles} from '../src/data/quickGames';

test('duplicated numbers have distinct game and storage IDs without changing the existing card',()=>{
  const files=['027__bat','027__bi','028__hiru','90027__lau'].map(name=>({name:'juegos/'+name+'.jpeg',version:1}));
  const index=numberPictures(files);
  const cards=imageRiddles(files,'');
  assert.equal(cards.length,files.length);
  assert.equal(cards.find(c=>c.id==='027')?.answer,'bi');
  assert.equal(cards.find(c=>c.id==='90027')?.answer,'lau');
  for(const card of cards){
    const row=index.find(x=>x.cardId===card.id);
    assert.ok(row?.name.endsWith('__'+card.answer+'.jpeg'));
    assert.match(card.id,/^\d{3,5}$/);
  }
});
