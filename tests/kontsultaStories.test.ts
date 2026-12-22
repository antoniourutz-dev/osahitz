import test from 'node:test';
import assert from 'node:assert/strict';
import {cases,stories} from '../src/kontsulta/content.js';
import {mountGame} from '../src/kontsulta/game.js';
import {buildSectionUrl,parseAppRouteFromSearch} from '../src/utils/urlState';

function setup() {
  const panel={innerHTML:'',focus(){},scrollIntoView(){}};
  const items:Record<string,typeof panel>={main:panel};
  const listeners:Record<string,Function>={};
  const root={
    host:panel, getElementById:(id:string)=>items[id]??={...panel},querySelector:()=>null,
    addEventListener:(id:string,fn:Function)=>{listeners[id]=fn;},
    removeEventListener:(id:string)=>{delete listeners[id];}
  };
  const session={};
  let off=mountGame(root,session);
  function click(act:string){
    assert.ok((panel.innerHTML+items.switcher.innerHTML).includes('data-act="'+act+'"'),act);
    listeners.click({target:{closest:()=>({dataset:{act}})}});
    assert.doesNotMatch(panel.innerHTML,/undefined|NaN/);
  }
  return {panel,click,reopen:()=>{off();off=mountGame(root,session);}};
}

test('Kontsulta route and four encounters per person, including the unexpected',()=>{
  const url=buildSectionUrl('https://osahitz.vercel.app',{section:'kontsulta'});
  assert.equal(parseAppRouteFromSearch(new URL(url).search)?.section,'kontsulta');
  assert.equal(stories.length,9);assert.equal(cases.length,36);
  const {panel,click}=setup();
  let total=0;
  stories.forEach((v,g)=>{
    const ids=cases.flatMap((c,n)=>c.story===g?[n]:[]);
    assert.equal(ids.length,4);
    assert.ok(cases[ids[3]].incident);
    for(const n of ids){
      click('home');click('scene:'+n);
      assert.equal(cases[n].steps.length,3);
      for(const step of cases[n].steps){
        assert.equal(step.choices.length,3);
        assert.equal(new Set(step.choices.map(o=>o[0])).size,3);
        for(const [j,o] of step.choices.entries()){
          total++;
          if(o[1]===true)continue;
          click('pick:'+j);assert.ok(panel.innerHTML.includes(String(o[2])));
        }
        click('pick:'+step.choices.findIndex(o=>o[1]===true));
      }
      assert.ok(panel.innerHTML.includes(cases[n].phrase));
    }
    click('memo:'+g);click('check');
    v.fields.forEach((f,j)=>click('set:'+j+':'+f.ok));click('check');
    assert.ok(panel.innerHTML.includes(v.closing));
  });
  assert.equal(total,324);
});
test('a short shift survives leaving the view and a pair passes a hidden card',()=>{
  const {panel,click,reopen}=setup();
  click('start');assert.match(panel.innerHTML,/slot:/);reopen();click('resumeShift');assert.match(panel.innerHTML,/slot:/);
  click('home');click('duo');assert.doesNotMatch(panel.innerHTML,/Zuretzat bakarrik/);
  click('private');assert.match(panel.innerHTML,/Zuretzat bakarrik/);click('handover');
  assert.doesNotMatch(panel.innerHTML,/Zuretzat bakarrik/);
  click('heard');click('write:0');click('duonext');
});

test('Aneren deia connects a booking, a correction and a handover',()=>{
 const {panel,click}=setup();
 assert.doesNotMatch(panel.innerHTML,/36 egoera|9 istorio/);
 click('call');click('slot:1');click('more');click('part:2');click('replace:0');click('more');
 for(const n of [0,1,2])click('tile:'+n);
 click('verify');click('more');assert.match(panel.innerHTML,/Txanda amaituta/);
});

test('Zure hitzekin offers self-assessment and repeats flagged situations',()=>{
  const {click,panel}=setup();
  click('practice');
  assert.match(panel.innerHTML,/ownLine/);
  click('compare');click('revisit');
  for(let i=0;i<2;i++){click('compare');click('confident');}
  click('rehearse');click('compare');click('confident');
  assert.match(panel.innerHTML,/Primeran!/);
  assert.doesNotMatch(panel.innerHTML,/data-act="rehearse"/);
});
