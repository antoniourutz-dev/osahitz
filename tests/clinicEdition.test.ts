import test from 'node:test';
import assert from 'node:assert/strict';
import {allGroupIds,createEmptyCorpus,filterEligibleEntries} from '../src/data/oposikAdapter';
import {applyRelease,guideEdition} from '../src/data/lexicon/education';
import {dailyCorpus} from '../src/data/lexicon/origin';
import {eligibleSolution} from '../src/data/lexicon/core';
import {STUDY_AREAS} from '../src/data/studyAreas';
import {openingChoices,openingWords} from '../src/data/wordleCoach';
import {generateGame,gradeGame,validateGame} from '../src/engines/registry';
import {isValidDefinitionClue,normalizeAnswer} from '../src/engines/prng';
import {wordleDictionary} from '../src/engines/newGames';
import {createChallengeSpec,restoreChallengeGame} from '../src/utils/challengeLink';
import type {HitzEzkutuaBoard} from '../src/types/osasun';
import cards from '../src/data/lexicon/clinic.json';
import crossings from '../src/data/lexicon/crossings.json';
import guesses from '../src/data/lexicon/extraGuesses.json';
import targets from '../src/data/lexicon/daily.json';

const options={gameType:'hitz_loturak' as const,seed:'CLINIC-01',title:'Hitz loturak',
  wordCount:6,difficulty:'ertaina' as const,clueLang:'eu' as const,includePhrases:false,
  selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],includedCodes:[],excludedCodes:[],allowProvisionalSpecialties:true};
function fixture(){
  const raw=createEmptyCorpus();
  raw.entries.push({code:'OS-C023',lemma_eu:'jatorria',meaning_es:'origen',definition_eu:'Oinarria.',
    area:'ZELADOREAK',category_general:'Test',entry_type:'term',status:'published',editorial_state:'reviewed'});
  return raw;
}

test('clinic cards preserve the previous dictionary and daily series and respect upstream holds',()=>{
  const raw=fixture(),old=guideEdition(raw),saved=structuredClone(old),c=applyRelease(raw);
  assert.deepEqual(old,saved);
  assert.equal(applyRelease(c),c);
  assert.deepEqual(dailyCorpus(c),dailyCorpus(old));
  const added=c.entries.filter(e=>e.metadata?.practiceClinic);
  assert.equal(added.length,240);
  assert.equal(added.filter(e=>e.entry_type==='collocation').length,48);
  assert.equal(new Set(added.map(e=>normalizeAnswer(e.lemma_eu))).size,240);
  assert.equal(new Set(added.map(e=>normalizeAnswer(e.definition_eu))).size,240);
  assert.ok(!added.some(eligibleSolution));
  for(const [id,,,eu,es,clue,cue] of cards){
    assert.ok(isValidDefinitionClue({clue},eu,'eu'),id);
    assert.ok(isValidDefinitionClue({clue:cue||es},eu,'es'),id);
  }
  const changed=fixture();
  changed.entries.push({...changed.entries[0],code:'HOLD',lemma_eu:cards[0][3],editorial_state:'blocked'});
  assert.ok(!applyRelease(changed).entries.some(e=>e.code==='OH26-C-'+cards[0][0]));
});

test('each study area offers four new playable verbs with matching complements',()=>{
  const c=applyRelease(fixture()),seen=new Set<string>();
  for(const area of STUDY_AREAS){
    const config={...options,selectedGroupIds:[area.id]};
    const includedCodes=filterEligibleEntries(c,config).entries.filter(e=>e.metadata?.practiceClinic).map(e=>e.code);
    includedCodes.forEach(code=>seen.add(code));
    const game=generateGame(c,{...config,gameType:'aditz_zirkuitua',wordCount:4,restrictToIncludedCodes:true,includedCodes});
    assert.ok(game.board.kind==='aditz_zirkuitua');
    assert.equal(game.board.pairs.length,4,area.id);
    assert.ok(validateGame(game).valid);
    assert.equal(gradeGame(game,game.solutions).scorePct,100);
  }
  assert.equal(seen.size,240);
});

test('extra forms are exact five-letter guesses, excluding blocked terms and respecting saved boards',()=>{
  const raw=fixture(),legacy=wordleDictionary(raw,5,false),extended=wordleDictionary(raw,5);
  assert.equal(new Set(guesses).size,327);
  assert.ok(guesses.every(w=>/^[A-Z]{5}$/.test(w)&&extended.includes(w)&&!legacy.includes(w)));
  assert.ok(legacy.every(w=>extended.includes(w)));
  assert.deepEqual(wordleDictionary(raw,4),wordleDictionary(raw,4,false));
  raw.entries.push({...raw.entries[0],code:'BLOCK',lemma_eu:guesses[0],editorial_state:'blocked'});
  assert.ok(!wordleDictionary(raw,5).includes(guesses[0]));
  const board={word:'AFARI',length:5,playDate:'2026-12-30',allowedGuesses:['AFARI','AHATE']} as HitzEzkutuaBoard;
  assert.deepEqual(openingWords(board),[['AHATE','pato']]);
  for(const playDate of ['2026-12-30','2026-12-31']){
    const small={...board,playDate,word:'ZAURI',allowedGuesses:['ZAURI','HEZUR','GIHAR']};
    assert.deepEqual(openingWords(small).map(([word])=>word),['HEZUR','GIHAR']);
  }
  const masked={...board,word:'',allowedGuesses:extended};
  const excluded=new Set(targets.map(([,w])=>w.toUpperCase()));
  assert.ok(openingChoices(masked).length>3);
  assert.ok(openingChoices(masked).every(([w])=>!excluded.has(w)&&extended.includes(w)));
  assert.notDeepEqual(openingWords(masked,0),openingWords(masked,1));
});

test('auxiliary words have independent clues and previous challenge links replay unchanged',async()=>{
  assert.equal(new Set(crossings.map(([word])=>word)).size,160);
  for(const [word,es,clue] of crossings){
    assert.match(word,/^[A-Z]{3,7}$/);
    assert.ok(es&&clue&&!normalizeAnswer(clue).includes(word),word);
  }
  const raw=fixture(),old=guideEdition(raw),latest=applyRelease(raw);
  for(const c of [old,latest]){
    const game=generateGame(c,options);
    const restored=await restoreChallengeGame(latest,await createChallengeSpec(game,c));
    assert.deepEqual(restored.board,game.board);
    assert.deepEqual(restored.clues,game.clues);
    assert.deepEqual(restored.solutions,game.solutions);
  }
});

test('new Korapilo boards give auxiliary clues without weakening uniqueness',()=>{
  const c=applyRelease(fixture());
  let checked=0;
  for(const seed of ['KOR-01','KOR-02','KOR-03']){
    const game=generateGame(c,{...options,seed,gameType:'hitz_korapiloak',wordCount:4});
    assert.ok(game.board.kind==='hitz_korapiloak');
    assert.ok(game.board.uniqueSolutionVerified);
    assert.ok(validateGame(game).valid);
    for(const slot of game.board.slots.filter(s=>!s.sourceCode)){
      assert.ok(slot.supportClue);
      assert.equal(slot.supportClue,crossings.find(([word])=>word===slot.word)?.[2]);
      checked++;
    }
  }
  assert.ok(checked>0);
});
