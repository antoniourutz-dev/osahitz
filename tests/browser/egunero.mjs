import assert from 'node:assert/strict';

/** Full route + UI integration, synthetic published fixture, no live mutations. */
export async function eguneroIntegration(page,label,base,checkPage){
  await page.addInitScript(()=>localStorage.setItem('osahitz-centres-demo-v3',JSON.stringify({alias:'Lur',centre:'Salburua'})));
  await page.goto(base+'/tests/browser/egunero.html');
  await page.getByTestId('egunero-start').waitFor();
  await page.getByRole('button',{name:'Gaztelania / Castellano',exact:true}).click();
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
  await input.fill('AAAAA');
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.getByText('Esa palabra no está en el diccionario. No pierdes un intento.').waitFor();
  await input.fill('ABERE');
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.reload();
  await page.getByTestId('egunero-round-0').waitFor();
  await page.getByLabel(/A · /).first().waitFor();
  await checkPage(page,label+' Egunero Wordle restored');
  await input.fill(expected.word);
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.getByText('+21/25',{exact:true}).waitFor();
  await page.getByTestId('egunero-next').click();

  const fields=page.getByTestId('egunero-cross-answer');
  await fields.first().waitFor();
  assert.equal(await fields.count(),2);
  await fields.first().fill(expected.crossword[0]);
  await page.reload();
  await fields.first().waitFor();
  assert.equal(await fields.first().inputValue(),expected.crossword[0]);
  await fields.last().fill(expected.crossword[1]);
  await checkPage(page,label+' Egunero crossword');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  await page.getByText('+25/25',{exact:true}).waitFor();
  await page.getByTestId('egunero-next').click();

  await page.getByTestId('egunero-round-2').waitFor();
  await page.getByRole('radio',{name:expected.question,exact:true}).check();
  await page.getByRole('button',{name:'Euskara / Euskera',exact:true}).click();
  assert.ok(await page.getByRole('radio',{name:expected.question,exact:true}).isChecked());
  await page.getByRole('button',{name:'Gaztelania / Castellano',exact:true}).click();
  await checkPage(page,label+' Egunero Kontsulta');
  await page.getByRole('button',{name:'Comprobar',exact:true}).click();
  await page.getByText('+25/25',{exact:true}).waitFor();
  await page.getByTestId('egunero-next').click();

  await page.getByTestId('egunero-round-3').waitFor();
  await checkPage(page,label+' Egunero pairs');
  for(let i=0;i<expected.pairs.length;i++){
    await page.getByTestId('egunero-pair-image').nth(i).click();
    await page.getByTestId('egunero-pair-word').nth(expected.pairs[i]).click();
  }
  await page.getByRole('button',{name:'Comprobar · 3/3',exact:true}).click();
  await page.getByText('+25/25',{exact:true}).waitFor();
  await page.getByTestId('egunero-next').click();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),'96');
  await checkPage(page,label+' Egunero result');
  await page.reload();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),'96');
  await page.getByRole('button',{name:'Volver al inicio',exact:true}).click();
  await page.getByTestId('egunero-start').waitFor();
  assert.match(await page.getByTestId('egunero-start').innerText(),/Ver resultado/);
  await page.getByTestId('egunero-start').click();
  await page.getByTestId('egunero-result').waitFor();
  assert.equal(await page.getByTestId('egunero-total').innerText(),'96');
}
