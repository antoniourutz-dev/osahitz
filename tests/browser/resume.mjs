import assert from 'node:assert/strict';

// Local Vite demo only. Isolated browser contexts share the simulated account RPC.
export async function resumeIntegration(browser,base){
  assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
  const remote=new Map(),errors=[];
  const url=base+'/tests/browser/resume.html?section=';
  const devices=[];
  const device=async width=>{
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<600});
    const client={page,alias:'Lur',offline:false,loseReceipt:false};
    devices.push(client);
    page.setDefaultTimeout(18000);
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/api/club',async route=>{
      const {action,payload}=route.request().postDataJSON();
      if(action!=='resume'||client.offline)return route.abort();
      const {alias,slot,data,version}=payload;
      if(alias!==client.alias)return route.fulfill({json:{error:'session'}});
      const slots=remote.get(alias)??{};
      if(!slot)return route.fulfill({json:{slots}});
      const old=slots[slot];
      if((old?.version??null)!==payload.base&&old?.version!==version)return route.fulfill({json:{saved:false,...old}});
      const at=Date.now();
      slots[slot]={version,data,at};
      remote.set(alias,slots);
      if(client.loseReceipt){client.loseReceipt=false;return route.abort();}
      return route.fulfill({json:{saved:true,at,version}});
    });
    await page.addInitScript(()=>{
      if(!localStorage.getItem('osahitz-centres-demo-v4'))localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias:'Lur',centre:'Salburua',hasPassword:true}));
    });
    return client;
  };
  const input=p=>p.getByLabel('Idatzi hitza');
  const flush=p=>p.evaluate(async()=>{await (await import('/src/storage/resume.ts')).flushSaves().catch(()=>{});});
  const guess=()=>JSON.parse(remote.get('Lur').word.data).guess;
  const outbox=p=>p.evaluate(()=>localStorage.getItem('osahitz:saves:1:account:Lur:word'));
  const login=async(client,alias)=>{
    client.alias=alias;
    await client.page.evaluate(alias=>localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias,centre:'Salburua',hasPassword:true})),alias);
    await client.page.goto(url+'catalog');
  };
  try{
    const a=await device(390),b=await device(1440);
    const phone=a.page,pc=b.page;
    await phone.goto(url+'word');
    await input(phone).fill('AB');
    await flush(phone);
    assert.equal(guess(),'AB');
    assert.equal(await outbox(phone),null);
    await pc.goto(url+'catalog');
    await pc.getByTestId('resume-word').click();
    assert.equal(await input(pc).inputValue(),'AB');
    console.log('PASS mobile to desktop through Jarraitu');
    a.offline=true;
    await input(phone).fill('ABC');
    await flush(phone);
    assert.ok(await outbox(phone));
    await phone.reload();
    assert.equal(await input(phone).inputValue(),'ABC');
    assert.equal(guess(),'AB');
    await login(a,'June');
    await phone.getByTestId('catalog-gurutzegrama').waitFor();
    assert.equal(await phone.getByTestId('resume-word').count(),0);
    await login(a,'Lur');
    await phone.getByTestId('resume-word').click();
    assert.equal(await input(phone).inputValue(),'ABC');
    console.log('PASS disconnected reload, pending edit isolation and return');
    await input(pc).fill('ABD');
    await flush(pc);
    a.offline=false;
    await phone.evaluate(()=>window.dispatchEvent(new Event('online')));
    await phone.getByText('Hemengoa mantendu').waitFor();
    assert.equal(guess(),'ABD');
    await phone.getByText('Hemengoa mantendu').click();
    await flush(phone);
    assert.equal(guess(),'ABC');
    await input(pc).fill('ABDE');
    await flush(pc);
    await pc.getByText('Beste gailukoa kargatu').click();
    await pc.waitForFunction(()=>document.querySelector('[aria-label="Idatzi hitza"]')?.value==='ABC');
    assert.equal(await outbox(pc),null);
    console.log('PASS concurrent moves, explicit resolution on both devices');
    b.loseReceipt=true;
    await input(pc).fill('B');
    await flush(pc);
    assert.equal(guess(),'B');
    await input(pc).fill('BE');
    await flush(pc);
    assert.equal(guess(),'BE');
    assert.equal(await outbox(pc),null);
    assert.deepEqual(errors,[]);
    console.log('PASS lost acknowledgement followed by another move');
  }finally{await Promise.all(devices.map(d=>d.page.close()));}
}
