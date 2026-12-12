import {getGameMeta} from '../i18n/translations';
import type {GameType} from '../types/osasun';
import {GameMotifIcon} from './GameMotifIcon';

/** The same silhouette and skill colour identify a game in the library and on its board. */
export function GameMark({type}:{type:GameType}){
  return <span aria-hidden="true" className="game-mark" data-skill={getGameMeta(type).skill}>
    <GameMotifIcon type={type} className="game-symbol"/>
  </span>;
}
