import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { createEguneroChallenge } from '../src/data/egunero';
import { madridDate } from '../src/data/activityRecords';
import { crosswordCells, visualCardsConflict } from '../src/data/visualLexicon';
import { newEguneroSession, parseEguneroSession, scoreEguneroPartial, scoreEguneroWordle, totalEguneroScore } from '../src/storage/egunero';
import { parseAppRouteFromSearch, buildSectionUrl } from '../src/utils/urlState';

test('Egunero always builds four compact activities from published content, deterministic per Madrid date',()=>{
  const source=activityFixture(), challenge=createEguneroChallenge(source);
  const again=createEguneroChallenge({...source,entries:[...source.entries].reverse(),consultations:[...(source.consultations||[])].reverse()});
  assert.deepEqual(again,challenge);
  assert.equal(challenge.date,madridDate());
  assert.equal(challenge.wordle.word,'EZTUL');
  assert.equal(challenge.crossword.entries.length,2);
  const solutions=crosswordCells(challenge.crossword,{},true);
  assert.equal(solutions.size,challenge.crossword.entries.reduce((n,e)=>n+e.word.length,0)-1);
  assert.ok([...solutions.values()].every(c=>!c.conflict&&c.letter===c.answer));
  assert.ok(challenge.crossword.entries.every(e=>e.word.length>=4&&e.word.length<=7&&e.card.practice));
  assert.equal(challenge.question.options.length,3);
  assert.ok(challenge.question.options.includes(challenge.question.answer));
  assert.equal(challenge.pairs.images.length,3);
  assert.deepEqual(challenge.pairs.images.map(c=>c.id).sort(),challenge.pairs.words.map(c=>c.id).sort());
  for(const p of challenge.pairs.images)assert.ok(challenge.crossword.entries.every(e=>!visualCardsConflict(e.card,p)));
});
test('Egunero refuses unpublished or missing daily word and missing Kontsulta rather than inventing content',()=>{
  const corpus=activityFixture();
  assert.throws(()=>createEguneroChallenge({...corpus,dailyWordle:null}));
  assert.throws(()=>createEguneroChallenge({...corpus,consultations:[]}));
  const blocked={...corpus,entries:corpus.entries.map(e=>e.code===corpus.dailyWordle?.entry_code?{...e,editorial_state:'blocked'}:e)};
  assert.throws(()=>createEguneroChallenge(blocked));
});
test('Egunero scoring is capped at 100, awards partial credit and has no speed penalty',()=>{
  assert.equal(scoreEguneroWordle(['EZTUL'],'EZTUL',false),25);
  assert.equal(scoreEguneroWordle(['ABERE','EZTUL'],'EZTUL',true),18);
  assert.equal(scoreEguneroWordle(['ABERE'],'EZTUL',false),0);
  assert.equal(scoreEguneroPartial(1,2),13);
  assert.equal(scoreEguneroPartial(2,3),17);
  assert.equal(scoreEguneroPartial(3,3),25);
  assert.equal(totalEguneroScore({...newEguneroSession(madridDate(),'id'),scores:[25,25,25,25]}),100);
});
test('Egunero restores partial answers, feedback and completed scores but rejects malformed records and other dates',()=>{
  const date=madridDate(),session={...newEguneroSession(date,'id'),guesses:['ABERE'],hint:true,scores:[21],reviewing:true,crossword:{image:'BESO'}};
  assert.deepEqual(parseEguneroSession(JSON.parse(JSON.stringify(session)),date),session);
  assert.equal(parseEguneroSession(session,'2025-01-01'),null);
  assert.equal(parseEguneroSession({...session,scores:[26]},date),null);
  assert.equal(parseEguneroSession({...session,scores:[0,0,0,0,0]},date),null);
  assert.equal(parseEguneroSession({...session,scores:[25,25,25,25],reviewing:false},date)?.scores.length,4);
});
test('Egunero is a bookmarkable separate learning route',()=>{
  assert.equal(parseAppRouteFromSearch('?section=daily')?.section,'daily');
  assert.equal(buildSectionUrl('https://osahitz.vercel.app/',{section:'daily'}),'https://osahitz.vercel.app/?section=daily');
});
