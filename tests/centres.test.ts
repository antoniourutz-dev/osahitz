import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {miniSoup,pickRiddle,parseRiddles,quickTerms} from '../src/data/quickGames';
import {buildDemoCorpus} from '../src/data/demoCorpus';
import {matchSoup} from '../src/engines/dailySoup';
import {parseAppRouteFromSearch,buildSectionUrl} from '../src/utils/urlState';
import {GameCatalogView} from '../src/components/GameCatalogView';
import {sameTerm} from '../src/data/training';

test('Unlimited mini games always have three reachable words on 36 cells',()=>{
  const corpus=buildDemoCorpus();
  const skip=quickTerms(corpus,[])[0].code;
  const terms=quickTerms(corpus,[skip]).map(t=>({code:t.code,eu:t.lemma_eu}));
  assert.ok(!terms.some(t=>t.code===skip));
  const distinct=new Set<string>();
  for(let i=0;i<120;i++){
    const board=miniSoup(String(i),terms)!;
    assert.equal(board.size,6);
    assert.equal(board.letters.length,36);
    assert.equal(new Set(board.words).size,3);
    distinct.add(board.words.join(','));
    for(const word of board.words){
      assert.ok(board.letters.some((_,a)=>[1,5,6,7].some(step=>{
        const b=a+step*(word.length-1);
        return matchSoup(board,a,b)?.word===word&&matchSoup(board,b,a)?.word===word;
      })));
    }
  }
  assert.ok(distinct.size>90);
  assert.equal(miniSoup('too-few',[...terms.slice(0,2),terms[0],{code:'long',eu:'medikua'}]),null);
});

test('Image puzzles keep accessible hints, valid flat filenames and accepted variants',()=>{
  const raw=JSON.parse(readFileSync('src/data/jeroglificos.json','utf8'));
  const cards=parseRiddles(raw,'/jeroglificos');
  assert.equal(cards.length,raw.length);
  for(const card of cards)assert.ok(existsSync('public'+card.image));
  assert.ok(sameTerm(cards[0].answer,' HORTZA '));
  assert.ok(sameTerm(cards[1].answer,'bihotza'));
  assert.ok(!sameTerm(cards[1].answer,'bihotz'));
  const valid={...raw[0],accepted:['otro',null,42,'']};
  const checked=parseRiddles([valid,valid,null,{...raw[1],image:'../x.jpg'},{...raw[1],image:'x.svg'},{...raw[1],hint_es:' '}],'https://example.org');
  assert.equal(checked.length,1);
  assert.deepEqual(checked[0].accepted,['otro']);
  assert.equal(checked[0].image,'https://example.org/001.webp');
});

test('Quick games and standings are bookmarkable. Retired games are unreachable by URL',()=>{
  for(const section of ['word','soup','rebus','league','daily'] as const){
    const url=new URL(buildSectionUrl('https://example.org',{section}));
    assert.equal(parseAppRouteFromSearch(url.search)?.section,section);
  }
  for(const game of ['hitz_multzoak','osasun_espedientea','hitz_korapiloak','hitzkodea','hitzeraikuntza']){
    assert.equal(parseAppRouteFromSearch('?section=play&game='+game)?.gameType,undefined);
  }
});

test('Both catalog languages show eight games and one daily entry',()=>{
  for(const lang of ['es','eu'] as const){
    const html=renderToStaticMarkup(createElement(GameCatalogView,{lang,corpus:buildDemoCorpus(),
      onBack(){},onStartPlay(){},onMarathon(){},onSurprise(){},onExtra(){},onDaily(){}}));
    assert.equal((html.match(/data-game="/g)||[]).length,8);
    assert.equal((html.match(/data-testid="catalog-quick-daily"/g)||[]).length,1);
    assert.doesNotMatch(html,/espedientea|multzoak|expediente clínico|korapiloak|hitzkodea|hitzeraikuntza/i);
    assert.match(html,lang==='es'?/Sopa de letras/:/Letra-zopa/);
    assert.match(html,lang==='es'?/Jeroglíficos/:/Hieroglifoak/);
  }
});

test('Berria never repeats the last riddle if another one is available',()=>{
  const cards=[{id:'one'},{id:'two'},{id:'three'}] as Parameters<typeof pickRiddle>[0];
  assert.equal(pickRiddle([]),null);
  assert.equal(pickRiddle(cards.slice(0,1),'one')?.id,'one');
  for(let i=0;i<100;i++)assert.notEqual(pickRiddle(cards,'two')?.id,'two');
});
