import assert from 'node:assert/strict';

export async function primaryCare(browser,base,size,checkPage,label){
  const mobile=size.width<600;
  const page=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
    await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v3',JSON.stringify({alias:'Lur',centre:'Salburua'})));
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
