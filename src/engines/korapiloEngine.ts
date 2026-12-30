import type { CorpusSnapshot, GameConfig, GameInstance, GradeResult, KorapiloBoard, ValidationReport } from '../types/osasun';
import { filterEligibleEntries } from '../data/oposikAdapter';
import { WORDLE_GENERAL_SOURCE } from '../data/wordleGeneral';
import {clinicDecks} from '../data/lexicon/origin';
import crossings from '../data/lexicon/crossings.json';
import { wordleDictionary } from './newGames';
import { generateCrosswordGame, buildCrosswordCandidate } from './crosswordEngine';
import { createSeededRng, shuffleDeterministic, shortHash } from './prng';

export const letterBag = (s: string) => [...s].sort().join('');
const key = (r: number, c: number) => `${r},${c}`;
const adjacent = (id: string) => { const [r,c]=id.split(',').map(Number); return [key(r-1,c),key(r+1,c),key(r,c-1),key(r,c+1)]; };
export function korapiloEligible(corpus: CorpusSnapshot, config: GameConfig) {
  return filterEligibleEntries(corpus,{...config,includeDrafts:false}).entries
    .filter(e=>e.status==='published' && /^[a-zA-Z]{4,10}$/.test(e.lemma_eu.trim()) && buildCrosswordCandidate(e,{clueLang:'eu',difficulty:config.difficulty}))
    .sort((a,b)=>a.code.localeCompare(b.code));
}

/** Count assignments from the entire frozen authorized lexicon, never slot.word.
 * Budget exhaustion is explicitly inconclusive, never proof of uniqueness. */
export function solveKorapilo(board: KorapiloBoard, limit=2, budget=20000, onSolution?: (values:Record<string,string>)=>void): { count: number; exhausted: boolean } {
  let count=0,nodes=0,exhausted=false;
  const domains=board.slots.map(s=>board.lexicon.filter(w=>w.length===s.cells.length));
  const bagOk=(values:Record<string,string>)=>board.regions.every(region=>{
    const remaining=[...region.letters];
    for(const id of region.cells){const v=values[id];if(!v)continue;const i=remaining.indexOf(v);if(i<0)return false;remaining.splice(i,1);}return true;
  });
  const visit=(values:Record<string,string>,todo:number[])=>{
    if(count>=limit||exhausted)return;
    if(++nodes>budget){exhausted=true;return;}
    if(!bagOk(values))return;
    if(!todo.length){count++;onSolution?.(values);return;}
    let best=-1,choices:string[]=[];
    for(const i of todo){
      const cells=board.slots[i].cells;
      const words=domains[i].filter(w=>cells.every((id,j)=>!values[id]||values[id]===w[j]) && bagOk({...values,...Object.fromEntries(cells.map((id,j)=>[id,w[j]]))}));
      if(!words.length)return;
      if(best<0||words.length<choices.length){best=i;choices=words;if(words.length===1)break;}
    }
    for(const word of choices){visit({...values,...Object.fromEntries(board.slots[best].cells.map((id,j)=>[id,word[j]]))},todo.filter(i=>i!==best));if(count>=limit||exhausted)break;}
  };
  visit({...board.givens},board.slots.map((_,i)=>i));return {count,exhausted};
}

/** Append only legal, isolated auxiliary runs; no incidental two-letter words. */
function addAuxiliaries(board: KorapiloBoard, words: string[], seed: string) {
  const grid=new Map(board.cells.map(c=>[c.id,c.letter]));
  const rng=createSeededRng(seed+':aux');
  for(const word of shuffleDeterministic(words,rng)){
    if(board.slots.filter(s=>!s.sourceCode).length>=2)break;
    if(board.slots.some(s=>s.word===word))continue;
    let placed=false;
    for(const anchor of shuffleDeterministic(board.cells,rng)){
      for(let pos=0;pos<word.length&&!placed;pos++)for(const dir of ['H','V'] as const){
        if(word[pos]!==anchor.letter)continue;
        const dr=dir==='V'?1:0,dc=dir==='H'?1:0,r=anchor.r-dr*pos,c=anchor.c-dc*pos;
        if(r<0||c<0||r+dr*(word.length-1)>=board.rows||c+dc*(word.length-1)>=board.cols)continue;
        const cells=[...word].map((_,i)=>key(r+dr*i,c+dc*i));
        if(grid.has(key(r-dr,c-dc))||grid.has(key(r+dr*word.length,c+dc*word.length)))continue;
        if(cells.some((id,i)=>i===pos?grid.get(id)!==word[i]:grid.has(id)||[key(r+dr*i+dc,c+dc*i+dr),key(r+dr*i-dc,c+dc*i-dr)].some(k=>grid.has(k))))continue;
        cells.forEach((id,i)=>{if(!grid.has(id)){const [rr,cc]=id.split(',').map(Number);board.cells.push({id,r:rr,c:cc,letter:word[i]});grid.set(id,word[i]);}});
        board.slots.push({id:'AUX-'+word,cells,word});placed=true;break;
      }
      if(placed)break;
    }
  }
}

export function generateKorapilo(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const entries=korapiloEligible(corpus,config);
  if(entries.length<4)throw Error('Gutxienez lau osasun-hitz egoki behar dira. Aukeratu arlo zabalagoa.');
  const wanted=config.wordCount>=7?7:4;
  let base:GameInstance|undefined;
  let reduced=false;
  for(const n of [...new Set([Math.min(wanted,entries.length),4])]){
    try {base=generateCrosswordGame({...corpus,entries}, {...config,gameType:'gurutzegrama',wordCount:n,includePhrases:false,includeDrafts:false,clueLang:'eu'},'korapilo');reduced=n<wanted;break;}catch{/* bounded fallback retains the selected scope */}
  }
  if(!base||base.board.kind!=='gurutzegrama')throw Error('Ezin izan da taula segururik sortu. Aukeratu beste arlo bat.');
  const crossword=base.board;
  const board:KorapiloBoard={kind:'hitz_korapiloak',rows:crossword.grid_rows,cols:crossword.grid_cols,cells:[],slots:[],regions:[],givens:{},lexicon:[],uniqueSolutionVerified:false,fallback:reduced?'smaller-board':''};
  const grid=new Map<string,KorapiloBoard['cells'][number]>();
  for(const e of crossword.entries){const cells=[...e.word].map((letter,i)=>{const r=e.r+(e.dir==='V'?i:0),c=e.c+(e.dir==='H'?i:0),id=key(r,c);grid.set(id,{id,r,c,letter});return id;});board.slots.push({id:e.id,cells,word:e.word,sourceCode:e.id});}
  board.cells=[...grid.values()];
  const clinical=filterEligibleEntries(corpus,{includeDrafts:false}).entries.filter(e=>e.status==='published'&&/^[a-zA-Z]{4,14}$/.test(e.lemma_eu.trim())).map(e=>e.lemma_eu.trim().toUpperCase());
  const expanded=clinicDecks.has(corpus.entries);
  const authorized=wordleDictionary(corpus,5,expanded);
  if(expanded){
    const excluded=new Set(config.excludedCodes);
    const avoid=new Set(corpus.entries.filter(e=>excluded.has(e.code)||e.status!=='published'||
      ['blocked','draft','archived','rejected'].includes(e.editorial_state)||e.metadata?.referenceOnly)
      .map(e=>e.lemma_eu.trim().toUpperCase()));
    const clues=new Map(crossings.filter(([word])=>!avoid.has(word)).map(([word,,clue])=>[word,clue]));
    // Selection uses words with real clues. Uniqueness is still tested
    // against every allowed alternative, not just the intended crossings.
    board.lexicon=[...new Set([...clinical,...authorized,...board.slots.map(s=>s.word),...clues.keys()])].sort();
    addAuxiliaries(board,[...clues.keys()],config.seed);
    for(const slot of board.slots)if(!slot.sourceCode)slot.supportClue=clues.get(slot.word);
  }else{
    board.lexicon=[...new Set([...clinical,...authorized])].sort();
    addAuxiliaries(board,authorized,config.seed);
  }
  board.cells.sort((a,b)=>a.r-b.r||a.c-b.c);
  const rng=createSeededRng(config.seed+':regions');
  const unused=new Set(shuffleDeterministic(board.cells.map(c=>c.id),rng));
  const max=config.difficulty==='oinarrizkoa'?3:config.difficulty==='aurreratua'?5:4;
  while(unused.size){
    const cells=[unused.values().next().value!];unused.delete(cells[0]);
    while(cells.length<max){const frontier=shuffleDeterministic([...new Set(cells.flatMap(adjacent).filter(id=>unused.has(id)))],rng);if(!frontier.length)break;cells.push(frontier[0]);unused.delete(frontier[0]);}
    board.regions.push({id:String(board.regions.length+1),cells,letters:letterBag(cells.map(id=>board.cells.find(c=>c.id===id)!.letter).join(''))});
  }
  const order=shuffleDeterministic(board.cells,rng);
  // Easy starts with more givens. All levels independently prove uniqueness.
  for(const c of order.slice(0,config.difficulty==='oinarrizkoa'?Math.ceil(order.length*.12):0))board.givens[c.id]=c.letter;
  let alternatives:Record<string,string>[]=[];
  let result=solveKorapilo(board,2,20000,v=>alternatives.push(v));
  for(let i=0;i<order.length;i++){
    if(result.count===1&&!result.exhausted)break;
    // Reveal a letter that actually eliminates a competing assignment. Random
    // givens can expose most of a board without addressing its ambiguity.
    const c=order.find(c=>!board.givens[c.id]&&alternatives.some(a=>a[c.id]!==c.letter))||order.find(c=>!board.givens[c.id]);
    if(!c)break;board.givens[c.id]=c.letter;alternatives=[];
    result=solveKorapilo(board,2,20000,v=>alternatives.push(v));
  }
  if(result.count!==1||result.exhausted)throw Error('Ezin izan da soluzio bakarra egiaztatu.');
  board.uniqueSolutionVerified=true;
  if(Object.keys(board.givens).length>board.cells.length/3)board.fallback=[board.fallback,'extra-givens'].filter(Boolean).join(',');
  const solutions=Object.fromEntries(board.cells.map(c=>[c.id,c.letter]));
  return {...base,id:'KOR-'+shortHash(config.seed+JSON.stringify(board)),gameType:'hitz_korapiloak',engineVersion:'1.0.0',title:config.title||'Hitz Korapiloak',seed:config.seed,board,solutions,
    instructions_eu:'Jarri eskualde bakoitzeko letra guztiak, bakoitza behin. Lerro horizontal eta bertikal osoek euskarazko hitzak osatu behar dituzte. Gelaxka bakartuak ez dira hitzak.',
    instructions_es:'Distribuye todas las letras de cada región, respetando las repeticiones. Cada secuencia horizontal o vertical de dos o más casillas debe formar una palabra válida.',
    configSnapshot:{...config,wordCount:wanted,includeDrafts:false,includePhrases:false},editorialNotes:WORDLE_GENERAL_SOURCE.label+' · '+WORDLE_GENERAL_SOURCE.license};
}

export function validateKorapilo(game: GameInstance): ValidationReport {
  const errors:string[]=[];
  try{
    const b=game.board;if(b.kind!=='hitz_korapiloak')throw Error('Board mismatch');
    if(!Number.isInteger(b.rows)||!Number.isInteger(b.cols)||b.rows<1||b.cols<1||b.rows>25||b.cols>25||b.cells.length>250||!b.cells.length||b.lexicon.length>20000)throw Error('Board bounds');
    const grid=new Map(b.cells.map(c=>[c.id,c]));
    if(grid.size!==b.cells.length||b.cells.some(c=>c.id!==key(c.r,c.c)||!Number.isInteger(c.r)||!Number.isInteger(c.c)||c.r<0||c.c<0||c.r>=b.rows||c.c>=b.cols||!/^[A-Z]$/.test(c.letter)))throw Error('Invalid cells');
    const connected=(ids:string[])=>{const seen=new Set<string>(),todo=[ids[0]],all=new Set(ids);while(todo.length){const id=todo.pop()!;if(seen.has(id))continue;seen.add(id);todo.push(...adjacent(id).filter(k=>all.has(k)&&!seen.has(k)));}return seen.size===all.size;};
    if(!connected([...grid.keys()]))throw Error('Disconnected grid');
    const covered=b.regions.flatMap(r=>r.cells);
    if(new Set(covered).size!==grid.size||covered.length!==grid.size||new Set(b.regions.map(r=>r.id)).size!==b.regions.length)throw Error('Region partition');
    for(const region of b.regions)if(!region.cells.length||region.cells.length>5||!connected(region.cells)||region.cells.some(id=>!grid.has(id))||letterBag(region.letters)!==letterBag(region.cells.map(id=>grid.get(id)!.letter).join('')))throw Error('Region multiset');
    const runs:string[]=[];
    for(const c of b.cells)for(const [dr,dc] of [[0,1],[1,0]]){if(grid.has(key(c.r-dr,c.c-dc)))continue;const run:string[]=[];for(let i=0;grid.has(key(c.r+dr*i,c.c+dc*i));i++)run.push(key(c.r+dr*i,c.c+dc*i));if(run.length>1)runs.push(run.join(';'));}
    if(runs.length!==b.slots.length||new Set(b.slots.map(s=>s.cells.join(';'))).size!==runs.length||new Set(b.slots.map(s=>s.id)).size!==b.slots.length||b.slots.some(s=>!runs.includes(s.cells.join(';'))||!b.lexicon.includes(s.word)||s.word!==s.cells.map(id=>grid.get(id)?.letter).join('')))throw Error('Invalid horizontal/vertical word');
    for(const [id,v] of Object.entries(b.givens))if(grid.get(id)?.letter!==v)throw Error('Invalid given');
    if(b.cells.some(c=>game.solutions[c.id]!==c.letter)||Object.keys(game.solutions).length!==grid.size)throw Error('Answer key mismatch');
    for(const slot of b.slots.filter(s=>s.sourceCode)){const clue=game.clues.find(c=>c.sourceCode===slot.sourceCode);const source=game.sourceTerms.find(s=>s.code===slot.sourceCode);if(!clue||!source||clue.answer!==slot.word||source.lemma_eu.toUpperCase()!==slot.word)throw Error('Clinical provenance mismatch');}
    const proof=solveKorapilo(b);if(!b.uniqueSolutionVerified||proof.exhausted||proof.count!==1)throw Error('Uniqueness not proven');
  }catch(e){errors.push(e instanceof Error?e.message:'Invalid board');}
  return {valid:!errors.length,errors,warnings:[]};
}
export function gradeKorapilo(game: GameInstance, answers: Record<string,string>): GradeResult {
  const itemResults:GradeResult['itemResults']={};let correct=0;
  if(game.board.kind!=='hitz_korapiloak')return {total:0,correct:0,scorePct:0,itemResults};
  for(const c of game.board.cells){const value=game.board.givens[c.id]||answers[c.id];itemResults[c.id]=!value?'empty':value===c.letter?'correct':'wrong';if(value===c.letter)correct++;}
  return {total:game.board.cells.length,correct,scorePct:Math.round(100*correct/game.board.cells.length),itemResults};
}
