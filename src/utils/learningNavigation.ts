import type { GameType, GameInstance, CorpusSnapshot } from '../types/osasun';
import { gameDraftKey } from '../storage/gameDraftLight';
import { getGameMeta, isAvailableGame } from '../i18n/translations';

export const LEARNING_GROUPS: readonly {id:string;title_eu:string;title_es:string;description_eu:string;description_es:string;games:readonly GameType[]}[] = [
  {id:'words',title_eu:'Hitzak',title_es:'Vocabulario',description_eu:'Ikasi eta gogoratu osasun-hitzak.',description_es:'Aprende y recuerda términos sanitarios.',games:['gurutzegrama','hitz_ezkutua','hitz_korapiloak','osasun_roskoa','hitzkodea']},
  {id:'links',title_eu:'Hitz-loturak',title_es:'Asociaciones',description_eu:'Lotu esanahiak eta eraiki esamoldeak.',description_es:'Relaciona significados y construye expresiones.',games:['hitz_multzoak','hitz_loturak','hitzeraikuntza']},
  {id:'work',title_eu:'Euskara lanean',title_es:'Euskera profesional',description_eu:'Landu osasun-arloko komunikazioa.',description_es:'Practica el lenguaje de la atención sanitaria.',games:['kontsulta','osasun_espedientea']},
];
/** Small rounds by default, while the print studio keeps all its existing options. */
export function quickGameCount(type:GameType, consultations?:CorpusSnapshot["consultations"]):number{
  if(type==='gurutzegrama')return 8;
  if(type==='hitz_loturak')return 4;
  if(type==='kontsulta')return consultations?.reduce((n,s)=>n+s.tasks.length,0) || getGameMeta(type).defaultCount;
  if(type==='osasun_espedientea')return 3;
  if(type==='hitzeraikuntza')return 4;
  if(type==='osasun_roskoa')return 8;
  if(type==='hitzkodea')return 5;
  return getGameMeta(type).defaultCount;
}
export function dailyWordleStatus(date:string, storage?:Pick<Storage,'getItem'>):'new'|'playing'|'won'|'lost'{
  try {
    const source=storage||(typeof window!=='undefined'?window.localStorage:undefined);
    const raw=JSON.parse(source?.getItem('osahitz_wordle_v1:'+date)||'null');
    if(!raw||!Array.isArray(raw.guesses))return 'new';
    if(raw.result==='won'&&raw.guesses.length>0&&raw.guesses.length<=6)return 'won';
    if(raw.result==='lost'&&raw.guesses.length===6)return 'lost';
    return raw.guesses.length>0||raw.hint===true?'playing':'new';
  }catch{return 'new';}
}
export function dailyWordleMarks(date:string, storage?:Pick<Storage,'getItem'>):Array<Array<'exact'|'present'|'absent'>>{
  try {
    const source=storage||(typeof window!=='undefined'?window.localStorage:undefined);
    const raw=JSON.parse(source?.getItem('osahitz_wordle_v1:'+date)||'null');
    if(!raw||!Array.isArray(raw.marks))return [];
    return raw.marks
      .filter((row:unknown):row is Array<'exact'|'present'|'absent'> =>
        Array.isArray(row)&&row.every((m)=>m==='exact'||m==='present'||m==='absent')
      )
      .slice(0,6);
  }catch{return [];}
}
export function chooseResumableGame(active:GameInstance|null,previous:GameInstance|null,solvedIds:readonly string[],hasDraft:(id:string)=>boolean):GameInstance|null{
  const candidate=active?.gameType==='hitz_ezkutua'||!active?previous:active;
  return candidate&&candidate.gameType!=='hitz_ezkutua'&&isAvailableGame(candidate.gameType)&&!solvedIds.includes(candidate.id)&&hasDraft(gameDraftKey(candidate))?candidate:null;
}
