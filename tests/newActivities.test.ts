import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { activityFixture } from './activityFixture';
import { allGroupIds } from '../src/data/oposikAdapter';
import { madridDate, parseKontsultaScenario } from '../src/data/activityRecords';
import { WORDLE_GENERAL_GUESSES } from '../src/data/wordleGeneral';
import { isWordleGuessAllowed, wordleDictionary, wordleFeedback, wordleKeyboardFeedback } from '../src/engines/newGames';
import { generateGame, gradeGame, validateGame } from '../src/engines/registry';
import { getDailyChallengeSpec } from '../src/storage/playerProgress';
import { restoreWordleSession } from '../src/components/DailyWordleBoard';
import { assertGameSnapshot, DEFAULT_PRINT_SETTINGS } from '../src/storage/editorialLibrary';
import { PrintSheetPreview } from '../src/components/PrintSheetPreview';
import { buildGamePdfBytes } from '../src/exporters/pdfExporter';
import type { GameType, GameConfig } from '../src/types/osasun';
const config=(gameType:GameType,seed='TEST'):GameConfig=>({gameType,seed,title:'Test',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:6,difficulty:'ertaina',includePhrases:false,clueLang:'eu',excludedCodes:[],includedCodes:[]});
test('Madrid day changes at local midnight including DST',()=>{
  assert.equal(madridDate(new Date('2026-07-01T22:00:00Z')),'2026-07-02');
  assert.equal(madridDate(new Date('2026-12-01T23:00:00Z')),'2026-12-02');
  assert.equal(madridDate(new Date('2026-12-01T22:59:59Z')),'2026-12-01');
  assert.equal(getDailyChallengeSpec('2026-12-06').gameType,'hitz_ezkutua');
});
test('Wordle consumes repeated letters exactly once',()=>{
  assert.deepEqual(wordleFeedback('KAKAO','AAAAA'),['absent','exact','absent','exact','absent']);
  assert.deepEqual(wordleFeedback('KAKAO','AKKAA'),['present','present','exact','exact','absent']);
});
test('daily calendar ignores filters and random seeds; missing or stale calendar fails closed',()=>{
  const c=activityFixture();
  const a=generateGame(c,config('hitz_ezkutua','a'));
  const b=generateGame(c,{...config('hitz_ezkutua','b'),selectedGroupIds:[],excludedCodes:[c.entries[0].code]});
  assert.equal(a.id,b.id);assert.deepEqual(a.board,b.board);
  assert.throws(()=>generateGame({...c,dailyWordle:null},config('hitz_ezkutua')));
  assert.throws(()=>generateGame({...c,dailyWordle:{...c.dailyWordle!,play_date:'2020-01-01'}},config('hitz_ezkutua')));
  assert.equal(a.board.kind,'hitz_ezkutua');if(a.board.kind!=='hitz_ezkutua')throw Error('wrong board');
  assert.equal(a.board.length,5);
  assert.equal(restoreWordleSession({guesses:[a.board.word,'XXXXX'],result:'playing'},a.board).result,'won');
  assert.equal(restoreWordleSession({guesses:Array(8).fill('XXXXX')},a.board).guesses.length,0);
  assert.equal(restoreWordleSession({guesses:Array(6).fill('XXXXX'),result:'lost'},a.board).result,'playing');
  assert.equal(restoreWordleSession({guesses:['XXXXX','ZAURI','XXXXXXXX']},a.board).guesses.length,1);
  assert.equal(restoreWordleSession({guesses:Array(8).fill('ZAURI')},a.board).guesses.length,6);
  assert.equal(restoreWordleSession({guesses:Array(6).fill('ZAURI')},a.board).result,'lost');
  assert.throws(()=>buildGamePdfBytes(a,{teacher:true,settings:DEFAULT_PRINT_SETTINGS,lang:'eu'}));
});
test('Consultation rejects drafts and options that do not match the recorded turn',()=>{
  const c=activityFixture(),s=c.consultations![0];
  assert.ok(parseKontsultaScenario(s));
  assert.equal(parseKontsultaScenario({...s,status:'draft'}),null);
  const broken=structuredClone(s);broken.tasks[0].correct_option_id='C';
  assert.equal(parseKontsultaScenario(broken),null);
  assert.throws(()=>generateGame({...c,consultations:[]},config('kontsulta')));
  assert.throws(()=>generateGame(c,{...config('kontsulta'),selectedGroupIds:[],selectedSpecialtyCodes:['neumologia']}));
});
test('Domino and consultation snapshots survive validation and print with options',()=>{
  const c=activityFixture();
  for(const type of ['hitz_loturak','kontsulta'] as const){
    const game=generateGame(c,config(type));assertGameSnapshot(game);
    assert.ok(validateGame(game).valid);assert.equal(gradeGame(game,game.solutions).scorePct,100);
    const html=renderToStaticMarkup(createElement(PrintSheetPreview,{game,settings:DEFAULT_PRINT_SETTINGS,teacher:false,lang:'es'}));
    assert.ok(html.includes('Inicio')||html.includes('Prueba'));
    const bytes=buildGamePdfBytes(game,{teacher:false,settings:DEFAULT_PRINT_SETTINGS,lang:'es'});
    assert.ok(bytes.length>1000);
  }
});

test('Wordle accepts exact eligible clinical and licensed general lemmas of the requested length',()=>{
  const c=activityFixture(),base=c.entries[0];
  const extended={...c,entries:[...c.entries,
    {...base,code:'TEST-DRAFT',lemma_eu:'ABCDE',status:'draft' as const},
    {...base,code:'TEST-BLOCKED',lemma_eu:'FGHIJ',editorial_state:'blocked'},
    {...base,code:'TEST-ARCHIVED',lemma_eu:'KLMNO',status:'archived' as const},
    {...base,code:'TEST-SPACE',lemma_eu:'ab cde'},
    {...base,code:'TEST-HYPHEN',lemma_eu:'ab-cde'},
    {...base,code:'TEST-ACCENT',lemma_eu:'abcde\u0301'},
    {...base,code:'TEST-VALID',lemma_eu:' PQRST '},
    {...base,code:'TEST-DUPLICATE',lemma_eu:'pqrst'},
  ]};
  const words=wordleDictionary(extended,5);
  assert.ok(words.includes('ZAURI'));assert.ok(words.includes('PQRST'));
  assert.equal(words.filter(w=>w==='PQRST').length,1);
  for(const w of ['ABCDE','FGHIJ','KLMNO','XXXXX','AB-CDE','BIHOTZ'])assert.ok(!words.includes(w),w);
  const game=generateGame(extended,config('hitz_ezkutua'));
  if(game.board.kind!=='hitz_ezkutua')throw Error('wrong board');
  assert.ok(isWordleGuessAllowed(game.board,game.board.word));
  assert.ok(isWordleGuessAllowed(game.board,'ZAURI'));
  assert.ok(!isWordleGuessAllowed(game.board,'XXXXX'));
  assert.ok(!isWordleGuessAllowed(game.board,'BIHOTZ'));
  assert.ok(!validateGame({...game,board:{...game.board,allowedGuesses:['ZAURI']}}).valid);
  assert.throws(()=>generateGame({...extended,entries:extended.entries.map(e=>e.code===c.dailyWordle!.entry_code?{...e,editorial_state:'blocked'}:e)},config('hitz_ezkutua')));
  assert.throws(()=>generateGame({...extended,dailyWordle:{...c.dailyWordle!,word_eu:'ZAURI'}},config('hitz_ezkutua')));
});


test('Wordle keyboard preserves the strongest known status across duplicate letters and guesses',()=>{
  assert.deepEqual(wordleKeyboardFeedback('KAKAO',['AAAAA','AKKAA']),{A:'exact',K:'exact'});
  assert.deepEqual(wordleKeyboardFeedback('KAKAO',['AKKAA','XXXXX']),{A:'exact',K:'exact',X:'absent'});
  assert.equal(wordleKeyboardFeedback('KAKAO',['OKKKK']).O,'present');
});

 test('general guesses are separate from the medical daily calendar',()=>{
 const c=activityFixture();assert.equal(WORDLE_GENERAL_GUESSES.length,2189);
 assert.equal(new Set(WORDLE_GENERAL_GUESSES).size,2189);
 assert.ok(WORDLE_GENERAL_GUESSES.every(w=>/^[A-Z]{5}$/.test(w)));
 assert.ok(wordleDictionary(c,5).includes('BURUA'));assert.ok(!wordleDictionary(c,5).includes('OSASU'));assert.ok(wordleDictionary(c,5).includes('ABERE'));assert.ok(wordleDictionary(c,5).includes('DOINU'));assert.ok(wordleDictionary(c,5).includes('JAUZI'));assert.ok(wordleDictionary(c,5).includes('ZORTE'));assert.ok(!wordleDictionary(c,6).includes('ABERE'));
 const game=generateGame(c,config('hitz_ezkutua'));
 if(game.board.kind!=='hitz_ezkutua')throw Error('wrong board');
 for (const word of WORDLE_GENERAL_GUESSES) assert.ok(isWordleGuessAllowed(game.board,word),word);
 assert.ok(isWordleGuessAllowed(game.board,'ABERE'));assert.ok(isWordleGuessAllowed(game.board,'DOINU'));assert.notEqual(game.board.word,'ABERE');
 assert.throws(()=>generateGame({...c,dailyWordle:{...c.dailyWordle!,word_eu:'ABERE'}},config('hitz_ezkutua')));
 const held={...c,entries:[...c.entries,{...c.entries[0],code:'TEST-HOLD-GENERAL',lemma_eu:'abere',editorial_state:'blocked'}]};
 assert.ok(!wordleDictionary(held,5).includes('ABERE'));
});
