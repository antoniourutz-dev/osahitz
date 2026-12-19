import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds, filterEligibleEntries } from '../src/data/oposikAdapter';
import { generateGame, validateGame, gradeGame } from '../src/engines/registry';
import { letterBag, solveKorapilo } from '../src/engines/korapiloEngine';
import { assertGameSnapshot } from '../src/storage/editorialLibrary';
import { createChallengeSpec, restoreChallengeGame } from '../src/utils/challengeLink';
import { KorapiloBoard } from '../src/components/KorapiloBoard';
import type { GameConfig, KorapiloBoard as Board } from '../src/types/osasun';

const corpus=buildDemoCorpus();
const config:GameConfig={gameType:'hitz_korapiloak',seed:'KOR-TEST',title:'Hitz Korapiloak',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:4,difficulty:'ertaina',clueLang:'eu',includePhrases:false,excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true};

test('region solver counts repeated letters, ambiguity, no solution, and budget exhaustion without consulting answer',()=>{
  const b:Board={kind:'hitz_korapiloak',rows:1,cols:3,cells:[{id:'0,0',r:0,c:0,letter:'A'},{id:'0,1',r:0,c:1,letter:'B'},{id:'0,2',r:0,c:2,letter:'A'}],slots:[{id:'s',cells:['0,0','0,1','0,2'],word:'SECRET'}],regions:[{id:'1',cells:['0,0','0,1','0,2'],letters:'AAB'}],lexicon:['ABA','BAA','ABB'],givens:{},uniqueSolutionVerified:false,fallback:''};
  assert.equal(letterBag('ABA'),'AAB');
  assert.deepEqual(solveKorapilo(b),{count:2,exhausted:false});
  b.givens={'0,0':'A'};assert.equal(solveKorapilo(b).count,1);
  b.givens={'0,0':'Z'};assert.equal(solveKorapilo(b).count,0);
  b.givens={};assert.equal(solveKorapilo(b,2,0).exhausted,true);
});

test('all sizes and levels generate connected, uniquely solvable deterministic boards with authorized words',()=>{
  let aux=0;
  for(const difficulty of ['oinarrizkoa','ertaina','aurreratua'] as const)for(const wordCount of [4,7])for(let i=0;i<8;i++){
    const c={...config,difficulty,wordCount,seed:'MATRIX-'+i};const game=generateGame(corpus,c);
    assertGameSnapshot(game);assert.equal(validateGame(game).valid,true);assert.equal(gradeGame(game,game.solutions).scorePct,100);
    assert.deepEqual(game.board,generateGame(corpus,c).board);
    const b=game.board as Board;assert.deepEqual(solveKorapilo(b),{count:1,exhausted:false});
    assert.ok(b.slots.some(s=>s.sourceCode));aux+=b.slots.filter(s=>!s.sourceCode).length;
    for(const slot of b.slots)assert.ok(b.lexicon.includes(slot.word));
    assert.ok(Object.keys(b.givens).length<b.cells.length);
  }
  assert.ok(aux>0);
});

test('scope, exclusions and editorial boundary survive generation and small-scope fallback',()=>{
  const eligible=filterEligibleEntries(corpus,config).entries;
  const subset=eligible.filter(e=>/^[a-zA-Z]{4,10}$/.test(e.lemma_eu)).slice(0,8);
  const c={...config,includedCodes:subset.map(e=>e.code),restrictToIncludedCodes:true,wordCount:7};
  const game=generateGame(corpus,c);assert.ok(game.sourceTerms.every(t=>c.includedCodes.includes(t.code)));
  assert.throws(()=>generateGame(corpus,{...c,includedCodes:subset.slice(0,2).map(e=>e.code)}));
  const blocked=structuredClone(corpus);for(const e of blocked.entries)e.editorial_state='blocked';assert.throws(()=>generateGame(blocked,config));
  const excluded=game.sourceTerms[0].code;const next=generateGame(corpus,{...config,excludedCodes:[excluded]});assert.ok(!next.sourceTerms.some(t=>t.code===excluded));
});

test('validation rejects region, geometry, lexicon, answer and uniqueness tampering',()=>{
  const original=generateGame(corpus,config);
  const edits:((b:Board)=>void)[]=[b=>b.regions[0].letters+='A',b=>b.regions[0].cells.push(b.regions[0].cells[0]),b=>b.slots.pop(),b=>b.lexicon=[],b=>b.cells[0].r=999,b=>b.givens['900,900']='A',b=>b.uniqueSolutionVerified=false,b=>b.cells[0].letter=b.cells[0].letter==='Z'?'A':'Z'];
  for(const edit of edits){const game=structuredClone(original);edit(game.board as Board);assert.equal(validateGame(game).valid,false);}
  const game=structuredClone(original);game.solutions={};assert.equal(validateGame(game).valid,false);
});

test('challenge links reproduce board and UI exposes numbered regions and learning controls',async()=>{
  const game=generateGame(corpus,config);
  const spec=await createChallengeSpec(game,corpus,{elapsedSec:120,hintsUsed:2});
  const restored=await restoreChallengeGame(corpus,spec);assert.deepEqual(restored.board,game.board);
  const html=renderToStaticMarkup(createElement(KorapiloBoard,{game}));
  assert.match(html,/Letra-poltsak/);assert.match(html,/Ikasteko modua/);
  assert.match(html,/data-testid="korapilo-definition"/);
  assert.match(html,/Aurreko hitza/);assert.match(html,/Hurrengo hitza/);
  assert.doesNotMatch(html,/Gaztelaniaz/);
  for(const clue of game.clues){
    const escaped=clue.definition_eu!.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
    assert.ok(html.includes(escaped),'Every clinical definition is available before solving');
  }
  assert.match(html,/aria-label="\d+\. errenkada/);assert.match(html,/CC BY 3.0/);
});

test('Korapilo localizes controls without translating the learning definitions',()=>{
 const game=generateGame(corpus,config);
 const html=renderToStaticMarkup(createElement(KorapiloBoard,{game,lang:'es'}));
 assert.match(html,/Palabra siguiente/);assert.match(html,/Comprobar/);assert.match(html,/aria-label="Fila \d+/);assert.match(html,/Definiciones en euskera/);assert.doesNotMatch(html,/aria-label="Hurrengo hitza"/);
});
