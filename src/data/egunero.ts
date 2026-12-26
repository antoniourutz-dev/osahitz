import {dailyCorpus} from './lexicon/origin';
import type { EguneroSession } from '../storage/egunero';
import type { CorpusSnapshot, GameConfig, HitzEzkutuaBoard } from '../types/osasun';
import { madridDate } from './activityRecords';
import { allGroupIds } from './oposikAdapter';
import { generateNewGame } from '../engines/newGames';
import { shortHash, shuffleDeterministic, createSeededRng } from '../engines/prng';
import { freshCrossword, isServier, practiceVisualCards, visualCards, visualCardsConflict, visualGridWord, visualPairs, type VisualCard, type VisualCrossword, type VisualPairRound } from './visualLexicon';

import {imageRiddles,mergeRiddles,miniSoup,parseRiddles,quickTerms,type ImageObject,type Riddle} from './quickGames';
import {type Soup} from '../engines/dailySoup';
import examples from './jeroglificos.json';

export type EditionContext = {musai?:VisualCard[];privateOnly?:boolean;images?:ImageObject[];root?:string;recent?:{words:string[];rebus?:string}[]};
export interface EguneroChallenge {
  date: string;
  id: string;
  wordle: HitzEzkutuaBoard;
  crossword: VisualCrossword;
  rebus: Riddle;
  soup: Soup & {terms:{code:string;eu:string;es:string}[]};
  pairs: VisualPairRound;
}

/** Daily, language-independent seed; existing publication and visual eligibility rules remain authoritative. */
export function createEguneroChallenge(corpus: CorpusSnapshot,{musai,images=[],privateOnly=false,root="",recent=[]}:EditionContext={}): EguneroChallenge {
  corpus=dailyCorpus(corpus);
  const date = madridDate();
  const seed = 'EGUNERO-v2:' + date;
  const config: GameConfig = {
    gameType: 'hitz_ezkutua', title: 'Osahitz Egunero', seed, selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [],
    wordCount: 1, difficulty: 'ertaina', clueLang: 'eu', includePhrases: false,
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
  };
  const wordle = generateNewGame(corpus, config).board;
  if(wordle.kind!=='hitz_ezkutua')throw Error('Missing daily word');
  const custom=imageRiddles(images,root);
  const deck=privateOnly?custom:mergeRiddles(custom,parseRiddles(examples,'/jeroglificos'));
  const history=recent.map(day=>day.rebus);
  const age=(id:string)=>history.includes(id)?history.indexOf(id):Infinity;
  // Shuffle ties, then choose the least recently seen puzzle. One frozen
  // edition prevents a new upload from changing a game already in progress.
  const rebus=shuffleDeterministic(deck,createSeededRng(seed+':rebus'))
    .filter(r=>![wordle.word,wordle.word+'A'].includes(visualGridWord(r.answer)))
    .sort((a,b)=>age(b.id)-age(a.id))[0];
  if(!rebus)throw Error('Missing rebus');
  const reserved=new Set([wordle.word,visualGridWord(rebus.answer),visualGridWord(rebus.answer.replace(/a$/,''))]);
  const cards=practiceVisualCards(visualCards(corpus,'all'))
    .filter(c=>!c.accepted.some(a=>reserved.has(visualGridWord(a))))
    .sort((a,b)=>a.id.localeCompare(b.id));
  // Newly drawn online editions can use matched, standalone pictograms in addition
  // to Servier. Frozen editions and the deterministic offline deck stay intact.
  const excluded=new Set(corpus.entries.filter(e=>e.metadata?.referenceOnly).map(e=>e.code));
  const short=cards.filter(c=>(isServier(c)||privateOnly&&c.src.startsWith('/iruditegia/healthicons/'))&&
    !excluded.has(c.code)&&/^[\p{L}]{4,8}$/u.test(c.eu)&&
    !c.accepted.some(a=>visualGridWord(a).length===c.eu.length&&visualGridWord(a)!==visualGridWord(c.eu)));
  const crossword=freshCrossword(short,seed+':crossword',recent.flatMap(day=>day.words),2);
  if(!crossword)throw Error('Not enough illustrated crossword terms');
  const remaining=(musai??cards).filter(c=>!isServier(c)&&
    !c.accepted.some(a=>reserved.has(visualGridWord(a)))&&crossword.entries.every(e=>!visualCardsConflict(c,e.card)));
  const pairs=visualPairs(remaining,seed+':pairs',3);
  if(pairs.images.length!==3)throw Error('Not enough visual pairs');
  for(const card of [...crossword.entries.map(e=>e.card),...pairs.images]){
    for(const answer of card.accepted)reserved.add(visualGridWord(answer));
  }
  const ordered={...corpus,entries:[...corpus.entries].sort((a,b)=>a.code.localeCompare(b.code))};
  const soupTerms=(suggested:boolean)=>quickTerms(ordered,[],false,true,suggested)
    .filter(e=>!reserved.has(visualGridWord(e.lemma_eu)))
    .map(e=>({code:e.code,eu:e.lemma_eu.trim(),es:e.meaning_es}));
  let terms=soupTerms(false);
  let board=miniSoup(seed,terms);
  // Keep the previous selection whenever possible. Sorting the offline
  // snapshot loses its WeakMap identity and may leave no assigned words.
  // Relax only specialty membership, never lexical or publication filters.
  if(!board&&corpus.sourceMode==='oposik'&&corpus.entries.some(e=>e.metadata?.supplement)){
    terms=soupTerms(true);
    board=miniSoup(seed,terms);
  }
  if(!board)throw Error('Not enough soup terms');
  const soup={...board,terms:board.words.map(w=>terms.find(t=>visualGridWord(t.eu)===w)!)};
  const id=shortHash(JSON.stringify([seed,wordle.word,wordle.clue.sourceCode,
    crossword.entries.map(e=>[e.card.id,e.word,e.row,e.col,e.dir]),rebus.id,rebus.answer,rebus.image,
    pairs.images.map(c=>[c.id,c.eu]),pairs.words.map(c=>c.id),soup.words,soup.letters]));
  return {date,id,wordle,crossword,rebus,pairs,soup};
}

export interface DailyEvidence {
  date:string;
  recall:string[];
  recognition:string[];
  assisted:string[];
}

// Only exact crossword answers are free recall. Pairing and the word puzzle
// expose answers through choices/letter feedback. Never grade dialogue as vocabulary.
export function dailyEvidence(challenge:EguneroChallenge, session:EguneroSession):DailyEvidence {
  const evidence:DailyEvidence={date:challenge.date,recall:[],recognition:[],assisted:[]};
  if(session.date!==challenge.date||session.challengeId!==challenge.id||session.scores.length!==5)return evidence;
  if(session.scores[0]>0 && session.guesses.includes(challenge.wordle.word)){
    const code=challenge.wordle.clue.sourceCode;
    evidence.recognition.push(code);
    if(session.hint)evidence.assisted.push(code);
  }
  if(session.scores[1]>0)for(const e of challenge.crossword.entries){
    if(session.crossword[e.card.id]?.normalize('NFC').toLocaleUpperCase('eu')===e.word)evidence.recall.push(e.card.code);
  }
  if(session.scores[3]>0)for(const c of challenge.pairs.images){
    if(session.pairs[c.id]===c.id)evidence.recognition.push(c.code);
  }
  if(session.scores[4]>0)for(const term of challenge.soup.terms){
    if(session.soup[visualGridWord(term.eu)])evidence.recognition.push(term.code);
  }
  return evidence;
}
