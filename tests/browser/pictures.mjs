import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

export async function pictureRecovery(browser,base){
  const page=await browser.newPage({viewport:{width:375,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const image=await readFile('public/jeroglificos/002.webp');
  const jpg=await sharp(image).jpeg().toBuffer();
  const ok=r=>r.fulfill({body:image,contentType:'image/webp'});
  const variants=[];
  let bad=0,session=false,checks=0,draws=0,signChecks=0;
  try{
    await page.route('**/irudiak/**',route=>{
      variants.push(new URL(route.request().url()).searchParams.get('variant'));
      if(variants.length===1)return route.abort();
      if(variants.length===2)return route.fulfill({body:'broken',contentType:'image/webp'});
      return route.fulfill({body:jpg,contentType:'image/jpeg'});
    });
    await page.route('**/api/musai**',route=>{
      const req=route.request(),q=new URL(req.url()).searchParams;
      if(req.method()==='POST'){
        checks++;
        return route.fulfill({json:checks===1?{}:{ok:true}});
      }
      if(q.has('mode')){
        draws++;
        return route.fulfill({json:{images:['a','b','c'].map(x=>'/api/musai?image='+x),words:['bat','bi','hiru']}});
      }
      if(q.get('image')==='c'&&++bad<=4)return route.fulfill({status:503});
      return ok(route);
    });
    await page.route('**/api/club',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(session?{alias:'fixture'}:null)}));
    await page.route('**/api/akatsak**',route=>{
      if(route.request().method()==='POST'){
        signChecks++;
        return route.fulfill({json:signChecks===1?{}:{valid:true,ok:true,correct:'',why:'Ongi'}});
      }
      if(!route.request().url().includes('?'))return route.fulfill({json:[{id:'sign',question:'Test'}]});
      return session?ok(route):route.fulfill({status:403});
    });
    await page.goto(base+'/tests/browser/pictures.html');
    const pairs=page.getByTestId('visual-pairs'),sign=page.getByTestId('sign-game');
    await sign.getByText('Saioa hasi',{exact:true}).waitFor();
    assert.equal(await sign.locator('.sign-choices button').first().isDisabled(),true);
    session=true;
    await sign.getByText('Saiatu berriro',{exact:true}).click();
    await sign.locator('.sign-choices button:enabled').first().waitFor();
    await sign.locator('.sign-choices button').first().click();
    await sign.getByRole('alert').waitFor();
    assert.equal(await sign.locator('progress').getAttribute('value'),'0');
    await sign.locator('.sign-choices button').first().click();
    await sign.getByText('Ongi',{exact:true}).waitFor();
    assert.equal(signChecks,2);
    await pairs.getByRole('alert').waitFor();
    assert.equal(bad,4);
    assert.equal(await pairs.getByTestId('visual-pair-word').count(),0);
    assert.equal(checks,0);
    await pairs.getByRole('button',{name:'Saiatu berriro'}).click();
    await pairs.getByTestId('visual-pair-image').first().waitFor();
    assert.equal(draws,1);
    assert.equal(bad,5);
    assert.equal(await pairs.locator('img').count(),3);
    await pairs.getByTestId('visual-pair-image').first().click();
    await pairs.getByTestId('visual-pair-word').first().click();
    await pairs.getByText(/Ezin izan da egiaztatu/).waitFor();
    assert.equal(await pairs.getByTestId('visual-pair-image').first().getAttribute('aria-pressed'),'true');
    await pairs.getByTestId('visual-pair-word').first().click();
    await pairs.getByText(/Ongi!/).waitFor();
    assert.equal(checks,2);
    await page.locator('.puzzle-zoom img[alt="Test"]').click();
    await page.locator('dialog[open] img').waitFor();
    assert.deepEqual(variants,['webp','webp','jpeg']);
    assert.ok(await page.locator('img').evaluateAll(imgs=>imgs.every(x=>x.complete&&x.naturalWidth)));
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}
