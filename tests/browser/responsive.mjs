import {catalogGames,visualGames} from './catalog.mjs';
import {pictureRecovery} from './pictures.mjs';
import assert from 'node:assert/strict';
import {primaryCare} from './primaryCare.mjs';
import { eguneroIntegration } from './egunero.mjs';
import {readFile} from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const require=createRequire(path.join(process.env.OSAHITZ_BROWSER_DEPS||process.cwd(),'package.json'));
const {chromium,webkit}=require('playwright');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit',env:{...process.env,VITE_OSAHITZ_DEMO:'true',VITE_OPOSIK_SUPABASE_URL:'',VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY:''}});
const base='http://127.0.0.1:4173';
const sizes=[{width:320,height:568},{width:375,height:667},{width:390,height:844},{width:430,height:932},{width:768,height:1024},{width:1024,height:768},{width:844,height:390},{width:1440,height:900},{width:804,height:900}];
let count=0;
async function checkPage(page,label){
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(100);
  const metrics=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const scrollers=[...document.querySelectorAll('body *')].filter(e=>{
      if(!e.getClientRects().length)return false;
      const r=e.getBoundingClientRect();
      if(r.right<=width+2&&r.left>=-2)return false;
      if(e.closest('.board-scroll-region,.overflow-x-auto,.sr-only,.skip-link'))return false;
      const css=getComputedStyle(e);
      return css.position!=='absolute'&&css.position!=='fixed'&&css.visibility!=='hidden';
    }).slice(0,6).map(e=>({tag:e.tagName,text:e.textContent?.slice(0,60),left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}));
    return {width,body:document.body.scrollWidth,doc:document.documentElement.scrollWidth,scrollers};
  });
  assert.ok(metrics.doc<=metrics.width+2&&metrics.body<=metrics.width+2,label+' page overflow '+JSON.stringify(metrics));
  assert.equal(metrics.scrollers.length,0,label+' elements outside viewport '+JSON.stringify(metrics.scrollers));
  count++;
}
async function testApp(page,label){
  await page.goto(base);
  await page.getByTestId('learning-home').waitFor();
  await page.getByTestId('daily-start').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.getElementById('main-content')?.getAttribute('aria-busy')||document.getElementById('main-content')?.getAttribute('aria-busy')==='false');
  await checkPage(page,label+' home EU');
  await page.getByRole('button',{name:'Gaztelania / Castellano',exact:true}).click();
  await checkPage(page,label+' home ES');
  const nav=page.getByTestId('mobile-navigation');
  const size=page.viewportSize();
  const phone=size.width<768||(size.width<1024&&size.height<=500&&await page.evaluate(()=>matchMedia('(pointer: coarse)').matches));
  assert.equal(await nav.isVisible(),phone,label+' correct phone navigation');
  if(phone){
    assert.equal(await nav.getByRole('button').count(),4);
    assert.deepEqual(await nav.getByRole('button').allTextContents(),['Inicio','Juegos','Diccionario','Liga']);
    assert.equal(await page.getByRole('button',{name:'Imprimir',exact:true}).filter({visible:true}).count(),0);
    const navBox=await nav.boundingBox();
    assert.ok(navBox&&Math.abs(navBox.y+navBox.height-size.height)<=2,label+' bottom navigation anchored');
    assert.equal(await nav.evaluate(el=>getComputedStyle(el).position),'fixed');
    assert.ok(await nav.getByRole('button',{name:'Inicio',exact:true}).getAttribute('aria-current')==='page');
    for(const button of await nav.getByRole('button').all()){
      const box=await button.boundingBox();assert.ok(box&&box.height>=44,label+' touch navigation');
    }
    assert.ok(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth+1),label+' nav overflow');
  }
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('learning-catalog').waitFor();
  await checkPage(page,label+' catalog');
  await page.getByTestId('catalog-visual').click();
  await page.locator('input[name=centre]').fill('OZA-000');
  await page.locator('input[name=alias]').fill('Lur');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.locator('.profile-bar strong').waitFor();
  await page.getByTestId('visual-identify').waitFor();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-testid="visual-identify"] img')).every(i=>i.complete&&i.naturalWidth>0));
  await checkPage(page,label+' visual identify');
  await page.getByRole('button',{name:'Ver respuesta',exact:true}).click();
  await page.getByTestId('visual-identify-feedback').waitFor();
  await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await page.getByTestId('visual-tab-dictionary').click();
  await page.locator('#visual-search').fill('"bihotz"');
  const matches = await page.getByTestId('visual-card').allInnerTexts();
  assert.ok(matches.length > 0);
  for (const card of matches) assert.ok(card.split(/\r?\n/).some(line=>line.trim().toLowerCase()==='bihotz'),card);
  await page.getByTestId('visual-card').first().click();
  await page.getByTestId('visual-detail').waitFor();
  await checkPage(page,label+' visual dictionary');
  await page.getByTestId('visual-tab-pairs').click();
  await page.getByTestId('visual-pair-image').first().click();
  await page.getByTestId('visual-pair-word').first().click();
  await checkPage(page,label+' visual pairs');
  await page.getByTestId('visual-tab-crossword').click();
  await page.getByTestId('visual-crossword').waitFor();
  assert.ok(await page.getByTestId('visual-crossword-answer').count()>=4);
  await page.getByTestId('visual-crossword-answer').first().fill('A');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  await page.getByTestId('visual-crossword-feedback').waitFor();
  await checkPage(page,label+' visual crossword');
  await page.getByTestId('visual-tab-sheets').click();
  await page.getByTestId('visual-sheets').waitFor();
  assert.equal(await page.locator('.visual-paper-card').count(),8);
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.visual-paper-card img')).every(i=>i.complete&&i.naturalWidth>0));
  await checkPage(page,label+' visual sheets');
  await page.getByTestId('visual-tab-atlas').click();
  await page.getByTestId('anatomy-atlas').waitFor();
  await page.getByTestId('atlas-point-liver').waitFor();
  await page.getByTestId('atlas-point-liver').click();
  assert.equal(await page.getByTestId('atlas-detail').textContent(),'gibel');
  await checkPage(page,label+' atlas study');
  await page.getByTestId('atlas-mode-locate').click();
  await page.getByTestId('atlas-question').waitFor();
  await page.getByRole('button',{name:'Ver solución',exact:true}).click();
  await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await checkPage(page,label+' atlas locate');
  await page.getByTestId('atlas-mode-identify').click();
  await page.getByTestId('atlas-answer').fill('xxxxxxxx');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  await page.getByRole('status').filter({hasText:'Inténtalo de nuevo.'}).waitFor();
  await page.getByTestId('atlas-mode-labels').click();
  await page.getByTestId('atlas-label-liver').selectOption('OS-EMG26-199913A955B2EC3F');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  assert.match(await page.getByTestId('atlas-label-score').textContent(),/1 \/ 8/);
  await checkPage(page,label+' atlas labels');
  const picker = page.getByTestId('atlas-picker');
  assert.equal(await picker.inputValue(),'digestive');
  await page.getByTestId('atlas-next').click();
  assert.notEqual(await picker.inputValue(),'digestive');
  await page.getByTestId('atlas-prev').click();
  assert.equal(await picker.inputValue(),'digestive');
  await page.getByTestId('atlas-gallery').click();
  await page.getByTestId('atlas-plate-skeleton').click();
  assert.equal(await picker.inputValue(),'skeleton');
  assert.equal(await page.getByTestId('atlas-gallery').getAttribute('aria-expanded'),'false');
  await page.getByTestId('atlas-mode-sheet').click();
  await page.getByTestId('atlas-sheet').waitFor();
  await page.getByTestId('atlas-point-skull').waitFor();
  await checkPage(page,label+' atlas sheet');
  if(label.startsWith('chromium')&&size.width===1440){await page.emulateMedia({media:'print'});const bytes=await page.pdf({format:'A4',printBackground:true});assert.equal(bytes.subarray(0,5).toString(),'%PDF-');await page.emulateMedia({media:'screen'});}
  await page.getByRole('button',{name:'Volver',exact:true}).click();
  await page.getByTestId('learning-catalog').waitFor();
  await page.getByTestId('catalog-hitz_korapiloak').click();
  const definition=page.getByTestId('korapilo-definition');
  await definition.waitFor();
  const firstDefinition=await definition.textContent();
  await page.getByRole('button',{name:'Palabra siguiente',exact:true}).click();
  assert.notEqual(await definition.textContent(),firstDefinition,label+' Basque definition follows selected word');
  assert.match(await page.locator('.korapilo-header').textContent(),/0 ayudas/,label+' definitions are free');
  assert.equal(await page.getByRole('button',{name:'Gaztelaniaz',exact:true}).count(),0);
  assert.equal(await page.locator('.korapilo-context').evaluate(el=>getComputedStyle(el).position),'sticky');
  await checkPage(page,label+' korapilo definitions');
  await page.getByTestId('back-to-catalog').click();
  await page.getByTestId('catalog-gurutzegrama').click();
  const field=page.locator('#crossword-active-input');
  await field.waitFor();
  await field.fill('A');
  await checkPage(page,label+' crossword');
  if(phone){
    const more=page.locator('.game-extra-actions > summary');
    const extra=page.locator('.game-extra-actions > div');
    assert.equal(await extra.isVisible(),false,label+' extra controls closed');
    await more.click();
    assert.equal(await extra.isVisible(),true,label+' extra controls opened');
    await checkPage(page,label+' crossword extra controls');
    await more.click();
    assert.equal(await extra.isVisible(),false,label+' extra controls closed again');
  }
  await page.getByRole('button',{name:'Ampliar tablero',exact:true}).click();
  await checkPage(page,label+' expanded crossword');
  await page.getByRole('button',{name:'Tablero completo',exact:true}).click();
  await page.getByTestId('play-options-toggle').click();
  await page.getByTestId('play-options-panel').waitFor();
  assert.equal(await page.getByRole('button',{name:'En papel',exact:true}).filter({visible:true}).count(),phone?0:1);
  assert.equal(await page.getByRole('button',{name:'PDF',exact:true}).filter({visible:true}).count(),phone?0:1);
  await checkPage(page,label+' options');
  await page.getByTestId('play-options-toggle').click();
  await page.getByRole('button',{name:'Osahitz',exact:true}).click();
  await page.getByTestId('learning-home').waitFor();
  await page.getByTestId('resume-game').waitFor();
  await page.reload();
  await page.getByTestId('resume-game').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'),'es',label+' interface preference survives reload');
  await page.getByTestId('resume-game').click();
  await field.waitFor();
  await page.waitForFunction(()=>document.querySelector('#crossword-active-input')?.value==='A');
  assert.equal(await field.inputValue(),'A',label+' resume draft');
  await page.getByTestId('play-options-toggle').click();
  assert.equal(await page.getByTestId('crossword-count-4').getAttribute('aria-pressed'),'true');
  await page.getByTestId('crossword-count-10').click();
  assert.equal(await page.getByTestId('crossword-count-10').getAttribute('aria-pressed'),'true');
  assert.match(await page.getByTestId('crossword-active-count').innerText(),/4 palabras/);
  await page.getByTestId('apply-play-options').click();
  await page.getByTestId('crossword-active-count').filter({hasText:'10 palabras'}).waitFor();
  await checkPage(page,label+' ten-word crossword');
  await page.getByRole('button',{name:'Nueva',exact:true}).click();
  await page.getByTestId('crossword-active-count').filter({hasText:'10 palabras'}).waitFor();
  await page.getByTestId('play-options-toggle').click();
  assert.equal(await page.getByTestId('crossword-count-10').getAttribute('aria-pressed'),'true');
  await page.getByTestId('play-options-toggle').click();
  await page.getByRole('button',{name:'Diccionario',exact:true}).filter({visible:true}).first().click();
  const search=page.locator('#lexiko-query');
  const filters=page.getByTestId('dictionary-filters');
  const toggle=page.getByTestId('dictionary-filter-toggle');
  await search.waitFor();
  assert.equal(await filters.isVisible(),false,label+' filters collapsed by default');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  const first=page.getByTestId('dictionary-entry').first();
  await first.waitFor();
  const firstBox=await first.boundingBox();
  const viewport=page.viewportSize();
  assert.ok(firstBox&&firstBox.y+55<viewport.height,label+' first dictionary word visible without scrolling '+JSON.stringify(firstBox));
  await search.fill('osas*');
  await checkPage(page,label+' dictionary');
  await toggle.click();
  await filters.waitFor();
  await checkPage(page,label+' dictionary filters open');
  const euRadio=filters.getByRole('radio',{name:'Euskara / Euskera',exact:true});
  await filters.locator('label').filter({has:page.getByRole('radio',{name:'Euskara / Euskera',exact:true})}).click();
  assert.ok(await euRadio.isChecked(),label+' visible language selector works');
  await page.getByTestId('dictionary-show-results').click();
  assert.equal(await filters.isVisible(),false);
  await page.getByRole('button',{name:'Quitar filtro de idioma',exact:true}).click();
  assert.equal(await page.getByTestId('dictionary-active-filters').count(),0);
  await page.getByRole('button',{name:'Borrar búsqueda',exact:true}).click();
  assert.equal(await search.inputValue(),'');
  await page.getByTestId('dictionary-entry').first().waitFor();
  await page.getByRole('button',{name:'Euskara / Euskera',exact:true}).click();
  await checkPage(page,label+' dictionary EU');
  await page.getByRole('button',{name:'Gaztelania / Castellano',exact:true}).click();
  await page.locator('.profile-link').click();
  await page.locator('.player-menu').getByText('Aurrerapena').click();
  await page.getByTestId('learning-progress').waitFor();
  await checkPage(page,label+' progress');
  if(phone){
    // The global stylesheet enables smooth scrolling. Measure the settled end position.
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await page.waitForFunction(()=>Math.abs(document.documentElement.scrollHeight-window.innerHeight-window.scrollY)<=2);
    const box=await nav.boundingBox();
    const main=await page.locator('#main-content').boundingBox();
    assert.ok(box&&main&&main.y+main.height<=box.y+2,label+' last content not covered by tab bar '+JSON.stringify({box,main}));
    await nav.getByRole('button',{name:'Inicio',exact:true}).click();
    await page.getByTestId('learning-home').waitFor();
    await page.waitForFunction(()=>scrollY<=2);
    assert.ok(await page.evaluate(()=>scrollY<=2),label+' tab navigation resets scroll');
    await checkPage(page,label+' bottom navigation');
  }else{
    await page.getByRole('button',{name:'Taller de edición e impresión',exact:true}).filter({visible:true}).first().click();
    await page.locator('#gen-title').waitFor();
    await checkPage(page,label+' print studio');
    if(size.width===1440&&label.startsWith('chromium')){
      await page.getByRole('button',{name:'Revistas',exact:true}).filter({visible:true}).first().click();
      await page.locator('#magazine-visual-source').selectOption('servier');
      await page.getByTestId('magazine-add-visual-sheet').click();
      await page.getByTestId('visual-magazine-preview').waitFor();
      assert.ok(await page.getByTestId('visual-magazine-preview').locator('img[src*="/servier/"]').count()>0);
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-testid="visual-magazine-preview"] img')).every(i=>i.complete&&i.naturalWidth>0));
      await page.locator('#magazine-visual-source').selectOption('mixed');
      await page.getByTestId('magazine-add-visual-crossword').click();
      await page.getByTestId('visual-magazine-preview').waitFor();
      await checkPage(page,label+' visual magazine');
      for(const [name,extension,signature] of [['Descargar PDF','.pdf','%PDF-'],['Descargar Word','.docx','PK']]){
        const downloadPromise=page.waitForEvent('download');
        await page.getByRole('button',{name,exact:true}).click();
        const download=await downloadPromise;assert.ok(download.suggestedFilename().endsWith(extension));
        const file=await download.path();assert.ok(file);
        const data=await readFile(file);assert.equal(data.subarray(0,signature.length).toString(),signature);
        assert.ok(data.includes(Buffer.from(extension==='.pdf'?'/Subtype /Image':'word/media/')));
      }
      await page.getByRole('button',{name:'Guardar revista',exact:true}).click();
      await page.getByRole('status').filter({hasText:'Revista guardada'}).waitFor();
      await page.reload();await page.getByTestId('learning-home').waitFor();
      await page.getByRole('button',{name:'Gaztelania / Castellano',exact:true}).click();
      await page.getByRole('button',{name:'Taller de edición e impresión',exact:true}).filter({visible:true}).first().click();
      await page.getByRole('button',{name:'Revistas',exact:true}).filter({visible:true}).first().click();
      await page.locator('#magazine-visual-source').waitFor();
      assert.equal(await page.getByRole('button',{name:'Eliminar página visual',exact:true}).count(),2);
    }
  }
}
async function harreraIntegration(page,label){
  await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v4',JSON.stringify({alias:'Lur',centre:'Salburua'})));
  await page.goto(base+'/tests/browser/harrera.html');
  await page.getByTestId('learning-home').waitFor();
  await page.waitForFunction(()=>document.getElementById('main-content')?.getAttribute('aria-busy')!=='true');
  await page.getByRole('button',{name:'Hiztegia',exact:true}).filter({visible:true}).first().click();
  const search=page.locator('#lexiko-query');
  await search.fill('"integrazio-proba 01"');
  const card=page.locator('[data-entry-code="TEST-HARRERA-01"]');
  await card.waitFor();
  await card.getByTestId('dictionary-examples').locator('summary').click();
  await card.getByTestId('dictionary-collocations').locator('summary').click();
  await card.getByText('Texto sintético example 1',{exact:true}).waitFor();
  await card.getByText('Texto sintético collocation 1',{exact:true}).waitFor();
  await card.getByText('PDF 1 · Test',{exact:false}).waitFor();
  assert.equal(await card.getByText('EVIDENCIA NO PUBLICADA',{exact:false}).count(),0);
  assert.equal(await card.getByText('FUENTE NO PUBLICADA',{exact:false}).count(),0);
  assert.equal(await card.getByText('NO PUBLICAR BORRADOR',{exact:true}).count(),0);
  await checkPage(page,label+' enriched dictionary');
  await card.getByTestId('dictionary-kontsulta').click();
  await page.getByTestId('interactive-game-board').waitFor();
  await page.getByRole('heading',{name:'Proba 1',exact:true}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'Proba 2',exact:true}).count(),0);
  assert.equal(await page.getByText('NO PUBLICAR ESCENARIO',{exact:true}).count(),0);
  await checkPage(page,label+' linked Kontsulta');
  await page.getByTestId('dictionary-return').click();
  await card.waitFor();
  assert.equal(await page.getByTestId('dictionary-entry').count(),1);
  await checkPage(page,label+' exact dictionary return');
  await search.fill('"integrazio-proba 02"');
  const second=page.locator('[data-entry-code="TEST-HARRERA-02"]');
  await second.waitFor();
  await second.getByTestId('dictionary-examples').locator('summary').click();
  await second.getByText('Texto sintético example 1',{exact:true}).waitFor();
  assert.equal(await second.locator('[data-item-code="TEST-example-1"]').count(),1);
}
async function fixtures(page,label){
  for(const game of ['gurutzegrama','hitz_ezkutua','hitz_multzoak','hitzkodea','hitzeraikuntza','osasun_roskoa','osasun_espedientea','hitz_loturak','kontsulta']){
    await page.goto(base+'/tests/browser/fixture.html?game='+game);
    await page.getByTestId(game==='hitz_ezkutua'?'daily-wordle-board':'interactive-game-board').waitFor();
    await checkPage(page,label+' '+game);
    if(['hitzkodea','hitzeraikuntza','osasun_espedientea'].includes(game)&&page.viewportSize().width<768){
      const picker=page.getByRole('combobox',{name:'Actividad',exact:true});
      const first=await picker.inputValue();
      const field=page.getByRole('textbox').filter({visible:true}).first();
      await field.fill('ABC');
      await page.getByRole('button',{name:'Actividad siguiente',exact:true}).click();
      await page.getByRole('button',{name:'Actividad anterior',exact:true}).click();
      assert.equal(await picker.inputValue(),first);
      assert.equal(await field.inputValue(),'ABC',label+' answers survive activity changes');
      await page.locator('.game-actions').scrollIntoViewIfNeeded();
      const dock=await page.locator('.game-actions').boundingBox();
      assert.ok(dock&&dock.y>=0&&dock.y+dock.height<=page.viewportSize().height,label+' controls remain on screen');
    }
    if(game==='kontsulta'){
      const card=page.getByTestId('kontsulta-card');
      const picker=page.getByRole('combobox',{name:'Ejercicio',exact:true});
      const next=page.getByRole('button',{name:'Ejercicio siguiente',exact:true});
      const prev=page.getByRole('button',{name:'Ejercicio anterior',exact:true});
      assert.equal(await card.count(),1,label+' only one conversation');
      assert.equal(await picker.locator('option').count(),13,label+' all 12 exercises and summary');
      assert.equal(await prev.isDisabled(),true);
      assert.doesNotMatch(await card.innerText(),/\bB1\b/);
      const first=await picker.inputValue();
      await card.getByRole('button',{name:/Arratsalde on/}).click();
      await card.getByRole('status').filter({hasText:'Revisa el objetivo comunicativo'}).waitFor();
      await next.click();
      assert.equal(await card.count(),1);
      await prev.click();
      assert.equal(await picker.inputValue(),first);
      assert.equal(await card.getByRole('button',{name:/Arratsalde on/}).getAttribute('aria-pressed'),'true');
      await card.getByRole('button',{name:/Egun on, zer moduz/}).click();
      await card.getByRole('status').filter({hasText:'Respuesta correcta'}).waitFor();
      assert.match(await page.getByTestId('kontsulta-progress').innerText(),/Respondidas: 1\/12 · Correctas: 1\/12/);
      await picker.selectOption({index:11});
      await checkPage(page,label+' Kontsulta last case');
      await next.click();
      const summary=page.getByTestId('kontsulta-summary');
      await summary.waitFor();
      assert.equal(await card.count(),0);
      assert.match(await summary.innerText(),/1\/12 correctas · 0 por revisar · 11 sin responder/);
      assert.equal(await summary.getByRole('button').count(),12);
      await checkPage(page,label+' Kontsulta summary');
      await summary.getByRole('button').first().click();
      assert.equal(await picker.inputValue(),first);
      assert.equal(await card.getByRole('button',{name:/Egun on, zer moduz/}).getAttribute('aria-pressed'),'true');
      // Solutions must also remain paginated.
      await picker.selectOption({index:1});
      await checkPage(page,label+' Kontsulta second case');
    }
    if(game==='hitz_ezkutua'){
      const input=page.getByRole('textbox',{name:'Escribe la palabra'});
      const submit=page.getByRole('button',{name:'Enviar',exact:true});
      const attempts=page.getByTestId('wordle-attempts');
      assert.equal(await input.getAttribute('inputmode'),'none',label+' no duplicate native keyboard');
      await page.getByRole('button',{name:/Definición/}).click();
      const hint=await page.getByTestId('wordle-definition').boundingBox();
      const grid=await page.getByTestId('wordle-grid').boundingBox();
      assert.ok(hint&&grid&&hint.y+hint.height<=grid.y+1,label+' hint does not overlap grid');
      await page.getByRole('button',{name:/Definición/}).click();
      await page.getByText(/Palabras admitidas · /).click();
      await page.getByTestId('wordle-allowed-list').getByText('ABERE',{exact:true}).waitFor({state:'visible'});
      await page.getByTestId('wordle-allowed-list').getByText('BURUA',{exact:true}).waitFor({state:'visible'});
      await page.getByText(/Palabras admitidas · /).click();
      const gridHeight=await page.getByTestId('wordle-grid').evaluate(el=>el.getBoundingClientRect().height);
      assert.ok(gridHeight<=Math.max(310,page.viewportSize().height-380),label+' Wordle grid uses available height');
      await page.getByText('Cómo jugar y teclado',{exact:true}).click();
      await page.getByRole('checkbox',{name:'Usar el teclado del dispositivo',exact:true}).check();
      assert.equal(await page.getByTestId('wordle-keyboard').count(),0);
      assert.equal(await input.getAttribute('inputmode'),'text');
      await page.getByRole('checkbox',{name:'Usar el teclado del dispositivo',exact:true}).uncheck();
      await page.getByText('Cómo jugar y teclado',{exact:true}).click();
      await input.fill('AAAAA');
      await submit.click();
      assert.equal(await input.inputValue(),'AAAAA');
      assert.match(await attempts.innerText(),/0\/6/);
      await page.getByText('Esta palabra no está en el diccionario de OSAHITZ. No pierdes ningún intento.',{exact:true}).waitFor();
      await checkPage(page,label+' rejected Wordle guess');
      await input.fill('ABERE');
      await submit.click();
      assert.equal(await input.inputValue(),'');
      assert.match(await attempts.innerText(),/1\/6/);
      await checkPage(page,label+' wordle feedback');
      await input.fill('ABERE');await submit.click();
      assert.match(await attempts.innerText(),/1\/6/);
      await page.getByText('Ya has utilizado esa palabra. No pierdes ningún intento.',{exact:true}).waitFor();
      await page.reload();
      await page.getByTestId('daily-wordle-board').waitFor();
      assert.match(await attempts.innerText(),/1\/6/);
      await input.fill('EZTUL');
      await submit.click();
      await page.getByText('¡Acertado!',{exact:true}).waitFor();
      assert.match(await attempts.innerText(),/2\/6/);
    }
  }
  await page.goto(base+'/tests/browser/fixture.html?game=gurutzegrama&print=1');
  await page.getByTestId('print-sheet-student').waitFor();
  await checkPage(page,label+' printable preview');
}
try{
  let ready=false;
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await sleep(500);}
  assert.ok(ready,'Vite did not start');
  for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
    const browser=await engine.launch({headless:true});
    try{
      await pictureRecovery(browser,base);
      for(const size of [sizes[2],sizes[7]]){
        await catalogGames(browser,base,size);
        await visualGames(browser,base,size);
      }
      for(const size of [sizes[0],sizes[7]])await primaryCare(browser,base,size,checkPage,name+' '+size.width);
      for(const size of [sizes[0],sizes[7]]){
        const mobile=size.width<600;
        const context=await browser.newContext({viewport:size,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
        try{
          const page=await context.newPage(),errors=[];
          page.on('pageerror',err=>errors.push(err.message));
          await eguneroIntegration(page,name+' '+size.width+'x'+size.height,base,checkPage);
          assert.deepEqual(errors,[]);
          console.log('PASS EGUNERO '+name+' '+size.width+'x'+size.height);
        }finally{await context.close();}
      }

    }finally{await browser.close();}
  }
  for(const [name,engine,viewports] of [['chromium',chromium,sizes],['webkit',webkit,[sizes[0],sizes[2],sizes[4],sizes[6],sizes[7],sizes[8]]]]){
    const browser=await engine.launch({headless:true});
    try{
      // Run the isolated integration first in separate contexts so an unrelated
      // game regression cannot prevent the dictionary/Kontsulta check.
      for(const size of [sizes[0],sizes[7]]){
        const mobile=size.width<600;
        const context=await browser.newContext({viewport:size,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
        try{
          const page=await context.newPage(),errors=[];
          page.on('pageerror',err=>errors.push(err.message));
          await harreraIntegration(page,name+' '+size.width+'x'+size.height);
          assert.deepEqual(errors,[]);
          console.log('PASS HARRERA '+name+' '+size.width+'x'+size.height);
        }finally{await context.close();}
      }
      for(const size of viewports){
        const label=name+' '+size.width+'x'+size.height;
        const mobile=size.width<600||size.height<500;
        const context=await browser.newContext({viewport:size,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror',err=>errors.push(err.message));
        await testApp(page,label);
        if([320,390,768,804,1440].includes(size.width))await fixtures(page,label);
        assert.deepEqual(errors,[],label+' JS errors');
        await context.close();
        console.log('PASS '+label);
      }
    }finally{await browser.close();}
  }
  console.log('Responsive browser checks passed: '+count);
}finally{server.kill();}
