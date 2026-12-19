import test from 'node:test';
import assert from 'node:assert/strict';
import {areas, initialFilters, matchingCards, topicOf} from '../src/data/kontsultaFilters';

const cards=['time','body','time'].map((topic,i)=>({
  id:String(i),scenarioCode:'OSAHITZ-K2-'+topic+'-'+i,sourceCode:i===2?'OSK-OSMENT':'OSK-PEDIA-GIDA',answer:'Bai',
}));
const answers={'0':'Bai','1':'Ez'};
test('Kontsulta: 14 areas, old and new scenarios and unknown future cases',()=>{
  assert.equal(Object.keys(areas).length,14);
  assert.equal(topicOf('OSAHITZ-OS-KONT-HAR-003'),'time');
  assert.equal(topicOf(cards[1].scenarioCode),'body');
  assert.equal(topicOf('future'),'other');
});
test('Kontsulta: combining area, situation and status preserves responses and order',()=>{
  const filters={area:'OSK-PEDIA-GIDA',topic:'body',state:'review'};
  assert.deepEqual(matchingCards(cards,filters,answers),[cards[1]]);
  assert.deepEqual(matchingCards(cards,{...filters,state:'correct'},answers),[]);
  assert.deepEqual(matchingCards(cards,{...initialFilters,state:'pending'},answers),[cards[2]]);
  assert.deepEqual(matchingCards(cards,initialFilters,answers),cards);
  assert.deepEqual(answers,{'0':'Bai','1':'Ez'});
});

test('Centre conversations combine with level, subject, area and progress filters',()=>{
  const centre={...cards[0],id:'3',scenarioCode:'OSAHITZ-K3-meds-001',level:'B2'};
  const all=[...cards,centre];
  const filters={...initialFilters,collection:'centre',level:'B2',area:centre.sourceCode,topic:'meds',state:'pending'};
  assert.deepEqual(matchingCards(all,filters,answers),[centre]);
  assert.deepEqual(matchingCards(all,{...filters,level:'A2'},answers),[]);
  assert.deepEqual(matchingCards(all,filters,{...answers,'3':'Bai'}),[]);
  assert.deepEqual(matchingCards(all,initialFilters,answers),all);
});
