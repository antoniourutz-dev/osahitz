import {eligibleSolution} from '../data/lexicon/core';
import {releaseOrigin} from '../data/lexicon/origin';
import {readSave,savePoint,savesEnabled} from '../storage/resume';
import {PictureStatus,usePictures} from './Pictures';
import {pictureList} from '../data/pictures';
import {club} from '../data/clubApi';
import {PuzzlePicture} from './PuzzlePicture';
import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {ArrowRight,Check,Lightbulb,RotateCcw} from 'lucide-react';
import {SectionHeading} from './ui/SectionHeading';
import {extras,type Quick} from '../data/quickMeta';
import {formatEntryProvenance} from '../data/oposikAdapter';
import {fetchRiddles,pickRiddle,miniSoup,quickTerms,type Riddle} from '../data/quickGames';
import {sameTerm} from '../data/training';
import {matchSoup,line,soupPaths} from '../engines/dailySoup';
import {wordleDictionary} from '../engines/newGames';
import {WordleControls} from './WordleControls';
import type {CorpusSnapshot,HitzEzkutuaBoard,OsasunEntry,UILang} from '../types/osasun';
import type {PracticeResult} from './Training';

// Shared in-tab state also works when account storage is unavailable.
export type QuickSession={
  soup?:{board:NonNullable<ReturnType<typeof miniSoup>>;hits:Record<string,string>;diagonals:boolean;terms:OsasunEntry[];hint?:boolean};
  word?:{board:HitzEzkutuaBoard;guess:string;guesses:string[];hint:boolean;used:boolean};
  rebus?:{card:Riddle;answer:string;hint:boolean;usedHint:boolean;seen:boolean};
};
type Props={session?:QuickSession;lang:UILang;kind:Quick;corpus:CorpusSnapshot;excluded:string[];onBack:()=>void;onPractice:PracticeResult;onWord:(code:string)=>void};
type Round={session:QuickSession;eu:boolean;next:()=>void;onPractice:PracticeResult;onWord:Props['onWord']};
const upper=(w:string)=>w.trim().normalize('NFC').toUpperCase();
const seed=()=>Math.random().toString(36).slice(2);
export function QuickGames({lang,kind,corpus,excluded,onBack,onPractice,onWord,session:shared}:Props){
  const [local]=useState<QuickSession>({});
  const [session]=useState(()=>{
    const current=savesEnabled()?local:shared??local;
    // Do not store the corpus or the word dictionary with each round.
    if(kind==='soup'){
      const saved=readSave<QuickSession['soup']>('soup');
      if(saved?.board.words.every(w=>saved.terms.some(t=>upper(t.lemma_eu)===w)))current.soup=saved;
    }
    if(kind==='word'){
      const saved=readSave<QuickSession['word']>('word');
      if(saved?.board&&saved.board.word!==corpus.dailyWordle?.word_eu){
        current.word={...saved,board:{...saved.board,allowedGuesses:[...new Set([...wordleDictionary(corpus,5),saved.board.word,...saved.guesses])]}};
      }
    }
    if(kind==='rebus'){
      const saved=readSave<QuickSession['rebus']>('rebus');
      if(saved?.card)current.rebus=saved;
    }
    return current;
  });
  const eu=lang==='eu';
  const [diagonals,setDiagonals]=useState(session.soup?.diagonals??true);
  const [turn,setTurn]=useState(0);
  const terms=useMemo(()=>quickTerms(corpus,excluded,kind==='rebus',kind==='soup'),[corpus,excluded,kind]);
  const next=()=>{savePoint(kind,null);delete session[kind];setTurn(n=>n+1);window.scrollTo({top:0});};
  const item=extras.find(x=>x.id===kind);
  const title=item?(eu?item.name_eu:item.name_es):(eu?'Hitz ezkutua':'Palabra oculta');
  const round={eu,next,onPractice,onWord,session};
  const [previous,remember]=useState<string[]>([]);
  return <div className={'quick-round '+kind} data-testid={'quick-'+kind}>
    <SectionHeading section={kind} title={title} onBack={onBack} backLabel={eu?'Jokoak':'Juegos'}
      description={eu?'Entrenamendu librea · Jokatu nahi adina aldiz':'Práctica libre · Juega tantas veces como quieras'}>
      <button type="button" onClick={next}><RotateCcw size={16}/>{eu?'Berria':'Nueva'}</button>
    </SectionHeading>
    {kind==='rebus'?<Rebuses {...round} turn={turn} terms={terms}/>:kind==='soup'?
    <Soup key={turn} diagonals={diagonals} changeMode={()=>{setDiagonals(!diagonals);next();}} {...round} terms={terms} previous={previous} remember={remember}/>:
    <FreeWord key={turn} {...round} terms={terms} corpus={corpus} previous={previous} remember={remember}/>}
  </div>;
}
function Again({eu,next}:Pick<Round,'eu'|'next'>){
  return <button type="button" className="q-primary" onClick={next}>{eu?'Beste bat':'Otra partida'} <ArrowRight size={18}/></button>;
}
function Soup({session,eu,next,onPractice,onWord,terms,previous,remember,diagonals,changeMode}:Round & {diagonals:boolean;changeMode:()=>void;terms:OsasunEntry[];previous:string[];remember:(list:string[])=>void}){
  const [board]=useState(()=>{
    if(session.soup)return session.soup.board;
    const fresh=terms.filter(t=>!previous.includes(upper(t.lemma_eu)));
    return miniSoup(seed(),(fresh.length>=3?fresh:terms).map(t=>({eu:t.lemma_eu,code:t.code})),diagonals);
  });
  const [roundTerms]=useState(session.soup?.terms??terms);
  const [hits,save]=useState<Record<string,string>>(session.soup?.hits??{});
  const [hint,setHint]=useState(session.soup?.hint??false);
  useEffect(()=>{
    if(!board)return;
    if(board.words.every(w=>hits[w]))delete session.soup;
    else session.soup={board,hits,hint,diagonals,terms:roundTerms};
    savePoint('soup',session.soup?{board,hits,hint,diagonals,terms:roundTerms.filter(t=>board.words.includes(upper(t.lemma_eu)))
      .map(({code,lemma_eu,meaning_es})=>({code,lemma_eu,meaning_es}))}:null);
  },[board,hits,hint,diagonals,roundTerms,session]);
  useEffect(()=>{if(board)remember(board.words);},[board,remember]);
  if(!board)return <p role="status">{eu?'Ez dago hitz labur nahikorik.':'No hay suficientes palabras cortas.'}</p>;
  const {words}=board;
  const count=Object.keys(hits).length,done=count===words.length;
  const entry=(word:string)=>roundTerms.find(t=>upper(t.lemma_eu)===word)!;
  return <section className="q-panel soup-panel">
    <div className="soup-side">
      <div className="q-kicker" role="status">{eu?'AURKITUTAKO HITZAK':'PALABRAS ENCONTRADAS'} <b>{count} / {words.length}</b></div>
      <h2>{done?(eu?'Primeran!':'¡Las tienes todas!'):(eu?'Bilatu hitzak':'Busca las palabras')}</h2>
      <label className="flex items-center gap-2 min-h-11 cursor-pointer text-sm font-bold">
        <input type="checkbox" className="size-5 accent-[#0D7A82]" checked={diagonals} onChange={changeMode}/>
        {eu?'Diagonalak ere bai (partida berria)':'Incluir diagonales (nueva partida)'}
      </label>
      <p>{done?(eu?'Sakatu hitz bat hiztegian ikusteko.':'Toca una palabra para verla en el diccionario.'):(eu?'Arrastatu edo ukitu bi muturrak. ':'Arrastra o toca los dos extremos. ')+(diagonals?'→ ↓ ↘ ↙':'→ ↓')}</p>
      <div className="soup-tokens">{words.map(w=><button type="button" key={w} disabled={!hits[w]} data-hit={!!hits[w]} onClick={()=>onWord(entry(w).code)}>
        <b>{hits[w]&&<Check size={15}/>}{w}</b><span lang="es">{entry(w).meaning_es}</span>
      </button>)}</div>
      {done?<Again eu={eu} next={next}/>:<button className="q-link" onClick={()=>{setHint(!hint);}}><Lightbulb size={17}/>{hint?(eu?'Ezkutatu pista':'Ocultar pista'):('Pista')}</button>}
    </div>
    <SoupBoard board={board} hits={hits} hint={hint} eu={eu} onHit={(word,path)=>{
      save({...hits,[word]:path});
      onPractice(entry(word).code,true,true);
      setHint(false);
    }}/>
  </section>;
}
export function SoupBoard({board,hits,onHit,hint=false,eu=true,locked=false}:{
  board:NonNullable<ReturnType<typeof miniSoup>>;hits:Record<string,string>;
  onHit:(word:string,path:string)=>void;hint?:boolean;eu?:boolean;locked?:boolean;
}){
  const [start,pick]=useState<number|null>(null);
  const [hover,over]=useState<number|null>(null);
  const drag=useRef<number|null>(null);
  const pointer=useRef<{id:number;x:number;y:number}|null>(null);
  const [cursor,focusCell]=useState(0);
  const [miss,setMiss]=useState(false);
  const {size,letters,words}=board;
  const done=locked||words.every(word=>hits[word]);
  const origin=drag.current??start;
  const trail=origin!==null&&hover!==null?line(size,origin,hover):[];
  const cells=new Set(Object.values(hits).flatMap(value=>{
    const [a,b]=value.split('-').map(Number);
    return line(size,a,b);
  }));
  const pending=words.find(w=>!hits[w]);
  const first=hint&&pending?Number(soupPaths(board)[pending]?.[0]?.split('-')[0]):-1;
  function choose(i:number,from=start){
    if(done||!board)return;
    setMiss(false);over(null);
    if(from===null){pick(i);return;}
    pick(null);
    if(i===from)return;
    const match=matchSoup(board,from,i);
    if(!match){setMiss(true);return;}
    if(hits[match.word])return;
    onHit(match.word,match.path[0]+'-'+match.path.at(-1));
  }
  function indexAt(x:number,y:number){
    const value=document.elementFromPoint(x,y)?.closest('[data-cell]')?.getAttribute('data-cell');
    return value==null?null:Number(value);
  }
  return <div className="soup-play">
      <div role="status" className="q-notice">{miss?(eu?'Saiatu berriro lerro zuzenean.':'Prueba de nuevo en línea recta.'):start!==null?(eu?'Aukeratu azken letra.':'Ahora elige la última letra.'):hint&&pending?pending+' · '+(eu?'Lehen letra nabarmenduta':'Inicial marcada'):null}</div>
    <div className="soup-grid" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}
      onKeyDown={e=>{
        if(e.key==='Escape'){pick(null);over(null);setMiss(false);drag.current=null;pointer.current=null;return;}
        const i=Number((e.target as HTMLElement).dataset.cell);
        if(!Number.isInteger(i)||done)return;
        const row=Math.floor(i/size), col=i%size;
        const target=e.key==='Home'?row*size:e.key==='End'?(row+1)*size-1:
          e.key==='ArrowRight'&&col<size-1?i+1:e.key==='ArrowLeft'&&col?i-1:
          e.key==='ArrowDown'&&row<size-1?i+size:e.key==='ArrowUp'&&row?i-size:null;
        if(e.key.startsWith('Arrow')||target!==null)e.preventDefault();
        if(target!==null){
          e.currentTarget.querySelector<HTMLButtonElement>('[data-cell="'+target+'"]')?.focus();
          if(start!==null)over(target);
        }
      }}
      onPointerMove={e=>{if(pointer.current?.id===e.pointerId)over(indexAt(e.clientX,e.clientY));}}
      onPointerCancel={e=>{if(pointer.current?.id!==e.pointerId)return;pointer.current=null;drag.current=null;over(null);pick(null);}}
      onPointerUp={e=>{
        if(pointer.current?.id!==e.pointerId)return;
        // Browser auto-scroll can move a different cell under a stationary finger or mouse.
        // Only resolve the end by coordinates for an intentional drag.
        const {x,y}=pointer.current,from=drag.current;
        const i=Math.hypot(e.clientX-x,e.clientY-y)<8?from:indexAt(e.clientX,e.clientY);
        pointer.current=null;drag.current=null;over(null);
        if(i!==null&&from!==null)choose(i,i===from?start:from);
      }}>
      {letters.map((l,i)=><button type="button" key={i} data-cell={i} aria-label={l+' · '+(1+Math.floor(i/size))+', '+(i%size+1)}
        tabIndex={cursor===i?0:-1} onFocus={()=>focusCell(i)} disabled={done} data-mark={i===first?'hint':cells.has(i)?'found':undefined} aria-pressed={i===start||trail.includes(i)||drag.current===i}
        onPointerDown={e=>{if(e.button!==0||!e.isPrimary||pointer.current!==null)return;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};drag.current=i;over(i);setMiss(false);focusCell(i);e.currentTarget.setPointerCapture(e.pointerId);}}
        onClick={e=>{if(e.detail===0)choose(i);}}>{l}</button>)}
    </div>
  </div>;
}
function Rebuses({turn,terms,...round}:Round & {turn:number;terms:OsasunEntry[]}){
  const last=useRef<string|undefined>(round.session.rebus?.card.id);
  const [draw,setDraw]=useState<{turn:number;card:Riddle|null;empty?:boolean}|null>(null);
  const [retry,reload]=useState(0);
  const {eu}=round;
  useEffect(()=>{
    const controller=new AbortController();
    if(round.session.rebus){
      setDraw({turn,card:round.session.rebus.card});
      return;
    }
    const previous=last.current;
    pictureList(signal=>fetchRiddles(signal,previous),controller.signal).then(data=>{
      if(controller.signal.aborted)return;
      const card=pickRiddle(data,previous);
      if(card)last.current=card.id;
      setDraw({turn,card,empty:data.length===0});
    }).catch(()=>{if(!controller.signal.aborted)setDraw({turn,card:null});});
    return ()=>controller.abort();
  },[retry,turn]);
  if(!draw||draw.turn!==turn)return <p role="status">{eu?'Kargatzen…':'Cargando imágenes…'}</p>;
  if(draw.empty)return <section className="q-panel">
    <p role="status">{eu?'Oraindik ez dago hierogliforik errepasatzeko. Amaitu gaurko erronka gaurkoa desblokeatzeko.':'Todavía no hay jeroglíficos para repasar. Completa el reto de hoy para desbloquear el de hoy.'}</p>
    <button className="q-link" onClick={()=>{setDraw(null);reload(retry+1);}}>{eu?'Eguneratu':'Actualizar'}</button>
  </section>;
  if(!draw.card)return <section className="q-panel"><p role="alert">{eu?'Ezin izan dira irudiak kargatu.':'No se ha podido abrir la colección de imágenes.'}</p>
    <button className="q-primary" onClick={()=>{setDraw(null);reload(retry+1);}}>{eu?'Saiatu berriro':'Reintentar'}</button></section>;
  return <Rebus key={turn} {...round} card={draw.card} terms={terms}/>;
}
function Rebus({session,card,terms,eu,next,onPractice}:Round&{card:Riddle;terms:OsasunEntry[]}){
  const saved=session.rebus;
  const [answer,set]=useState(saved?.answer??''),[hint,help]=useState(saved?.hint??false),[wrong,miss]=useState(false),[seen,attempt]=useState(saved?.seen??false);
  const [outcome,finish]=useState<'correct'|'show'|null>(null);

  const [usedHint,markHint]=useState(saved?.usedHint??false);
  useEffect(()=>{
    if(outcome)delete session.rebus;
    else session.rebus={card,answer,hint,seen,usedHint};
    savePoint('rebus',session.rebus??null);
  },[session,card,answer,hint,seen,usedHint,outcome]);
  const [solution,reveal]=useState(card);
  const pictures=usePictures([card.image]);
  const [busy,wait]=useState(false),[error,fail]=useState(false);
  const checking=useRef<AbortController|null>(null);
  useEffect(()=>()=>checking.current?.abort(),[]);
  const check=async(show=false)=>{
    if(outcome||busy||!pictures.ready||(!show&&!answer.trim()))return;
    const controller=new AbortController();
    checking.current=controller;
    const timeout=window.setTimeout(()=>controller.abort(),30000);
    fail(false);wait(true);
    try{
      const result=card.answer
        ?{ok:!show&&[card.answer,...card.accepted??[]].some(w=>sameTerm(answer,w)),card}
        :await club<{ok:boolean;card?:Riddle}>('solve',{id:card.id,guess:show?'':answer,show},controller.signal);
      if(controller.signal.aborted)return;
      if(!show&&!result.ok){miss(true);attempt(true);return;}
      const solved=result.card;
      if(!solved)throw Error();
      reveal(solved);
      finish(result.ok?'correct':'show');
      const term=terms.find(t=>sameTerm(solved.answer,t.lemma_eu)||sameTerm(solved.answer,t.lemma_eu+'a'));
      if(term)onPractice(term.code,result.ok,usedHint||seen);
    }catch{fail(true);}finally{window.clearTimeout(timeout);checking.current=null;wait(false);}
  };
  if(!pictures.ready)return <PictureStatus pictures={pictures} eu={eu} alternate={next}/>;
  return <section className="q-panel riddle-panel">
    <PuzzlePicture eu={eu} resolved={pictures.urls.get(card.image)} src={card.image} alt={eu?card.alt_eu:card.alt_es}/>
    <div className="riddle-copy">
      <div className="q-kicker">{card.weekly?(eu?'AZKEN 7 EGUNETAKO ERRONKAK':'RETOS DE LOS ÚLTIMOS 7 DÍAS'):(eu?'IRUDI BIDEZKO PISTA':'PISTA VISUAL')}</div>
      {!outcome?<form aria-busy={busy} onSubmit={e=>{e.preventDefault();check();}}>
        <h2>{eu?'Zein hitz falta da?':'¿Qué palabra falta?'}</h2>
        <p>{eu?'Osatu esaldia irudiaren laguntzaz.':'Completa la frase en euskera con ayuda de la imagen.'}</p>
        <label>{eu?'Zure erantzuna':'Tu respuesta'}<input value={answer} autoComplete="off" autoCapitalize="none" maxLength={80}
          readOnly={busy} enterKeyHint="go" spellCheck={false} onChange={e=>{miss(false);fail(false);set(e.target.value);}}/></label>
        <div role="status">{error&&<p>Ezin izan da egiaztatu. Saiatu berriro.</p>}{busy&&<p>Egiaztatzen…</p>}{wrong&&<p>{eu?'Saiatu berriro. Begiratu artikuluari ere.':'Prueba otra vez. Fíjate también en el artículo.'}</p>}
          {hint&&<p className="riddle-clue">{eu?card.hint_eu:card.hint_es}</p>}</div>
        <button className="q-primary" disabled={busy||!answer.trim()}>{eu?'Egiaztatu':'Comprobar'} <ArrowRight size={17}/></button>
        <div className="q-links"><button type="button" className="q-link" disabled={busy} aria-expanded={hint} onClick={()=>{markHint(true);help(!hint);}}><Lightbulb size={17}/>{hint?(eu?'Ezkutatu':'Ocultar'):'Pista'}</button>
        <button type="button" className="q-link" disabled={busy} onClick={()=>check(true)}>{eu?'Ikusi erantzuna':'Ver solución'}</button></div>
      </form>:<div role="status">
        <p>{outcome==='correct'?(eu?'Bikain!':'¡Correcto!'):(eu?'Erantzuna':'Solución')}</p>
        <h2 lang="eu">{solution.answer} {solution.meaning_es&&<small lang="es">· {solution.meaning_es}</small>}</h2>
        <p className="riddle-clue">{eu?solution.explain_eu:solution.explain_es}</p>
        <Again eu={eu} next={next}/>
      </div>}
    </div>
  </section>;
}
function FreeWord({session,eu,next,onPractice,terms,corpus,previous,remember}:Round & {terms:OsasunEntry[];corpus:CorpusSnapshot;previous:string[];remember:(list:string[])=>void}){
  const [board]=useState<HitzEzkutuaBoard|null>(()=>{
    if(session.word)return session.word.board;
    const allowedGuesses=wordleDictionary(corpus,5);
    const allowed=new Set(allowedGuesses);
    const pool=terms.filter(t=>(!releaseOrigin.has(corpus)||eligibleSolution(t))&&allowed.has(upper(t.lemma_eu))&&upper(t.lemma_eu)!==corpus.dailyWordle?.word_eu);
    const fresh=pool.filter(t=>!previous.includes(t.code));
    const choices=fresh.length?fresh:pool.filter(t=>t.code!==previous.at(-1));
    const e=choices[Math.floor(Math.random()*choices.length)]||pool[0];
    if(!e)return null;
    const word=upper(e.lemma_eu);
    return {kind:'hitz_ezkutua',word,length:5,attempts:6,playDate:'',allowedGuesses,clue:{id:'practice',sourceCode:e.code,source:formatEntryProvenance(e),label:'1',
      clue:e.definition_eu,original:e.lemma_eu,answer:word,explanation:e.meaning_es,translation_es:e.meaning_es,definition_eu:e.definition_eu}};
  });
  const [guess,setGuess]=useState(session.word?.guess??''),[guesses,update]=useState<string[]>(session.word?.guesses??[]),[notice,setNotice]=useState('');
  const [hint,help]=useState(session.word?.hint??false),[used,flag]=useState(session.word?.used??false);
  useEffect(()=>{
    if(!board)return;
    if(guesses.includes(board.word)||guesses.length===6)delete session.word;
    else session.word={board,guess,guesses,hint,used};
    savePoint('word',session.word?{...session.word,board:{...board,allowedGuesses:[]}}:null);
  },[session,board,guess,guesses,hint,used]);
  const inputRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{if(board)remember([...previous.slice(-4),board.clue.sourceCode]);},[board,remember]);
  if(!board)return <p role="status">{eu?'Ez dago hitz egokirik.':'No hay palabras disponibles de cinco letras.'}</p>;
  const win=guesses.includes(board.word),done=win||guesses.length===6;
  return <section className="daily-wordle q-panel" style={{'--wordle-length':5} as CSSProperties}>
    <div className="q-kicker">
      <span role="status">{notice||((eu?'SAIAKERAK':'INTENTOS')+' · '+guesses.length+'/6')}</span>
      {!done&&<button className="q-link" aria-expanded={hint} onClick={()=>{help(!hint);flag(true);}}><Lightbulb size={17}/>{eu?'Definizioa':'Definición'}</button>}</div>
    {hint&&<p lang="eu">{board.clue.definition_eu}</p>}
    <form className="wordle-workspace" onSubmit={e=>{
      e.preventDefault();
      if(done||guess.length!==5)return;
      if(!board.allowedGuesses.includes(guess)){setNotice(eu?'Hitz hori ez dago zerrendan.':'Esa palabra no figura en la lista.');return;}
      if(guesses.includes(guess)){setNotice(eu?'Hitz hau erabili duzu.':'Ya has probado esa palabra.');return;}
      update([...guesses,guess]);setGuess('');setNotice('');
      if(guess===board.word||guesses.length===5)onPractice(board.clue.sourceCode,guess===board.word,used);
    }}>
      <WordleControls board={board} eu={eu} attempts={6} guesses={guesses} playing={!done} nativeKeyboard={false}
        inputRef={inputRef} guess={guess} setGuess={setGuess} setNotice={setNotice}>
        <div role="status" className="riddle-clue">
          <strong>{win?(eu?'Asmatu duzu!':'¡Acertaste!'):(eu?'Erantzuna':'Solución')}</strong>
          <h2>{board.clue.original} <small>· {board.clue.translation_es}</small></h2>
          <p lang="eu">{board.clue.definition_eu}</p>
          <Again eu={eu} next={next}/>
        </div>
      </WordleControls>
    </form>
    {!done&&<details className="wordle-help text-sm">
      <summary className="py-3 cursor-pointer font-bold">{eu?'Zer esan nahi dute ikurrek?':'¿Qué significan los símbolos?'}</summary>
      <p>{eu?'✓ Leku egokian · ↔ Beste leku batean · × Letra hori ez dago hitzean edo ez da gehiago agertzen.':'✓ En su sitio · ↔ En otra posición · × La letra no aparece o ya se han marcado todas sus apariciones.'}</p>
    </details>}
  </section>;
}
