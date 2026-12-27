import test from 'node:test';
import assert from 'node:assert/strict';
import {allGroupIds,createEmptyCorpus,filterEligibleEntries} from '../src/data/oposikAdapter';
import {applyRelease,firstTeachingEdition} from '../src/data/lexicon/education';
import {guideEntries} from '../src/data/lexicon/guideEntries';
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
test('the first teaching edition retains all original clues and hold decisions for replay',()=>{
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

test('guide entries resolve ten previous holds without double-counting aliases or exposing answers',()=>{
  const held=new Set(cards.filter(r=>r[6]).map(r=>r[0]));
  const clues=new Set(cards.filter(r=>r[4]).map(r=>normalizeAnswer(r[4])));
  for(const row of guideEntries){
    assert.ok(held.delete(row.code),row.code);
    assert.ok(isValidDefinitionClue({clue:row.clue},row.eu,'eu'));
    assert.ok(isValidDefinitionClue({clue:row.es},row.eu,'es'));
    assert.match(row.url,/^https:\/\//);
    clues.add(normalizeAnswer(row.clue));
  }
  assert.equal(clues.size,666);
  assert.deepEqual(decisions.filter(r=>held.has(r[0])).map(r=>r[1]).sort(),['arnas','sepsi']);
  const meaning=(eu:string)=>guideEntries.find(r=>r.eu===eu)!.es;
  assert.match(meaning('terapia gidatu'),/psicoterapia/);
  assert.match(meaning('neurosi profesional'),/histórica/);
  assert.match(meaning('depresio emozional'),/glosario/);
  assert.match(meaning('igual'),/coloquial/);
  assert.equal(meaning('fasziola'),'duela hepática');
});

test('guide release gates the original sense and restores the preceding teaching edition',async()=>{
  const raw=fixture();
  const code='OS-G14-168211D71B72A4942A';
  raw.entries.push({code,lemma_eu:'nomina-tarte',meaning_es:'tramo de nómina',
    definition_eu:'Soldataren kalkuluan bereizten den epe edo zenbateko-zatia.',
    entry_type:'IZENA',category_general:'Test',status:'published',area:'GIZA BALIABIDEAK',
    editorial_state:'reviewed',metadata:{publication_authorized:'true'}});
  const old=firstTeachingEdition(raw),saved=structuredClone(old);
  const latest=applyRelease(raw);
  assert.equal(applyRelease(old),latest);
  assert.equal(applyRelease(latest),latest);
  assert.deepEqual(saved,old);
  assert.deepEqual(dailyCorpus(latest),dailyCorpus(old));
  assert.equal(reviewedPairPool(old,translate).some(x=>x.code===code),false);
  const taught=reviewedPairPool(latest,translate).find(x=>x.code===code)!;
  assert.equal(taught.metadata?.holdReason,undefined);
  assert.equal(taught.metadata?.publication_authorized,'true');
  assert.equal(taught.metadata?.sourceDefinitionRestricted,true);
  assert.equal(eligibleSolution(taught),false);
  for(const cfg of [options,translate]){
    const board=generateGame(old,cfg);
    const replay=await restoreChallengeGame(latest,await createChallengeSpec(board,old));
    assert.deepEqual(replay.board,board.board);
    assert.deepEqual(replay.clues,board.clues);
    assert.deepEqual(replay.solutions,board.solutions);
  }
  const changed=structuredClone(raw);
  changed.entries[changed.entries.length-1].definition_eu='Aldaketa';
  assert.ok(!reviewedPairPool(applyRelease(changed),translate).some(x=>x.code===code));
});
