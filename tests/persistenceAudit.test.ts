import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFixture } from './activityFixture';
import { allGroupIds } from '../src/data/oposikAdapter';
import { GAME_CATALOG } from '../src/i18n/translations';
import { generateGame, validateGame } from '../src/engines/registry';
import { gameDraftKey, saveGameDraft, loadGameDraft, saveLastActivePlayGame, loadLastActivePlayGame, clearGameDraft } from '../src/storage/gameDrafts';
import { loadLexikoBookmarks, saveLexikoBookmarks } from '../src/storage/lexikoBookmarks';
import { defaultPlayerProgress, loadPlayerProgress, savePlayerProgress } from '../src/storage/playerProgress';
import type { GameInstance } from '../src/types/osasun';

test('every public game snapshot and regular draft survive storage round-trip, isolated by game identity',()=>{
  const values=new Map<string,string>();
  const original=Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{
    getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k),
  }}});
  try {
    const corpus=activityFixture();
    for(const meta of GAME_CATALOG){
      const game=generateGame(corpus,{gameType:meta.id,seed:'PERSISTENCE-'+meta.id,title:meta.name_eu,
        selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:meta.defaultCount,
        difficulty:'ertaina',clueLang:'eu',includePhrases:meta.supportsPhrases,
        excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true});
      saveLastActivePlayGame(game);
      const restored=loadLastActivePlayGame<GameInstance>();
      assert.ok(restored,meta.id);
      assert.deepEqual(restored.board,game.board,meta.id);
      assert.ok(validateGame(restored).valid,meta.id);
      if(meta.id==='hitz_ezkutua')continue; // Daily session has its own date-based storage.
      const key=gameDraftKey(game);
      const answers=Object.fromEntries(Object.entries(game.solutions).slice(0,1));
      saveGameDraft({gameId:key,answers,elapsedSec:15,hintsUsed:1,updatedAt:1});
      assert.deepEqual(loadGameDraft(key)?.answers,answers,meta.id);
      assert.equal(loadGameDraft(key)?.hintsUsed,1);
      assert.equal(loadGameDraft(key+'-other'),null);
      clearGameDraft(key);
      assert.equal(loadGameDraft(key),null);
    }
    saveLexikoBookmarks(['A','B','A']);
    assert.deepEqual(loadLexikoBookmarks(),['A','B']);
    const progress={...defaultPlayerProgress(),totalPoints:42};
    savePlayerProgress(progress);
    assert.equal(loadPlayerProgress().totalPoints,42);
    values.set('osasun_jokoak_last_play_game_v1','{invalid');
    assert.equal(loadLastActivePlayGame(),null);
    assert.deepEqual(loadLexikoBookmarks(),['A','B']);
  } finally {
    if(original)Object.defineProperty(globalThis,'window',original);
    else Reflect.deleteProperty(globalThis,'window');
  }
});
