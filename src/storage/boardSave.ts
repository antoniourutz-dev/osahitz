import type {GameConfig,GameInstance,GameType} from '../types/osasun';
import type {GameDraft} from './gameDraftLight';
import type {MarathonRunState} from '../utils/marathonEngine';
import type {Filters} from '../data/kontsultaFilters';
import type {Slot} from './resume';

export interface BoardSave {
  game?:GameInstance;
  config:GameConfig;
  draft:GameDraft;
  run?:MarathonRunState;
  filters:Filters;
  filterAnswers:Record<string,string>;
  batch:{seed:string;avoid:string[]};
  task:string;
  position:number;
  wrong:string[];
  nudges:string[];
  combo:number;
  best:number;
  show:boolean;
}
export function boardSlot(type:GameType,run?:MarathonRunState|null):Slot|undefined{
  if(run)return 'marathon';
  if(type==='gurutzegrama'||type==='osasun_roskoa'||type==='hitz_loturak'||type==='kontsulta')return type;
}
