import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {WordleControls} from '../src/components/WordleControls';
import {activityFixture} from './activityFixture';
import {createEguneroChallenge} from '../src/data/egunero';
import {StudentDictionaryView} from '../src/components/StudentDictionaryView';

const corpus=activityFixture();
const board=createEguneroChallenge(corpus).wordle;
function render(attempts:number,playing=true,nativeKeyboard=false,guess=''){
  return renderToStaticMarkup(createElement(WordleControls,{
    board,eu:attempts===5,attempts,playing,nativeKeyboard,guess,guesses:['ABERE'],
    inputRef:{current:null},soundEnabled:false,setGuess(){},setNotice(){}
  }));
}

test('Both game modes offer all keys, reuse prior feedback and keep independent grid sizes',()=>{
  for(const attempts of [5,6]){
    const html=render(attempts);
    assert.equal(html.match(/data-testid="wordle-key-[A-Z]"/g)?.length,26);
    assert.equal(html.match(/aspect-square/g)?.length,5*attempts);
    assert.match(html,/data-testid="wordle-key-A" data-mark="(present|absent|exact)"/);
    assert.match(html,/wordle-key-delete/);
    assert.match(html,/type="submit" disabled/);
    assert.ok(html.includes(attempts===5?'Bidali':'Enviar'));
    assert.doesNotMatch(render(attempts,true,false,'ABERE'),/type="submit" disabled/);
  }
});
test('Native keyboard and review never duplicate controls',()=>{
  const native=render(5,true,true);
  assert.match(native,/inputMode="text"/i);
  assert.doesNotMatch(native,/wordle-keyboard/);
  assert.doesNotMatch(render(5,false),/<input|<button/);
});
test('A direct dictionary lookup offers return and practice only for eligible terms',()=>{
  const props={lang:'es' as const,corpus,savedCodes:[],onToggleSaved(){},onPracticeSpecialty(){},onReturnDaily(){}};
  const page=renderToStaticMarkup(createElement(StudentDictionaryView,props));
  assert.match(page,/Volver a Egunero/);
  assert.match(page,/data-testid="practice-results"/);
  const excludedCodes=corpus.entries.map(e=>e.code);
  assert.doesNotMatch(renderToStaticMarkup(createElement(StudentDictionaryView,{...props,excludedCodes})),/data-testid="practice-results"/);
});
