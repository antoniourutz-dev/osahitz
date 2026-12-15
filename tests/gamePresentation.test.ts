import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {GAME_CATALOG} from '../src/i18n/translations';
import {generateGame} from '../src/engines/registry';
import {allGroupIds} from '../src/data/oposikAdapter';
import {quickGameCount} from '../src/utils/learningNavigation';
import {defaultPlayerProgress} from '../src/storage/playerProgress';
import {DEFAULT_PRINT_SETTINGS} from '../src/storage/editorialLibrary';
import {PlayOnlineView} from '../src/components/PlayOnlineView';
import {GameCatalogView} from '../src/components/GameCatalogView';
import {VisualLibraryView} from '../src/components/VisualLibraryView';
import {activityFixture} from './activityFixture';

const corpus=activityFixture();
const noop=()=>{};
const props={
  lang:'es' as const,corpus,printSettings:DEFAULT_PRINT_SETTINGS,savedGames:[],
  progress:defaultPlayerProgress(),discoveredWords:[],focusMode:false,selectedThemeGroupId:'all',
  incomingChallenge:null,marathonRun:null,onOpenCatalog:noop,onThemeGroupChange:noop,
  onDismissChallenge:noop,onStartMarathon:noop,onAdvanceMarathon:noop,onExitMarathon:noop,
  onToggleFocusMode:noop,onSelectPlayGame:noop,onToggleWordDifficult:noop,
  onGameSolved:()=>({pointsAwarded:0,isNewBestTime:false}),
};
function phoneRendering(check:()=>void){
  const before=Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{matchMedia:()=>({matches:true})}});
  try{check();}finally{
    if(before)Object.defineProperty(globalThis,'window',before);
    else Reflect.deleteProperty(globalThis,'window');
  }
}
test('Every public game keeps its motif, translated title and focus button on compact and desktop boards',()=>{
  const catalog=renderToStaticMarkup(createElement(GameCatalogView,{lang:'es',corpus,onBack:noop,onStartPlay:noop,onSurprise:noop,onMarathon:noop}));
  assert.equal(catalog.match(/class="game-mark"/g)?.length,GAME_CATALOG.length);
  for(const g of GAME_CATALOG){
    assert.ok(catalog.includes('data-game="'+g.id+'" data-skill="'+g.skill+'"'));
    const activePlayGame=generateGame(corpus,{
      gameType:g.id,title:g.name_es,seed:'SURFACE-'+g.id,selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],
      wordCount:quickGameCount(g.id),difficulty:'ertaina',includePhrases:g.id==='hitzeraikuntza',
      clueLang:'eu',excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true,
    });
    function render(phone:boolean){
      const html=renderToStaticMarkup(createElement(PlayOnlineView,{...props,lang:phone?'eu':'es',activePlayGame}));
      assert.ok(html.includes('data-play="'+g.id+'" data-skill="'+g.skill+'"'),g.id);
      assert.ok(html.includes('class="game-mark"'),g.id);
      assert.ok(html.includes((phone?g.name_eu:g.name_es)+'</h1>'),g.id);
      assert.equal(html.match(/data-testid="play-focus"/g)?.length,1);
      if(g.id==='hitz_ezkutua')assert.equal(html.match(/data-testid="wordle-key-[A-Z]"/g)?.length,26);
      else if(g.id!=='hitz_korapiloak'){
        assert.equal(html.match(/data-dock=/g)?.length,1,g.id);
        assert.ok(html.includes('data-dock="'+(phone?'bottom':'top')+'"'),g.id);
      }
    }
    render(false);
    phoneRendering(()=>render(true));
  }
});
test('Visual games offer a single compact mode picker and collapsible filters on phones',()=>{
  phoneRendering(()=>{
    for(const initialMode of ['identify','crossword','pairs'] as const){
      const html=renderToStaticMarkup(createElement(VisualLibraryView,{lang:'eu',initialMode,corpus,onBack:noop}));
      assert.match(html,/class="visual-picker"/);
      assert.match(html,/id="image-filters" hidden=""/);
      assert.doesNotMatch(html,/class="visual-mode-nav/);
      assert.ok(html.includes('data-testid="visual-'+initialMode+'"'));
    }
  });
});

import {StudioAccess,isWorkshop} from '../src/components/StudioAccess';
import {parseAppRouteFromSearch} from '../src/utils/urlState';
import {renderToReadableStream} from 'react-dom/server';

test('Direct studio links stay private and free games stay open',()=>{
  for(const section of ['generator','review','magazine','library','vocabulary','print'] as const){
    assert.ok(isWorkshop(section));
    assert.equal(parseAppRouteFromSearch('?section='+section),null);
  }
  for(const section of ['daily','soup','rebus','visual','play','dictionary'] as const)assert.ok(!isWorkshop(section));
});
test('Phone and desktop players see no print controls or printable layouts, even on a sheets URL',()=>{
  function check(){
    for(const initialMode of ['sheets','atlas','pairs','crossword','identify'] as const){
      const html=renderToStaticMarkup(createElement(VisualLibraryView,{lang:'eu',initialMode,corpus,onBack:noop}));
      assert.doesNotMatch(html,/Inprimatu|Irudi-fitxak|atlas-mode-sheet|visual-print-sheet|visual-tab-sheets|value="sheets"/);
      if(initialMode==='sheets')assert.match(html,/data-visual-mode="dictionary"/);
    }
  }
  check();phoneRendering(check);
});
test('The editor can load the visual worksheets, atlas controls and crossword print layout',async()=>{
  for(const initialMode of ['sheets','atlas','crossword'] as const){
    const view=createElement(VisualLibraryView,{lang:'eu',initialMode,corpus,onBack:noop});
    const stream=await renderToReadableStream(createElement(StudioAccess.Provider,{value:true},view));
    const html=await new Response(stream).text();
    assert.match(html,initialMode==='atlas'?/atlas-mode-sheet/:/visual-print-sheet/);
  }
});
