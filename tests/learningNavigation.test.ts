import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeView } from '../src/components/HomeView';
import { GameCatalogView } from '../src/components/GameCatalogView';
import { quickGameCount, dailyWordleStatus, chooseResumableGame } from '../src/utils/learningNavigation';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { defaultPlayerProgress } from '../src/storage/playerProgress';
import { activityFixture } from './activityFixture';
import { generateGame } from '../src/engines/registry';
import { allGroupIds } from '../src/data/oposikAdapter';

const noop=()=>{};
const corpus=buildDemoCorpus();
const props={lang:'es' as const,corpus,progress:defaultPlayerProgress(),discoveredCount:0,onNavigate:noop,onStartPlay:noop,onStartDailyChallenge:noop,onResume:noop};
test('one grid offers every game once without filters',()=>{
  const html=renderToStaticMarkup(createElement(GameCatalogView,{lang:'eu',corpus,onBack:noop,onStartPlay:noop,onSurprise:noop,onMarathon:noop,onExtra:noop}));
  const ids=Array.from(html.matchAll(/data-testid="catalog-([^"]+)" data-game=/g),match=>match[1]);
  assert.deepEqual(ids.sort(),[...GAME_CATALOG.map(g=>g.id),'soup','rebus','signs'].sort());
  assert.doesNotMatch(html,/type="search"|catalog-skill-filter|learning-group-|quick-time|data-skill-badge/);
  for(const {id} of GAME_CATALOG)assert.ok(getGameMeta(id).countOptions.includes(quickGameCount(id)),id);
});
test('home features daily challenge and crossword, and the built-in stories without remote content',()=>{
  const html=renderToStaticMarkup(createElement(HomeView,props));
  assert.match(html,/data-testid="daily-start"/);
  assert.match(html,/data-testid="featured-gurutzegrama"/);
  assert.match(html,/data-testid="open-catalog"/);
  assert.match(html,/featured-kontsulta/);
  assert.doesNotMatch(html,/featured-hitz_loturak|player-passport/);
  assert.equal(quickGameCount('gurutzegrama'),4);
  const available=renderToStaticMarkup(createElement(HomeView,{...props,corpus:activityFixture()}));
  assert.match(available,/data-testid="featured-kontsulta"/);
});
test('catalog keeps built-in Kontsulta available when dictionary scenarios are missing',()=>{
  const html=renderToStaticMarkup(createElement(GameCatalogView,{lang:'es',corpus,onBack:noop,onStartPlay:noop,onSurprise:noop,onMarathon:noop}));
  for(const game of GAME_CATALOG)assert.match(html,new RegExp('data-testid="catalog-'+game.id+'"'));
  assert.doesNotMatch(html,/\d+ situaciones/);
  assert.doesNotMatch(html,/data-testid="catalog-kontsulta" disabled/);
});
test('daily status and resume do not reset a finished challenge or a regular saved draft',()=>{
  const date='2026-12-06';
  const s=(value:unknown)=>({getItem:()=>JSON.stringify(value)});
  assert.equal(dailyWordleStatus(date,s(null)),'new');
  assert.equal(dailyWordleStatus(date,s({guesses:['ABCDE'],result:'playing'})),'playing');
  assert.equal(dailyWordleStatus(date,s({guesses:Array(6).fill('ABCDE'),result:'lost'})),'lost');
  const game=generateGame(corpus,{gameType:'gurutzegrama',seed:'TEST-RESUME',title:'Test',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:8,difficulty:'ertaina',clueLang:'eu',includePhrases:false,excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true});
  assert.equal(chooseResumableGame(game,null,[],key=>key===game.id+'::'+game.seed+'::'+game.engineVersion)?.id,game.id);
  assert.equal(chooseResumableGame(game,null,[game.id],()=>true),null);
  assert.equal(chooseResumableGame(game,null,[],()=>false),null);
  assert.equal(chooseResumableGame(null,game,[],()=>true)?.id,game.id);
});
