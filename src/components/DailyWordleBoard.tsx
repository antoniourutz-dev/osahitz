import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { HitzEzkutuaBoard, UILang } from '../types/osasun';
import { madridDate } from '../data/activityRecords';
import { WORDLE_GENERAL_SOURCE } from '../data/wordleGeneral';
import { PRACTICE_SESSION_PREFIX } from '../data/wordleTraining';
import { isWordleGuessAllowed, wordleFeedback, wordleKeyboardFeedback } from '../engines/newGames';
import type { SolvedMetrics } from './GameBoardInteractive';

export interface WordleSession { guesses:string[]; hint:boolean; startedAt:number; result:'playing'|'won'|'lost' }
const STORAGE='osahitz_wordle_v1:';
export function emptyWordleSession():WordleSession{return {guesses:[],hint:false,startedAt:Date.now(),result:'playing'};}
export function restoreWordleSession(raw:unknown,board:HitzEzkutuaBoard):WordleSession{
  if(!raw||typeof raw!=='object')return emptyWordleSession();
  const r=raw as Partial<WordleSession>;
  const guesses:string[]=[];
  if(Array.isArray(r.guesses))for(const guess of r.guesses){
    if(guesses.length===6||guesses.includes(board.word))break;
    if(typeof guess==='string'&&isWordleGuessAllowed(board,guess))guesses.push(guess);
  }
  return {guesses,hint:r.hint===true,startedAt:typeof r.startedAt==='number'&&Number.isFinite(r.startedAt)?Math.min(Date.now(),Math.max(0,r.startedAt)):Date.now(),result:guesses.includes(board.word)?'won':guesses.length===6?'lost':'playing'};
}
function readSession(board:HitzEzkutuaBoard,key=STORAGE+board.playDate):WordleSession{
  try{return restoreWordleSession(JSON.parse(localStorage.getItem(key)||'null'),board);}
  catch{return emptyWordleSession();}
}
function history(practice=false):{date:string;result:string}[]{
  const prefix=practice?PRACTICE_SESSION_PREFIX:STORAGE;
  try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>({date:k.slice(prefix.length),result:JSON.parse(localStorage.getItem(k)||'{}')?.result})).filter(x=>(practice?/^TRAIN-[a-zA-Z0-9-]+$/:/^\d{4}-\d{2}-\d{2}$/).test(x.date)&&['won','lost'].includes(x.result));}catch{return [];}
}
interface Props{board:HitzEzkutuaBoard;lang:UILang;onSolved?:(metrics:SolvedMetrics)=>unknown;onRefresh?:()=>void;practiceId?:string}
export function DailyWordleBoard({board,lang,onSolved,onRefresh,practiceId}:Props){
  const eu=lang==='eu', practice=Boolean(practiceId), storageKey=practice?PRACTICE_SESSION_PREFIX+practiceId:STORAGE+board.playDate;
  const [session,setSession]=useState(()=>readSession(board,storageKey));
  const [guess,setGuess]=useState('');
  const [notice,setNotice]=useState('');
  const [hintOpen,setHintOpen]=useState(false);
  const [nativeKeyboard,setNativeKeyboard]=useState(false);
  const [expired,setExpired]=useState(()=>!practice&&madridDate()!==board.playDate);
  const [storageOK,setStorageOK]=useState(true);
  const inputRef=useRef<HTMLInputElement>(null);
  const current=useRef(session);
  useEffect(()=>{
    const sync=()=>{setExpired(!practice&&madridDate()!==board.playDate);};
    sync();
    // Reconcile old same-day sessions that accepted arbitrary guesses. Keep
    // valid attempts and leave all historical dates untouched.
    try{
      const key=storageKey;
      const raw=localStorage.getItem(key);
      if(raw){
        const previous=JSON.parse(raw);
        const next=restoreWordleSession(previous,board);
        if(JSON.stringify(previous)!==JSON.stringify(next))localStorage.setItem(key,JSON.stringify(next));
        current.current=next;setSession(next);
      }
    }catch{setStorageOK(false);}
    const timer=window.setInterval(sync,15000);
    const onStorage=(e:StorageEvent)=>{if(e.key===storageKey||e.key===null){const next=readSession(board,storageKey);current.current=next;setSession(next);}};
    window.addEventListener('storage',onStorage);window.addEventListener('focus',sync);
    return()=>{window.clearInterval(timer);window.removeEventListener('storage',onStorage);window.removeEventListener('focus',sync);};
  },[board,storageKey,practice]);
  const persist=(next:WordleSession)=>{
    current.current=next;setSession(next);
    try{localStorage.setItem(storageKey,JSON.stringify(next));setStorageOK(true);}catch{setStorageOK(false);}
  };
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();
    if(!practice&&madridDate()!==board.playDate){setExpired(true);return;}
    const saved=readSession(board,storageKey),prev=saved.guesses.length>current.current.guesses.length?saved:current.current;
    if(prev.result!=='playing')return;
    if(!new RegExp('^[A-Z]{'+board.length+'}$').test(guess)){setNotice(eu?'Idatzi '+board.length+' letra.':'Introduce '+board.length+' letras.');return;}
    if(!isWordleGuessAllowed(board,guess)){
      setNotice(eu?'Hitz hori ez dago OSAHITZ hiztegian. Ez duzu saiakerarik galdu.':'Esta palabra no está en el diccionario de OSAHITZ. No pierdes ningún intento.');
      inputRef.current?.focus();return;
    }
    if(prev.guesses.includes(guess)){
      setNotice(eu?'Hitz hori dagoeneko erabili duzu. Ez duzu saiakerarik galdu.':'Ya has utilizado esa palabra. No pierdes ningún intento.');return;
    }
    const guesses=[...prev.guesses,guess],result=guess===board.word?'won':guesses.length===6?'lost':'playing';
    const next:WordleSession={...prev,hint:prev.hint||current.current.hint,guesses,result};
    persist(next);setGuess('');setNotice('');
    if(result==='won'&&!practice)onSolved?.({hintsUsed:next.hint?1:0,elapsedSec:Math.max(1,Math.round((Date.now()-next.startedAt)/1000)),maxCombo:0,blitzMode:false});
  };
  const share=async()=>{
    const marks={exact:'🟩',present:'🟨',absent:'⬜'};
    const text='OSAHITZ · Hitz Ezkutua '+board.playDate+'\n'+(session.result==='won'?session.guesses.length:'X')+'/6\n'+session.guesses.map(g=>wordleFeedback(board.word,g).map(m=>marks[m]).join('')).join('\n');
    try{await navigator.clipboard.writeText(text);setNotice(eu?'Kopiatuta.':'Resultado copiado.');}catch{setNotice(eu?'Ezin izan da kopiatu.':'No se pudo copiar.');}
  };
  if(expired)return <div role="status" className="p-5 rounded-2xl bg-[#FBF7F0] space-y-3"><p>{eu?'Eguneko hitza aldatu da.':'El reto ha cambiado de fecha.'}</p><button className="tile-btn px-4 py-2 bg-[#0D7A82] text-white" onClick={onRefresh}>{eu?'Gaurko hitza ireki':'Abrir palabra de hoy'}</button></div>;
  const stats=history(practice),wins=stats.filter(x=>x.result==='won').length;
  const wonDates=new Set(stats.filter(x=>x.result==='won').map(x=>x.date));
  let streak=0;let cursor=new Date(board.playDate+'T12:00:00Z');
  if(session.result==='playing')cursor.setUTCDate(cursor.getUTCDate()-1);
  while(wonDates.has(cursor.toISOString().slice(0,10))){streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}
  const statusLabel={exact:eu?'Leku zuzena':'Posición correcta',present:eu?'Beste leku batean':'En otra posición',absent:eu?'Ez dago':'No está'};
  const statusStyle={exact:'bg-[#15805E] text-white border-[#065F46]',present:'bg-[#B45309] text-white border-[#92400E]',absent:'bg-[#64748B] text-white border-[#475569]'};
  const keyboardFeedback=wordleKeyboardFeedback(board.word,session.guesses);
  const typeLetter=(letter:string)=>{setGuess(old=>(old+letter).slice(0,board.length));setNotice('');};
  return <section data-testid={practice?"practice-wordle-board":"daily-wordle-board"} className="responsive-board daily-wordle mx-auto w-full max-w-3xl" style={{'--wordle-length':board.length} as CSSProperties}>
    <header className="wordle-heading"><div><h2 className="font-display text-lg font-extrabold">{practice?(eu?"Entrenamendua":"Entrenamiento libre"):"Hitz Ezkutua"}</h2><p className="text-xs text-[#51646F]">{!practice&&board.playDate+" · "} <span data-testid="wordle-attempts">{board.length} {eu?'letra':'letras'} · {session.guesses.length}/6</span></p></div>
      {session.result==='playing'&&<button type="button" className="wordle-hint-toggle" aria-expanded={hintOpen} onClick={()=>{if(!session.hint)persist({...current.current,hint:true});setHintOpen(v=>!v);}}>{eu?'Definizioa':'Definición'}{session.hint?' ✓':' (+1)'}</button>}
    </header>
    {hintOpen&&<p data-testid="wordle-definition" className="rounded-lg bg-[#E6F5F6] px-3 py-2 text-sm">{board.clue.definition_eu}</p>}
    <div className="wordle-workspace">
    <div className="wordle-play-area">
    <div data-testid="wordle-grid" className="wordle-grid mx-auto grid" style={{gridTemplateColumns:'repeat('+board.length+', var(--wordle-cell))'}}>
      {Array.from({length:6},(_,r)=>{
        const attempted=session.guesses[r],feedback=attempted?wordleFeedback(board.word,attempted):null;
        const text=attempted||(r===session.guesses.length&&session.result==='playing'?guess:'');
        return Array.from({length:board.length},(_,c)=>{
          const mark=feedback?.[c];
          return <div key={r+'-'+c} aria-label={(text[c]||'—')+(mark?' · '+statusLabel[mark]:'')} className={'aspect-square rounded-md border-2 flex flex-col items-center justify-center font-bold leading-none '+(mark?statusStyle[mark]:'border-[#D6DDE0] bg-white text-[#1B2A32]')}>
            <span className="text-sm min-[375px]:text-lg sm:text-xl">{text[c]||''}</span>{mark&&<span className="text-[9px] mt-0.5" aria-hidden="true">{mark==='exact'?'✓':mark==='present'?'↔':'×'}</span>}
          </div>;
        });
      })}
    </div>
    </div>
    <div className="wordle-entry-area">
    {session.result==='playing'?<>
      <form onSubmit={submit} className="flex gap-2">
        <input ref={inputRef} aria-label={eu?'Idatzi hitza':'Escribe la palabra'} inputMode={nativeKeyboard?'text':'none'} enterKeyHint="done" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={guess} onChange={e=>{setGuess(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,board.length));setNotice('');}} maxLength={board.length} className="studio-input flex-1 min-w-0 px-2 sm:px-3 py-2 text-base font-mono font-bold uppercase tracking-wider" />
        <button type="submit" className="tile-btn shrink-0 px-3 sm:px-4 py-2 font-bold bg-[#15805E] text-white">{eu?'Bidali':'Enviar'}</button>
      </form>
      {!nativeKeyboard&&<div data-testid="wordle-keyboard" role="group" aria-label={eu?'Hitzaren teklatua':'Teclado de Wordle'} className="space-y-1.5 select-none">
        {['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map((row,r)=><div key={row} className="flex justify-center gap-1">
          {[...row].map(letter=>{const mark=keyboardFeedback[letter];return <button key={letter} type="button" data-testid={'wordle-key-'+letter} aria-label={letter+(mark?' · '+statusLabel[mark]:'')} onClick={()=>typeLetter(letter)} className={'min-w-0 flex-1 max-w-[42px] min-h-11 rounded-md border font-bold text-xs sm:text-sm '+(mark?statusStyle[mark]:'bg-white border-[#D6DDE0] text-[#1B2A32]')}>{letter}</button>;})}
          {r===2&&<button type="button" data-testid="wordle-key-delete" aria-label={eu?'Azken letra ezabatu':'Borrar última letra'} onClick={()=>{setGuess(old=>old.slice(0,-1));setNotice('');}} className="min-h-11 px-2 rounded-md border border-[#D6DDE0] bg-white font-bold text-sm">⌫</button>}
        </div>)}
      </div>}
    </>:<div role="status" className="rounded-2xl border border-[#D6DDE0] bg-[#FBF7F0] p-4 space-y-2">
      <strong className="text-lg">{session.result==='won'?(eu?'Asmatu duzu!':'¡Acertado!'):(eu?'Sei saiakerak amaitu dira.':'Has agotado los seis intentos.')}</strong>
      <p className="text-xl font-bold">{board.clue.original} · {board.clue.translation_es}</p><p className="text-sm">{board.clue.definition_eu}</p>
      <p className="text-sm text-[#51646F]">{practice?(eu?'Beste partida bat egin dezakezu.':'Puedes jugar otra partida.'):(eu?'Hurrengo hitza bihar.':'Mañana habrá una nueva palabra.')}</p>
      {practice?<button type="button" onClick={onRefresh} className="tile-btn px-4 py-2 bg-[#0D7A82] text-white font-bold">{eu?'Beste hitz bat':'Otra palabra'}</button>:<button type="button" onClick={share} className="tile-btn px-4 py-2 bg-[#0D7A82] text-white font-bold">{eu?'Emaitza partekatu':'Compartir resultado'}</button>}
    </div>}
    </div>
    </div>
    {!storageOK&&<p role="alert" className="text-sm text-[#B45309]">{eu?'Ezin izan da aurrerapena gorde.':'No se ha podido guardar el progreso en este navegador.'}</p>}
    {notice&&<p role="status" className="text-sm">{notice}</p>}
    <details className="wordle-help text-xs text-[#51646F]"><summary>{eu?'Nola jokatu eta teklatua':'Cómo jugar y teclado'}</summary>
      <p className="py-2">{practice?(eu?'Entrenamenduak ez du eguneko erronka edo bolada aldatzen.':'La práctica no altera el reto ni la racha diaria.'):(eu?'Asmatu osasun-hitza sei saiakeratan. OSAHITZeko eta hautatutako hiztegi orokorreko hitzak onartzen dira. Eguneko soluzioa osasun-arlokoa da beti.':'Adivina el término sanitario en seis intentos. Se admiten palabras de OSAHITZ y del vocabulario general seleccionado. La solución diaria siempre es sanitaria.')}</p>
      <p>✓ {statusLabel.exact} · ↔ {statusLabel.present} · × {statusLabel.absent}</p>
      <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={nativeKeyboard} onChange={e=>setNativeKeyboard(e.target.checked)}/>{eu?'Gailuaren teklatua erabili':'Usar el teclado del dispositivo'}</label>
    </details>
    <details className="wordle-stats"><summary>{eu?'Nire estatistikak':'Mis estadísticas'}</summary>
    <div className="grid grid-cols-3 gap-2 border-t border-[#D6DDE0] pt-3 text-center">
      {[[eu?'Jokatuta':'Jugadas',stats.length],[eu?'Asmatuta':'Victorias',wins],[practice?(eu?'Galduak':'Derrotas'):(eu?'Bolada':'Racha'),practice?stats.length-wins:streak]].map(([label,n])=><div key={label} className="space-y-1"><p className="text-xs text-[#51646F]">{label}</p><p className="text-xl font-bold tabular-nums">{n}</p></div>)}
    </div>
    <p className="text-xs text-[#51646F]">{eu?'Estatistikak gailu honetako nabigatzailean gordetzen dira.':'Las estadísticas se guardan en este navegador.'}</p>
    </details>
    <AllowedGuessList board={board} lang={lang}/>
  </section>;
}

function AllowedGuessList({board,lang}:{board:HitzEzkutuaBoard;lang:UILang}){
 const eu=lang==='eu',[query,setQuery]=useState(''),[page,setPage]=useState(0);
 const words=board.allowedGuesses.filter(w=>w.includes(query.trim().toUpperCase()));
 const perPage=60,pages=Math.max(1,Math.ceil(words.length/perPage)),index=Math.min(page,pages-1);
 return <details data-testid="wordle-dictionary" className="text-sm text-[#51646F] rounded-xl border border-[#D6DDE0] p-3">
  <summary className="cursor-pointer min-h-8 font-bold">{eu?'Onartutako hitzak':'Palabras admitidas'} · {board.allowedGuesses.length}</summary>
  <p className="text-xs mb-2">{eu?'Saiakeretarako zerrenda alfabetikoa; ez du eguneroko soluzioen egutegia erakusten.':'Lista alfabética de intentos; no muestra el calendario de soluciones.'}</p>
  <label className="block text-xs font-semibold">{eu?'Bilatu hitza':'Buscar palabra'}<input data-testid="wordle-dictionary-search" className="studio-input w-full mt-1 px-2 py-2 text-base" value={query} onChange={e=>{setQuery(e.target.value.slice(0,board.length));setPage(0);}} /></label>
  <div className="mt-2 text-xs" role="status">{words.length} {eu?'emaitza':'resultados'}</div>
  <div data-testid="wordle-dictionary-results" className="grid grid-cols-3 sm:grid-cols-5 gap-1 my-2 font-mono text-xs">{words.slice(index*perPage,(index+1)*perPage).map(word=><span key={word} className="rounded bg-[#F1F5F5] p-1 text-center">{word}</span>)}</div>
  <div className="flex items-center justify-between gap-2 text-xs"><button type="button" disabled={index===0} className="min-h-11 underline disabled:opacity-40" onClick={()=>setPage(index-1)}>{eu?'Aurrekoa':'Anterior'}</button><span>{index+1}/{pages}</span><button type="button" disabled={index+1>=pages} className="min-h-11 underline disabled:opacity-40" onClick={()=>setPage(index+1)}>{eu?'Hurrengoa':'Siguiente'}</button></div>
  {board.length===5&&<p className="text-xs mt-2"><a className="underline" href={WORDLE_GENERAL_SOURCE.url} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.label}</a> · <a className="underline" href={WORDLE_GENERAL_SOURCE.licenseUrl} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.license}</a>. {eu?WORDLE_GENERAL_SOURCE.changesEu:WORDLE_GENERAL_SOURCE.changesEs}</p>}
 </details>;
}
