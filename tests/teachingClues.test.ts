import test from 'node:test';
import assert from 'node:assert/strict';
import {allGroupIds,createEmptyCorpus,filterEligibleEntries} from '../src/data/oposikAdapter';
import {applyRelease} from '../src/data/lexicon/education';
import {applyRelease as former} from '../src/data/lexicon/review';
import {eligibleSolution} from '../src/data/lexicon/core';
import {dailyCorpus} from '../src/data/lexicon/origin';
import {generateGame,validateGame} from '../src/engines/registry';
import {isValidDefinitionClue,normalizeAnswer} from '../src/engines/prng';
import {gradeNewGame,reviewedPairPool,wordleDictionary} from '../src/engines/newGames';
import {createChallengeSpec,restoreChallengeGame} from '../src/utils/challengeLink';
import cards from '../src/data/lexicon/education.json';
import phrases from '../src/data/lexicon/contextual.json';
import holds from '../src/data/lexicon/pairHolds.json';
import decisions from '../src/data/lexicon/wordReviews.json';

const options={gameType:'hitz_loturak' as const,seed:'EDUCATION-01',title:'Hitz loturak',
  wordCount:6,difficulty:'ertaina' as const,clueLang:'eu' as const,includePhrases:false,
  selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],includedCodes:[],excludedCodes:[],allowProvisionalSpecialties:true};
const translate={...options,clueLang:'es' as const,includePhrases:true};
function fixture(){
  const raw=createEmptyCorpus();
  const anchors=new Set(['OS-C023',...phrases.map(row=>row[1])]);
  for(const code of anchors)raw.entries.push({code,lemma_eu:'jatorria',meaning_es:'origen',definition_eu:'Oinarria.',
    area:'ZELADOREAK',category_general:'Test',entry_type:'term',status:'published',editorial_state:'reviewed'});
  for(const [code,lemma_eu,meaning_es] of decisions.slice(9,22))raw.entries.push({
    code,lemma_eu,meaning_es,definition_eu:'',entry_type:'term',area:'ZELADOREAK',category_general:'Test',
    editorial_state:'reviewed',status:'published',metadata:{publication_authorized:false}
  });
  return raw;
}
test('every referral has a disposition, unique educational clue or a reason for holding',()=>{
  const keys=(rows:string[][])=>new Set(rows.map(r=>r[0]));
  const approved=cards.filter(row=>row[4]);
  assert.deepEqual(keys(cards),keys(decisions.filter(r=>r[7]==='hold'||r[7]==='pair')));
  assert.equal(cards.length,668);
  assert.equal(approved.length,656);
  assert.equal(new Set(approved.map(r=>normalizeAnswer(r[4]))).size,656);
  assert.equal(cards.filter(r=>r[6]).length,12);
  for(const [code,,newEU,newES,clue,prompt,reason] of cards){
    const row=decisions.find(r=>r[0]===code)!;
    const eu=newEU||row[4]||row[1],es=newES||row[5]||row[2];
    assert.notEqual(!!clue,!!reason);
    if(reason)continue;
    assert.ok(isValidDefinitionClue({clue},eu,'eu'),code);
    assert.ok(isValidDefinitionClue({clue:prompt||es},eu,'es'),code);
  }
  assert.equal(phrases.length,40);
  assert.deepEqual(keys(phrases),new Set(holds.map(row=>'OH26-'+row[0])));
  for(const [code,,eu,es,note] of phrases){
    assert.ok(note&&isValidDefinitionClue({clue:es},eu,'es'),code);
    if(/hondar-eskizofrenia|eskizofrenia paranoide|eskizofrenia desorganizatu|psikosi funtzional|shock-terapia/.test(eu))
      assert.match(es,/históri|antigu/);
  }
});
test('teaching clues are separate from the clinical record, guessed words and daily targets',()=>{
  const raw=fixture(),before=former(raw),snapshot=structuredClone(before);
  const c=applyRelease(raw);
  assert.deepEqual(snapshot,before);
  assert.equal(applyRelease(c),c);
  assert.deepEqual(dailyCorpus(c),dailyCorpus(before));
  assert.deepEqual(wordleDictionary(c,5),wordleDictionary(before,5));
  const usable=filterEligibleEntries(c).entries.filter(e=>e.metadata?.reviewUse==='education');
  assert.equal(usable.length,13);
  assert.equal(c.entries.filter(e=>e.metadata?.contextReviewed).length,40);
  for(const item of usable){
    assert.equal(item.metadata?.publication_authorized,false);
    assert.equal(eligibleSolution(item),false);
  }
  for(const opts of [options,translate]){
    const game=generateGame(c,{...opts,restrictToIncludedCodes:true,includedCodes:usable.map(e=>e.code)});
    assert.equal(gradeNewGame(game,game.solutions).scorePct,100);
    assert.equal(validateGame(game).valid,true);
    assert.ok(game.clues.every(q=>opts===translate?!q.definition_eu:q.clue===q.definition_eu));
  }
});
test('revisions of source material do not silently inherit teaching approval',()=>{
  const raw=fixture();
  const changed=raw.entries.slice(-5);
  changed[0].status='archived';
  changed[1].editorial_state='blocked';
  changed[2].definition_eu='Changed';
  changed[3].lemma_eu='aldaketa';
  changed[4].metadata={publication_authorized:true};
  const edition=applyRelease(raw);
  const changedCodes=new Set(changed.map(e=>e.code));
  assert.ok(!edition.entries.some(e=>changedCodes.has(e.code)&&e.metadata?.reviewUse==='education'));
  assert.ok(!reviewedPairPool(edition,translate).some(e=>e.code===changed[1].code));
});
test('prior and current translation boards restore identical prompts, tiles and answers',async()=>{
  const raw=fixture(),before=former(raw),after=applyRelease(raw);
  for(const c of [before,after]){
    const board=generateGame(c,translate);
    const restored=await restoreChallengeGame(after,await createChallengeSpec(board,c));
    assert.deepEqual(restored.board,board.board);
    assert.deepEqual(restored.clues,board.clues);
    assert.deepEqual(restored.solutions,board.solutions);
  }
});
