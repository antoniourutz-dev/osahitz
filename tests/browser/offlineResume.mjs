import express from 'express';
import assert from 'node:assert/strict';
import {once} from 'node:events';

// Run against a local production build in Chromium. The mock endpoint is loopback-only.
export async function offlineResume(browser){
 const app=express(),slots={};
 app.use(express.json({limit:'500kb'}));
 app.post('/api/club',(req,res)=>{
   const {action,payload}=req.body;
   if(action==='me')return res.json({alias:'Lur',centre:'Test',hasPassword:true,today:'2026-12-25',score:null});
   if(action==='profile')return res.json({alias:'Lur',data:{},history:{}});
   if(action==='resume'){
     const {slot,data,version}=payload;
     if(!slot)return res.json({slots});
     if((slots[slot]?.version??null)!==payload.base&&slots[slot]?.version!==version)return res.json({...slots[slot],saved:false});
     slots[slot]={data,version,at:Date.now()};
     return res.json({version,at:slots[slot].at,saved:true});
   }
   if(action==='sync')return res.json({saved:true});
   return res.json({});
 });
 app.use(express.static('dist'));
 const server=app.listen(0,'127.0.0.1');
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 const desktop=await browser.newPage({viewport:{width:1440,height:900}});
 try{
   const url=base+'/?section=kontsulta';
   const page=await phone.newPage();
   page.setDefaultTimeout(11000);
   page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
   await page.goto(url);
   const stories=page.getByTestId('kontsulta-stories');
   await stories.locator('[data-act=duo]').waitFor();
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   await page.waitForFunction(()=>navigator.serviceWorker.controller);
   const cache=await page.evaluate(async()=>{return (await caches.match('/index.html'))?.ok});
   assert.ok(cache);
   await page.context().setOffline(true);
   await stories.locator('[data-act=duo]').tap();
   await stories.locator('[data-act=private]').tap();
   await page.getByText(/Sinkronizatu gabe/).waitFor();
   assert.equal(slots.stories,undefined);
   console.log('PASS offline play');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.getByText(/Ezin izan da kontua kargatu/).waitFor();
   console.log('PASS offline reload with cached app and no account access');
   await page.context().setOffline(false);
   await stories.locator('[data-act=handover]').waitFor();
   await page.waitForFunction(()=>!localStorage.getItem('osahitz:saves:1:account:Lur:stories'));
   assert.equal(JSON.parse(slots.stories.data).page,'duo');
   console.log('PASS automatic reconnect and recovery');
   await desktop.goto(base);
   await desktop.getByTestId('resume-stories').click({timeout:11000});
   await desktop.getByTestId('kontsulta-stories').locator('[data-act=handover]').waitFor({timeout:11000});
   console.log('PASS desktop transfer after offline reload');
 }finally{
   await phone.close();await desktop.close();server.close();
 }
}
