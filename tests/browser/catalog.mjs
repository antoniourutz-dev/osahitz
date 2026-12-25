import assert from 'node:assert/strict';

// Only run against the local demo. Exercise public player controls without an editor account.
export async function catalogGames(browser,base,viewport){
  assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
  const touch=viewport.width<1024;
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias:'Lur',centre:'Salburua',hasPassword:true})));
  const test=id=>page.getByTestId(id);
  const tap=el=>touch?el.tap():el.click();
  const open=id=>tap(test('catalog-'+id));
  const back=async()=>{
    await page.goBack();
    await test('catalog-gurutzegrama').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('section'),'catalog');
  };
  const fit=async()=>{
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
  };
  const report=name=>console.log('PASS',viewport.width,name);
  try{
    await page.goto(base+'/?section=catalog');
    await open('hitz_ezkutua');
    const keys=test('wordle-keyboard');
    await keys.waitFor();
    await fit();
    const bottom=await keys.evaluate(e=>e.getBoundingClientRect().bottom);
    const limit=await page.evaluate(()=>Array.from(document.querySelectorAll('nav')).filter(n=>n.offsetHeight&&getComputedStyle(n).position==='fixed').reduce((y,n)=>Math.min(y,n.getBoundingClientRect().top),innerHeight));
    assert.ok(bottom<=limit+1,'Keyboard obscured '+bottom+' > '+limit);
    await tap(test('wordle-key-Q'));
    await tap(test('wordle-key-W'));
    await page.reload();
    assert.equal(await page.getByLabel('Idatzi hitza').inputValue(),'QW');
    await back();
    await page.goForward();
    const input=page.getByLabel('Idatzi hitza');
    assert.equal(await input.inputValue(),'QW');
    await tap(test('wordle-key-delete'));
    await input.fill('ZZZZZ');
    await input.press('Enter');
    await page.locator('.quick-round .q-kicker').getByText(/zerrendan/).waitFor();
    assert.ok(await keys.evaluate(e=>e.getBoundingClientRect().bottom)<=limit+1);
    await tap(page.getByRole('button',{name:'Berria',exact:true}));
    assert.equal(await input.inputValue(),'');
    await back();
    report('word + history');
    await open('soup');
    const grid=page.locator('.soup-grid');
    await grid.waitFor();
    const letters=await grid.innerText();
    await page.reload();
    assert.equal(await grid.innerText(),letters);
    assert.equal(await grid.locator('button[tabindex="0"]').count(),1);
    const cell=grid.locator('button').first();
    await cell.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('data-cell'),'1');
    await page.keyboard.press('Escape');
    assert.equal(await grid.locator('[aria-pressed=true]').count(),0);
    if(!touch){
      // A scroll between down and up must still count as a tap on the original letter.
      const rect=await cell.boundingBox();
      await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
      await page.mouse.down();
      await grid.evaluate(el=>{el.style.transform='translateY(-'+el.querySelector('button').offsetHeight+'px)';});
      await page.mouse.up();
      await grid.evaluate(el=>{el.style.transform='';});
      assert.equal(await cell.getAttribute('aria-pressed'),'true');
      await cell.press('Escape');
    }
    await fit();
    await back();
    report('soup keyboard');
    await open('rebus');
    const riddle=page.locator('.riddle-panel input');
    await riddle.fill('proba');
    await page.reload();
    assert.equal(await riddle.inputValue(),'proba');
    await back();
    await open('rebus');
    assert.equal(await riddle.inputValue(),'proba');
    await tap(page.getByRole('button',{name:'Ikusi erantzuna'}));
    await page.locator('.riddle-copy h2[lang=eu]').waitFor();
    await fit();
    await back();
    await open('signs');
    await test('sign-game').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('section'),'signs');
    for(let i=0;i<5;i++){
      await tap(page.locator('.sign-choices button').nth(i%2));
      if(i===2){
        const feedback=await page.locator('.sign-answer').innerText();
        await page.reload();
        assert.equal(await page.locator('.sign-answer').innerText(),feedback);
      }
      await tap(page.locator('.sign-answer button'));
    }
    await tap(test('sign-game').getByText('Berriro jokatu'));
    await back();
    report('riddle and signs');
    await open('osasun_roskoa');
    const rosco=page.locator('input[aria-label^="Erroska "]');
    await rosco.press('Enter');
    assert.equal(await page.locator('.dock-feedback').count(),0);
    await tap(page.locator('.rosco-wheel button').nth(1));
    const letter=await rosco.getAttribute('aria-label');
    await rosco.fill('PROBA');
    await page.reload();
    assert.equal(await rosco.inputValue(),'PROBA');
    assert.equal(await rosco.getAttribute('aria-label'),letter);
    const more=page.locator('.game-extra-actions summary');
    if(await more.isVisible())await tap(more);
    await tap(page.locator('[data-action=clear]'));
    await page.locator('.game-clear-dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await rosco.inputValue(),'PROBA');
    await back();
    await page.goForward();
    assert.equal(await rosco.inputValue(),'PROBA');
    assert.equal(await rosco.getAttribute('aria-label'),letter);
    await back();
    report('rosco + cancel + resume');
    await open('quick-marathon');
    for(const kind of ['hitz_loturak','osasun_roskoa','gurutzegrama']){
      await page.locator('[data-game-kind="'+kind+'"]').waitFor();
      await fit();
      const board=await page.evaluate(()=>JSON.parse(localStorage.getItem('osasun_jokoak_last_play_game_v1')).board);
      assert.equal(board.kind,kind);
      if(kind==='hitz_loturak'){
        for(const id of board.solutionOrder){
          const tile=board.tiles.find(t=>t.id===id);
          const choices=page.locator('.domino-workspace button strong');
          await tap(choices.nth((await choices.allTextContents()).indexOf(tile.term)));
          if(id===board.solutionOrder[0]){
            await tap(page.getByRole('button',{name:'Maratoia eten'}));
            await page.reload();
            await tap(test('resume-marathon'));
            await page.locator('.domino-history').waitFor();
            assert.equal(await choices.count(),board.tiles.length-1);
          }
        }
      }else if(kind==='osasun_roskoa'){
        for(const slot of board.slots){
          assert.equal(await rosco.getAttribute('aria-label'),'Erroska '+slot.letter);
          await rosco.fill(slot.answer);
          await rosco.press('Enter');
        }
      }else{
        const field=page.locator('#crossword-active-input');
        for(let i=0;i<board.entries.length;i++){
          const label=await page.locator('.crossword-spotlight .font-mono').first().textContent();
          const entry=board.entries.find(w=>w.number===parseInt(label)&&(w.dir==='H')===label.includes('Horizontala'));
          assert.ok(entry,label);
          await field.fill(entry.word);
          if(await test('game-complete').count())break;
          await field.press('Enter');
        }
      }
      await test('game-complete').waitFor();
      if(kind==='hitz_loturak'){
        assert.equal(new URL(page.url()).searchParams.get('run'),'marathon');
        await page.reload();
        await test('game-complete').waitFor();
      }
      report(kind);
      await tap(page.getByRole('button',{name:/Hurrengo txanda|Ikusi domina/}).first());
    }
    await page.getByText(/pts bonus/).first().waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('osahitz:saves:1:demo:Lur:marathon'))?.data),null);
    await back();
    assert.equal(await test('resume-marathon').count(),0);
    report('marathon');
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(viewport.width,page.url(),errors,(await page.locator('body').innerText()).slice(-450));
    throw e;
  }finally{await page.close();}
}

export async function visualGames(browser,base,viewport){
  assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
  const touch=viewport.width<1024;
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias:'Lur',centre:'Salburua',hasPassword:true})));
  const test=id=>page.getByTestId(id);
  const tap=el=>touch?el.tap():el.click();
  const button=(section,name)=>tap(test(section).getByRole('button',{name,exact:true}));
  const tab=async id=>{
    const picker=page.locator('.visual-picker');
    if(await picker.isVisible())await picker.selectOption(id);
    else await tap(test('visual-tab-'+id));
  };
  const fit=async name=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
    console.log('PASS',viewport.width,name);
  };
  try{
    await page.goto(base+'/?section=catalog');
    await tap(test('catalog-visual'));
    await page.locator('#visual-answer').fill('xxxxxxxx');
    await page.reload();
    assert.equal(await page.locator('#visual-answer').inputValue(),'xxxxxxxx');
    await button('visual-identify','Egiaztatu');
    await button('visual-identify-feedback','Saiatu berriro');
    await button('visual-identify','Erantzuna ikusi');
    await button('visual-identify-feedback','Hurrengoa');
    await test('visual-identify').waitFor();
    await fit('identify write + retry');
    await tap(test('visual-identify-choose'));
    await tap(test('visual-choice-option').first());
    await test('visual-identify-feedback').waitFor();
    await fit('identify choice');
    await tab('pairs');
    await test('visual-pair-image').first().waitFor();
    let played=0;
    for(const image of await test('visual-pair-image').all()){
      await tap(image);
      for(const word of await test('visual-pair-word').all()){
        if(await word.isEnabled())await tap(word);
        if(await image.isDisabled())break;
      }
      if(++played===1)await page.reload();
      assert.equal(await image.isDisabled(),true);
    }
    await button('visual-pairs','Beste partida bat');
    await fit('pairs');
    await tab('crossword');
    const first=page.locator('[data-testid=visual-crossword-answer]:visible').first();
    await first.fill('A');
    await first.press('Enter');
    await page.waitForFunction(()=>document.activeElement===document.querySelectorAll('[data-testid=visual-crossword-answer]')[1]);
    await button('visual-crossword','Egiaztatu');
    await test('visual-crossword-feedback').waitFor();
    await page.reload();
    await test('visual-crossword-feedback').waitFor();
    assert.equal(await test('visual-crossword-answer').count(),4);
    page.once('dialog',dialog=>dialog.dismiss());
    await button('visual-crossword','Garbitu');
    assert.equal(await test('visual-crossword-answer').first().inputValue(),'A');
    await fit('picture crossword');
    await tab('atlas');
    await tap(test('atlas-point-liver'));
    assert.equal(await test('atlas-detail').textContent(),'gibel');
    await tap(test('atlas-mode-locate'));
    await button('anatomy-atlas','Erantzuna ikusi');
    await button('anatomy-atlas','Hurrengoa');
    await tap(test('atlas-mode-identify'));
    await test('atlas-answer').fill('xxxxxxxx');
    const question=await test('atlas-question').innerText();
    await page.reload();
    assert.equal(await test('atlas-question').innerText(),question);
    assert.equal(await test('atlas-answer').inputValue(),'xxxxxxxx');
    await button('anatomy-atlas','Egiaztatu');
    await test('anatomy-atlas').getByText(/Saiatu berriro/).first().waitFor();
    await tap(test('atlas-mode-labels'));
    await test('atlas-label-liver').selectOption({label:'gibel'});
    await button('anatomy-atlas','Egiaztatu');
    assert.match(await test('atlas-label-score').textContent(),/1 \/ 8/);
    await tap(test('atlas-gallery'));
    await tap(test('atlas-plate-skeleton'));
    assert.equal(await test('atlas-picker').inputValue(),'skeleton');
    await fit('atlas study + locate + identify + labels');
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(viewport.width,page.url(),errors,(await page.locator('body').innerText()).slice(-420));
    throw e;
  }finally{await page.close();}
}
