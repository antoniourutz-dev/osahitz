import React from 'react';
import { createRoot } from 'react-dom/client';
import { activityFixture } from '../activityFixture';
import { generateGame } from '../../src/engines/registry';
import { allGroupIds } from '../../src/data/oposikAdapter';
import { GAME_CATALOG } from '../../src/i18n/translations';
import { quickGameCount } from '../../src/utils/learningNavigation';
import { GameBoardInteractive } from '../../src/components/GameBoardInteractive';
import { DailyWordleBoard } from '../../src/components/DailyWordleBoard';
import { PrintSheetPreview } from '../../src/components/PrintSheetPreview';
import { DEFAULT_PRINT_SETTINGS } from '../../src/storage/editorialLibrary';
import type { GameType, GameConfig } from '../../src/types/osasun';
import '../../src/index.css';

const query=new URLSearchParams(location.search);
const type=(query.get('game')||'gurutzegrama') as GameType;
if(!GAME_CATALOG.some(g=>g.id===type))throw Error('Unknown fixture game');
const lang=query.get('lang')==='eu'?'eu':'es';
document.documentElement.lang=lang;
const config:GameConfig={gameType:type,seed:'RESPONSIVE-FIXTURE',title:'Responsive fixture',selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],wordCount:quickGameCount(type),difficulty:'ertaina',clueLang:'eu',includePhrases:type==='hitzeraikuntza',excludedCodes:[],includedCodes:[],allowProvisionalSpecialties:true};
const game=generateGame(activityFixture(),config);
const board=game.board;
const root=createRoot(document.getElementById('root')!);
const longWord=board.kind==='hitz_ezkutua'&&query.get('eight')==='1';
root.render(<main className="responsive-shell w-full max-w-5xl mx-auto py-3"><div className="tile-card responsive-board p-3 sm:p-5 lg:p-7">
  {query.get('print')==='1'?<PrintSheetPreview game={game} settings={DEFAULT_PRINT_SETTINGS} teacher={false} lang={lang}/>:longWord&&board.kind==='hitz_ezkutua'?<DailyWordleBoard board={{...board,length:8,word:'ABCDEFGH'}} lang={lang}/>:<GameBoardInteractive game={game} lang={lang} soundEnabled={false}/>}
</div></main>);
