import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { buildVisualCrossword, freshCrossword, visualCards, crosswordCells } from '../src/data/visualLexicon';
import { generateCrosswordGame, validateCrosswordBoard } from '../src/engines/crosswordEngine';
import { getGameMeta } from '../src/i18n/translations';
import type { GameConfig } from '../src/types/osasun';

const data=buildDemoCorpus();
function balanced(entries:{word:string;dir:string}[]) {
  assert.deepEqual(entries.map(x=>x.dir).sort(),['H','H','V','V']);
  assert.equal(new Set(entries.map(x=>x.word)).size,4);
}
test('four clues are the default, with exactly two entries per direction',()=>{
  const meta=getGameMeta('gurutzegrama');
  assert.equal(meta.defaultCount,4);
  assert.deepEqual(meta.countOptions,[4,8,10,12,15]);
  for(const difficulty of ['oinarrizkoa','ertaina','aurreratua'] as const)for(let i=0;i<8;i++){
    const config:GameConfig={gameType:'gurutzegrama',title:'Lau hitz',seed:'mini-'+i,selectedGroupIds:allGroupIds(),
      selectedSpecialtyCodes:[],includedCodes:[],excludedCodes:[],wordCount:meta.defaultCount,
      difficulty,clueLang:'eu',includePhrases:false,allowProvisionalSpecialties:true};
    const game=generateCrosswordGame(data,config);
    if(game.board.kind!=='gurutzegrama')throw Error('wrong board');
    balanced(game.board.entries);
    validateCrosswordBoard(game.board);
    assert.deepEqual(generateCrosswordGame(data,config).board,game.board);
  }
});
test('visual mini boards are balanced while the longer and daily formats stay available',()=>{
  const cards=visualCards(data);
  for(let i=0;i<6;i++){
    const board=freshCrossword(cards,'irudi-'+i,[]);
    assert.ok(board);
    balanced(board.entries);
    assert.ok([...crosswordCells(board,{},true).values()].every(cell=>!cell.conflict));
  }
  for(const n of [2,5])assert.equal(buildVisualCrossword(cards,'other-'+n,n)?.entries.length,n);
});
