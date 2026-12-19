import assert from 'node:assert/strict';

export async function primaryCare(browser,base,size,checkPage,label){
  const mobile=size.width<600;
  const page=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
    await page.goto(base+'/?section=soup');
    const form=page.locator('.account-entry .club-form');
    await form.getByRole('button',{name:'Kontu berria'}).click();
    await form.locator('[name=centre]').fill('OZA-000');
    await form.locator('[name=alias]').fill('Lur');
    await form.locator('.q-primary').click();
    await form.locator('[name=password]').fill('Osa123');
    await form.locator('[name=repeat]').fill('Osa124');
    await form.locator('.q-primary').click();
    await form.getByRole('alert').waitFor();
    await form.locator('[name=repeat]').fill('Osa123');
    await checkPage(page,label+' registration');
    await form.locator('.q-primary').click();
    await page.locator('.soup-grid').waitFor();
    await page.goto(base+'/?section=league');
    await page.getByRole('button',{name:'Itxi saioa gailu honetan'}).click();
    await form.locator('[name=alias]').fill('Lur');
    assert.equal(await form.locator('[name=centre]').count(),0);
    await form.locator('[name=password]').fill('Osa123');
    await form.locator('.q-primary').click();
    await page.getByRole('button',{name:'Itxi saioa gailu honetan'}).waitFor();
    await page.goto(base+'/?section=rebus');
    const image=page.locator('.riddle-panel .puzzle-zoom img');
    await image.waitFor();
    const first=await image.getAttribute('src');
    assert.doesNotMatch(await page.locator('.riddle-panel .q-kicker').innerText(),/\d/);
    await page.getByTestId('quick-rebus').getByRole('button',{name:'Berria',exact:true}).click();
    await page.waitForFunction(src=>{const img=document.querySelector('.riddle-panel .puzzle-zoom img');return img&&img.getAttribute('src')!==src;},first,{timeout:10000});
    console.log('PASS ACCESS '+label+' registration + logout + login + random riddle');
    await page.goto(base+'/?section=play&game=osasun_roskoa');
    const slots=page.locator('.rosco-wheel button');
    await slots.first().waitFor();
    assert.equal(await slots.count(),4);
    assert.equal(new Set(await slots.allTextContents()).size,4);
    await checkPage(page,label+' four-letter rosco');
    const fixture=base+'/tests/browser/harrera.html?centreCases&section=';
    await page.goto(fixture+'soup');
    await page.locator('.soup-grid').waitFor();
    await checkPage(page,label+' soup');
    const words=await page.locator('.soup-tokens b').allTextContents();
    assert.equal(words.length,3);
    const grid=await page.locator('[data-cell]').allTextContents();
    assert.equal(grid.length,36);
    const tap=async i=>{
      const cell=page.locator('[data-cell="'+i+'"]');
      if(mobile)await cell.tap();else await cell.click();
    };
    for(const word of words){
      const paths=[5,7,1,6].flatMap(step=>grid.flatMap((_,i)=>{
        const last=i+(word.length-1)*step;
        if(last>=36||Math.floor(last/6)-Math.floor(i/6)!==(step===1?0:word.length-1))return [];
        return [...word].every((ch,j)=>grid[i+j*step]===ch)?[[i,last]]:[];
      }));
      assert.ok(paths.length);
      const [a,b]=paths[0];
      await tap(b);await tap(a);
    }
    assert.equal(await page.locator('.soup-tokens [data-hit=true]').count(),3);
    const mode=page.locator('.soup-panel input[type=checkbox]');
    await mode.uncheck();
    assert.equal(await mode.isChecked(),false);
    assert.equal(await page.locator('.soup-tokens [data-hit=true]').count(),0);
    await page.goto(fixture+'play&game=kontsulta');
    await page.getByRole('button',{name:/Osasun-zentroko egunerokoa/}).click();
    await page.getByTestId('kontsulta-filters').locator('summary').click();
    await page.getByTestId('kontsulta-level').selectOption('B2');
    await page.getByTestId('kontsulta-topic').selectOption('care');
    const card=page.getByTestId('kontsulta-card');
    await card.getByRole('heading',{name:'Proba 1',exact:true}).waitFor();
    await checkPage(page,label+' filtered Kontsulta');
    await card.getByRole('button',{name:/Gabon/}).click();
    await card.getByRole('button',{name:/Egun on, zer moduz/}).click();
    await card.getByTestId('practice-speaking').click();
    await page.getByRole('dialog').locator('textarea').fill('Egun on');
    await page.getByRole('button',{name:'Ikusi eredua'}).click();
    await page.getByRole('dialog').locator('mark').first().waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS OSAHITZ '+label+' soup + centre filters + rehearsal');
  }finally{await page.close();}
}
