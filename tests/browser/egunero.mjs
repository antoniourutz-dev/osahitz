import assert from 'node:assert/strict';

/** Full route + UI integration, synthetic published fixture, no live mutations. */
export async function eguneroIntegration(page,label,base,checkPage){
  const measure=async()=>{
    if(page.viewportSize().width>600)return;
    const original=page.viewportSize();
    for(const size of [{width:390,height:844},{width:375,height:667},original]){
      await page.setViewportSize(size);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(100);
      const metrics=await page.evaluate(()=>{
        const board=document.querySelector('[data-testid=egunero-board]');
        const section=board.querySelector(':scope > section');
        return {step:board.dataset.step,height:innerHeight,doc:document.documentElement.scrollHeight,
          bottom:Math.ceil(section.getBoundingClientRect().bottom+scrollY),width:document.documentElement.scrollWidth};
      });
      console.log('DAILY_SIZE',label,JSON.stringify(metrics));
      assert.ok(metrics.bottom<=size.height+2&&metrics.width<=size.width+2,label+' mobile controls outside screen '+JSON.stringify(metrics));
    }
  };
  await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias:'Lur',centre:'Salburua'})));
  await page.addInitScript(()=>localStorage.setItem('osahitz_ui_lang','es'));
  await page.goto(base+'/tests/browser/egunero.html');
  await page.getByTestId('egunero-start').waitFor();
  await page.locator('.profile-link strong').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'),'eu');
  assert.equal(await page.getByRole('button',{name:'Gaztelania / Castellano'}).count(),0);
  assert.equal(await page.locator('.profile-link strong').innerText(),'Lur');
  await checkPage(page,label+' Egunero home');
  const start=await page.getByTestId('egunero-start').boundingBox();
  const nav=page.getByTestId('mobile-navigation');
  if(await nav.isVisible()){
    const navigation=await nav.boundingBox();
    assert.ok(start&&navigation&&start.y+start.height<=navigation.y,label+' primary CTA above bottom navigation');
  }
  await page.getByTestId('egunero-start').click();
  await page.getByTestId('egunero-round-0').waitFor();
  const expected=await page.evaluate(()=>JSON.parse(document.body.dataset.eguneroFixture));
  assert.match(page.url(),/section=daily/);
  const input=page.getByTestId('egunero-word-input');
  await measure();
  await input.fill('AAAAA');
  await page.getByRole('button',{name:'Bidali',exact:true}).click();
  await page.getByText('Hitz hori ez dago hiztegian. Ez duzu saiakerarik galdu.').waitFor();
  await input.fill('ABERE');
  await page.getByRole('button',{name:'Bidali',exact:true}).click();
  await page.reload();
  await page.getByTestId('egunero-round-0').waitFor();
  await page.getByLabel(/A · /).first().waitFor();
  await checkPage(page,label+' Egunero Wordle restored');
  await measure();
  await input.fill(expected.word);
  await page.getByRole('button',{name:'Bidali',exact:true}).click();

  const pause=page.getByTestId('daily-feedback');
  await pause.waitFor();
  assert.equal(await pause.getAttribute('data-kind'),'hit');
  assert.match(await pause.innerText(),/17 \/ 20/);
  const forward=page.getByTestId('daily-continue');
  let step=0;
  async function advance(){
    await pause.waitFor();
    assert.ok(await page.getByTestId('egunero-round-'+step).getByTestId('daily-feedback').isVisible());
    assert.equal(await page.getByTestId('egunero-skip').count(),0);
    await checkPage(page,label+' inline '+step);
    step++;
    await forward.click();
  }
  await page.waitForTimeout(1700);
  assert.ok(await pause.isVisible());
  await page.reload();
  await pause.waitFor();
  await advance();
  const fields=page.getByTestId('egunero-cross-answer');
  await fields.first().waitFor();
  assert.equal(await fields.count(),2);
  await fields.first().fill(expected.crossword[0]);
  // Use only the synthetic local fixture. Resume a six-minute run on desktop.
  const slow=page.viewportSize().width>1000;
  if(slow)await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.startsWith('osahitz_egunero_v1:'));
    const game=JSON.parse(localStorage.getItem(key));
    if(!game.startedAt)throw Error('Missing start time');
    localStorage.setItem(key,JSON.stringify({...game,startedAt:Date.now()-350000}));
  });
  await page.reload();
  await fields.first().waitFor();
  assert.equal(await fields.first().inputValue(),expected.crossword[0]);
  await fields.last().fill(expected.crossword[1]);
  await checkPage(page,label+' Egunero crossword');
  await measure();
  await page.getByRole('button',{name:'Egiaztatu',exact:true}).click();

  await advance();
  await page.getByTestId('egunero-round-2').waitFor();
  await page.locator('.puzzle-zoom').click();
  await page.locator('.puzzle-dialog[open] button').click();
  await page.getByTestId('daily-rebus-input').fill(expected.rebus);
  await page.reload();
  await page.getByTestId('daily-rebus-input').waitFor();
  assert.equal(await page.getByTestId('daily-rebus-input').inputValue(),expected.rebus);
  await page.getByTestId('daily-rebus-input').focus();
  assert.ok(await page.getByTestId('daily-rebus-input').evaluate(el=>[el,el.closest('label')].every(x=>getComputedStyle(x).outlineStyle==='none')));
  await checkPage(page,label+' Egunero rebus');
  await measure();
  await page.getByRole('button',{name:'Egiaztatu',exact:true}).click();

  await advance();
  await page.getByTestId('egunero-round-3').waitFor();
  await checkPage(page,label+' Egunero pairs');
  await measure();
  for(let i=0;i<expected.pairs.length;i++){
    await page.getByTestId('egunero-pair-image').nth(i).click();
    await page.getByTestId('egunero-pair-word').nth(expected.pairs[i]).click();
  }
  await page.getByRole('button',{name:'Egiaztatu · 3/3',exact:true}).click();
  await advance();
  await page.getByTestId('egunero-round-4').waitFor();
  await checkPage(page,label+' Egunero soup');
  await measure();
  for(const [a,b] of expected.paths){
    await page.locator('[data-cell="'+b+'"]').click();
    await page.locator('[data-cell="'+a+'"]').click();
    if(a===expected.paths[0][0])await measure();
  }
  await advance();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),slow?'92':'97');
  await page.getByTestId('daily-standings').getByText('Lur').waitFor();
  assert.equal(await page.getByTestId('daily-standings').locator('button[aria-pressed=true]').innerText(),'Orokorra');
  assert.match(await page.getByTestId('egunero-time').innerText(),/^\d+:\d\d$/);
  const elapsed=await page.getByTestId('egunero-time').innerText();
  assert.equal((await page.getByTestId('daily-standings').locator('.club-time').innerText()).trim(),'('+elapsed+')');
  assert.ok((await page.getByTestId('egunero-weights').innerText()).includes(slow?'5/10':'10/10'));
  assert.ok((await page.getByTestId('daily-standings').locator('li').first().innerText()).includes(slow?'92':'97'));
  assert.equal(await page.locator('#daily-review').isVisible(),false);
  await page.getByRole('button',{name:'Zentroak',exact:true}).click();
  await page.getByTestId('daily-standings').getByText('Salburua').waitFor();
  await page.getByRole('button',{name:'Nire zentroa',exact:true}).click();
  await page.getByTestId('daily-standings').getByText('Lur').waitFor();
  await checkPage(page,label+' Egunero result');
  await page.getByTestId('egunero-review').click();
  await page.locator('#daily-review [data-answer]').first().waitFor();
  await checkPage(page,label+' Egunero corrections');
  await page.reload();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),slow?'92':'97');
  assert.equal(await page.getByTestId('egunero-time').innerText(),elapsed);
  assert.equal(await page.locator('#daily-review').isVisible(),false);
  await page.getByRole('button',{name:'Hasierara itzuli',exact:true}).click();
  await page.getByTestId('egunero-start').waitFor();
  assert.match(await page.getByTestId('egunero-start').innerText(),/Emaitza ikusi/);
  await page.getByTestId('egunero-start').click();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),slow?'92':'97');
  assert.equal(await page.getByTestId('replay-test').count(),0);
  // Only this synthetic fixture supplies a test-player revision.
  await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.startsWith('osahitz_egunero_v1:'));
    localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),testRevision:12}));
  });
  await page.route('**/api/club',async route=>{
    const {action,payload}=route.request().postDataJSON();
    if(action!=='replay')return route.continue();
    assert.equal(payload.revision,12);
    const game=await page.evaluate(()=>JSON.parse(document.body.dataset.testEdition));
    await route.fulfill({json:{...game,progress:{scores:[],testRevision:13,guesses:[],rebus:[]},revision:13}});
  });
  await page.reload();
  await page.getByTestId('replay-test').click();
  await page.getByTestId('egunero-round-0').waitFor();
  await page.getByTestId('practice-only').waitFor();
  assert.equal(await page.getByTestId('egunero-word-input').inputValue(),'');
  step=0;
  await checkPage(page,label+' practice restart');
  await measure();
  await page.getByTestId('egunero-skip').click();
  await page.getByRole('button',{name:/Bai, saltatu/}).click();
  await pause.waitFor();
  assert.equal(await pause.getAttribute('data-kind'),'skip');
  await advance();
  await page.getByTestId('egunero-round-1').waitFor();
  await measure();
  await fields.first().fill(expected.crossword[0]);
  await fields.last().fill('X'.repeat(expected.crossword[1].length));
  await page.getByRole('button',{name:'Egiaztatu',exact:true}).click();
  await pause.waitFor();
  assert.equal(await pause.getAttribute('data-kind'),'partial');
  await advance();
  await page.getByTestId('egunero-round-2').waitFor();
  for(const answer of ['aaa','bbb','ccc']){
    await page.getByTestId('daily-rebus-input').fill(answer);
    await page.getByRole('button',{name:'Egiaztatu',exact:true}).click();
  }
  await pause.waitFor();
  assert.equal(await pause.getAttribute('data-kind'),'miss');
  assert.ok((await page.getByTestId('egunero-round-2').innerText()).includes(expected.rebus));
  assert.ok((await pause.innerText()).includes('ccc'));
}
