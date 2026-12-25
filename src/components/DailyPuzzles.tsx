import {Check,Lightbulb} from 'lucide-react';
import type {EguneroChallenge} from '../data/egunero';
import {type EguneroSession,scoreEguneroPartial,scoreRebus} from '../storage/egunero';
import {soupPaths} from '../engines/dailySoup';
import {SoupBoard} from './QuickGames';
import {PuzzlePicture} from './PuzzlePicture';

type PuzzleProps={
  eu?:boolean;
  verify?:(kind:'hint'|'answer',value?:string)=>void;
  challenge:EguneroChallenge;session:EguneroSession;
  commit:(next:EguneroSession)=>void;finish:(score:number,patch?:Partial<EguneroSession>)=>void;
};

export function DailyRebus({challenge,session,commit,finish,verify,resolved}:PuzzleProps&{resolved?:string}){
  const card=challenge.rebus;
  const {rebusHint,rebus,reviewing}=session;
  const value=session.rebusDraft||'';
  const answer=value.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ');
  const duplicate=rebus.includes(answer);
  return <div className="daily-rebus riddle-copy">
    <PuzzlePicture resolved={resolved} alt={card.alt_eu} src={card.image}/>
    {reviewing?<div className="riddle-clue" role="status">
      <strong>{card.answer}</strong>
      {card.meaning_es&&<span lang="es"> · {card.meaning_es}</span>}
      <p>{card.explain_eu}</p>
    </div>:<form onSubmit={e=>{
      e.preventDefault();
      if(!answer||duplicate)return;
      if(verify){verify('answer',answer);return;}
      const guesses=[...rebus,answer];
      const patch={rebus:guesses,rebusDraft:undefined};
      const found=[card.answer,...card.accepted??[]].some(a=>answer===a.toLowerCase());
      if(found||guesses.length===3)finish(found?scoreRebus(guesses.length,rebusHint):0,patch);
      else commit({...session,...patch});
    }}>
      <label>Zein hitz falta da? · {rebus.length+1}/3
        <input value={value} autoComplete="off" autoCapitalize="none" maxLength={80}
          data-testid="daily-rebus-input" spellCheck={false} enterKeyHint="go"
          onChange={e=>commit({...session,rebusDraft:e.target.value})}/>
      </label>
      <div role="status" className="q-notice">
        {duplicate?'Hitz hori probatu duzu.':rebus.length>0?'«'+rebus.at(-1)+'» ez da zuzena. Saiatu berriro.':null}
      </div>
      {rebusHint&&<p className="riddle-clue">{card.hint_eu}</p>}
      <div className="q-links">
        <button type="button" className="q-link" disabled={rebusHint} onClick={()=>verify?verify('hint'):commit({...session,rebusHint:true})}>
          <Lightbulb size={17}/>{rebusHint?'Pista erabilita':'Pista (−3)'}</button>
        <button className="q-primary" disabled={!answer||duplicate}>Egiaztatu <Check size={17}/></button>
      </div>
      <small>Lehenengoan 20 puntu, bigarrenean 16 eta hirugarrenean 12.</small>
    </form>}
  </div>;
}

export function DailySoup({eu=true,challenge,session,commit,finish}:PuzzleProps){
  const board=challenge.soup;
  const {soup,reviewing}=session;
  const count=board.words.filter(w=>soup[w]).length;
  const paths=reviewing?soupPaths(board):{};
  const selected=reviewing?Object.fromEntries(board.words.map(w=>[w,soup[w]||paths[w][0]])):soup;
  return <div className="daily-soup">
    <p>{reviewing?count+(eu?' / 3 hitz aurkituta.':' / 3 palabras encontradas.'):(eu?'Arrastatu edo ukitu bi muturrak. → ↓ ↘ ↙':'Arrastra o toca los dos extremos. → ↓ ↘ ↙')}</p>
    <ul className="daily-targets">{board.words.map((word,i)=><li key={word} data-hit={!!soup[word]}>
      <strong>{soup[word]&&<Check size={15}/>}{word}</strong>
      {reviewing&&<small lang="es">{board.terms[i].es}</small>}
    </li>)}</ul>
    <SoupBoard eu={eu} board={board} hits={selected} locked={reviewing} onHit={(word,path)=>{
      const next={...soup,[word]:path};
      if(count+1===board.words.length)finish(scoreEguneroPartial(3,3),{soup:next});
      else commit({...session,soup:next});
    }}/>
    {!!count&&!reviewing&&<button type="button" className="q-link" onClick={()=>finish(scoreEguneroPartial(count,3))}>
      {eu?'Amaitu':'Terminar con'} {scoreEguneroPartial(count,3)} {eu?'punturekin':'puntos'}</button>}
  </div>;
}
