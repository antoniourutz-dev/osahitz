import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeView } from '../src/components/HomeView';
import { GameCatalogView } from '../src/components/GameCatalogView';
import { LEARNING_GROUPS, quickGameCount, dailyWordleStatus, chooseResumableGame } from '../src/utils/learningNavigation';
import { GAME_CATALOG, getGameMeta } from '../src/i18n/translations';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { defaultPlayerProgress } from '../src/storage/playerProgress';
import { activityFixture } from './activityFixture';
import { generateGame } from '../src/engines/registry';
import { allGroupIds } from '../src/data/oposikAdapter';

const noop=()=>{};
const corpus=buildDemoCorpus();
const props={lang:'es' as const,corpus,progress:defaultPlayerProgress(),discoveredCount:0,onNavigate:noop,onStartPlay:noop,onStartDailyChallenge:noop,onResume:noop};
test('learning categories contain each public game exactly once',()=>{
  const ids=LEARNING_GROUPS.flatMap(g=>g.games);
  assert.equal(ids.length,GAME_CATALOG.length);assert.equal(new Set(ids).size,GAME_CATALOG.length);
  assert.deepEqual([...ids].sort(),GAME_CATALOG.map(g=>g.id).sort());
  assert.deepEqual(LEARNING_GROUPS[0].games.slice(0,2),['gurutzegrama','hitz_ezkutua']);
  for(const id of ids)assert.ok(getGameMeta(id).countOptions.includes(quickGameCount(id)),id);
});
test('home features daily challenge and crossword, not all games or an unavailable consultation',()=>{
  const html=renderToStaticMarkup(createElement(HomeView,props));
  assert.match(html,/data-testid="daily-start"/);
  assert.match(html,/data-testid="featured-gurutzegrama"/);
  assert.match(html,/data-testid="open-catalog"/);
  assert.doesNotMatch(html,/featured-kontsulta|featured-hitz_loturak|player-passport/);
  const available=renderToStaticMarkup(createElement(HomeView,{...props,corpus:activityFixture()}));
  assert.match(available,/data-testid="featured-kontsulta"/);
});
test('catalog retains all games grouped and marks unpublished Kontsulta unavailable',()=>{
  const html=renderToStaticMarkup(createElement(GameCatalogView,{lang:'es',corpus,onBack:noop,onStartPlay:noop,onSurprise:noop,onMarathon:noop}));
  for(const game of GAME_CATALOG)assert.match(html,new RegExp('data-testid="catalog-'+game.id+'"'));
  assert.match(html,/Pendiente de contenido publicado/);
  assert.match(html,/data-testid="catalog-kontsulta" disabled/);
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
  const newer = {...game, id:'newer', seed:'NEWER'};
  assert.equal(chooseResumableGame(newer,game,[],key=>key===game.id+'::'+game.seed+'::'+game.engineVersion)?.id,game.id);
});
