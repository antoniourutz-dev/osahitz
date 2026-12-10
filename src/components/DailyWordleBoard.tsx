import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { HitzEzkutuaBoard, UILang } from '../types/osasun';
import { madridDate } from '../data/activityRecords';
import { WORDLE_GENERAL_SOURCE } from '../data/wordleGeneral';
import { isWordleGuessAllowed, wordleFeedback, wordleKeyboardFeedback } from '../engines/newGames';
import { playCorrectSound, playHintSound, playTapSound, playVictoryFanfare, playWrongSound } from '../utils/gameFeel';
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
function readSession(board:HitzEzkutuaBoard):WordleSession{
  try{return restoreWordleSession(JSON.parse(localStorage.getItem(STORAGE+board.playDate)||'null'),board);}
  catch{return emptyWordleSession();}
}
function history():{date:string;result:string}[]{
  try{return Object.keys(localStorage).filter(k=>k.startsWith(STORAGE)).map(k=>({date:k.slice(STORAGE.length),result:JSON.parse(localStorage.getItem(k)||'{}')?.result})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&['won','lost'].includes(x.result));}catch{return [];}
}
interface Props{board:HitzEzkutuaBoard;lang:UILang;soundEnabled?:boolean;onSolved?:(metrics:SolvedMetrics)=>unknown;onRefresh?:()=>void}
export function DailyWordleBoard({board,lang,soundEnabled=true,onSolved,onRefresh}:Props){
  const eu=lang==='eu';
  const [session,setSession]=useState(()=>readSession(board));
  const [guess,setGuess]=useState('');
  const [notice,setNotice]=useState('');
  const [hintOpen,setHintOpen]=useState(false);
  const [allowedFilter,setAllowedFilter]=useState('');
  const [nativeKeyboard,setNativeKeyboard]=useState(false);
  const [expired,setExpired]=useState(()=>madridDate()!==board.playDate);
  const [storageOK,setStorageOK]=useState(true);
  const inputRef=useRef<HTMLInputElement>(null);
  const current=useRef(session);
  useEffect(()=>{
    const sync=()=>{setExpired(madridDate()!==board.playDate);};
    sync();
    // Reconcile old same-day sessions that accepted arbitrary guesses. Keep
    // valid attempts and leave all historical dates untouched.
    try{
      const key=STORAGE+board.playDate;
      const raw=localStorage.getItem(key);
      if(raw){
        const previous=JSON.parse(raw);
        const next=restoreWordleSession(previous,board);
        if(JSON.stringify(previous)!==JSON.stringify(next))localStorage.setItem(key,JSON.stringify(next));
        current.current=next;setSession(next);
      }
    }catch{setStorageOK(false);}
    const timer=window.setInterval(sync,15000);
    const onStorage=(e:StorageEvent)=>{if(e.key===STORAGE+board.playDate||e.key===null){const next=readSession(board);current.current=next;setSession(next);}};
    window.addEventListener('storage',onStorage);window.addEventListener('focus',sync);
    return()=>{window.clearInterval(timer);window.removeEventListener('storage',onStorage);window.removeEventListener('focus',sync);};
  },[board]);
  const persist=(next:WordleSession)=>{
    current.current=next;setSession(next);
    const marks=next.guesses.map((g)=>wordleFeedback(board.word,g));
    try{localStorage.setItem(STORAGE+board.playDate,JSON.stringify({...next,marks}));setStorageOK(true);}catch{setStorageOK(false);}
  };
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();
    if(madridDate()!==board.playDate){setExpired(true);return;}
    const saved=readSession(board),prev=saved.guesses.length>current.current.guesses.length?saved:current.current;
    if(prev.result!=='playing')return;
    if(!new RegExp('^[A-Z]{'+board.length+'}$').test(guess)){setNotice(eu?'Idatzi '+board.length+' letra.':'Introduce '+board.length+' letras.');playWrongSound(soundEnabled);return;}
    if(!isWordleGuessAllowed(board,guess)){
      setNotice(eu?'Hitz hori ez dago OSAHITZ hiztegian. Ez duzu saiakerarik galdu.':'Esta palabra no está en el diccionario de OSAHITZ. No pierdes ningún intento.');
      playWrongSound(soundEnabled);
      inputRef.current?.focus();return;
    }
    if(prev.guesses.includes(guess)){
      setNotice(eu?'Hitz hori dagoeneko erabili duzu. Ez duzu saiakerarik galdu.':'Ya has utilizado esa palabra. No pierdes ningún intento.');
      playWrongSound(soundEnabled);return;
    }
    const guesses=[...prev.guesses,guess],result=guess===board.word?'won':guesses.length===6?'lost':'playing';
    const next:WordleSession={...prev,hint:prev.hint||current.current.hint,guesses,result};
    persist(next);setGuess('');setNotice('');
    if(result==='won'){
      playVictoryFanfare(soundEnabled);
      onSolved?.({hintsUsed:next.hint?1:0,elapsedSec:Math.max(1,Math.round((Date.now()-next.startedAt)/1000)),maxCombo:0,blitzMode:false});
    } else if(result==='lost') {
      playWrongSound(soundEnabled);
    } else {
      playCorrectSound(soundEnabled);
    }
  };
  const share=async()=>{
    const marks={exact:'🟩',present:'🟨',absent:'⬜'};
    const text='OSAHITZ · Hitz Ezkutua '+board.playDate+'\n'+(session.result==='won'?session.guesses.length:'X')+'/6\n'+session.guesses.map(g=>wordleFeedback(board.word,g).map(m=>marks[m]).join('')).join('\n');
    try{await navigator.clipboard.writeText(text);setNotice(eu?'Kopiatuta.':'Resultado copiado.');}catch{setNotice(eu?'Ezin izan da kopiatu.':'No se pudo copiar.');}
  };
  if(expired)return <div role="status" className="p-5 rounded-2xl bg-[#FBF7F0] space-y-3"><p>{eu?'Eguneko hitza aldatu da.':'El reto ha cambiado de fecha.'}</p><button className="tile-btn px-4 py-2 bg-[#0D7A82] text-white" onClick={onRefresh}>{eu?'Gaurko hitza ireki':'Abrir palabra de hoy'}</button></div>;
  const stats=history(),wins=stats.filter(x=>x.result==='won').length;
  const wonDates=new Set(stats.filter(x=>x.result==='won').map(x=>x.date));
  let streak=0;let cursor=new Date(board.playDate+'T12:00:00Z');
  if(session.result==='playing')cursor.setUTCDate(cursor.getUTCDate()-1);
  while(wonDates.has(cursor.toISOString().slice(0,10))){streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}
  const statusLabel={exact:eu?'Leku zuzena':'Posición correcta',present:eu?'Beste leku batean':'En otra posición',absent:eu?'Ez dago':'No está'};
  const statusStyle={exact:'bg-[#15805E] text-white border-[#065F46]',present:'bg-[#B45309] text-white border-[#92400E]',absent:'bg-[#64748B] text-white border-[#475569]'};
  const keyboardFeedback=wordleKeyboardFeedback(board.word,session.guesses);
  const typeLetter=(letter:string)=>{playTapSound(soundEnabled);setGuess(old=>(old+letter).slice(0,board.length));setNotice('');};
  const normalizedAllowedFilter=allowedFilter.trim().toUpperCase().replace(/[^A-Z]/g,'');
  const filteredAllowed=normalizedAllowedFilter?board.allowedGuesses.filter(w=>w.includes(normalizedAllowedFilter)):board.allowedGuesses;
  return <section data-testid="daily-wordle-board" className="responsive-board daily-wordle mx-auto w-full max-w-3xl" style={{'--wordle-length':board.length} as CSSProperties}>
    <header className="wordle-heading"><div><h2 className="font-display text-lg font-extrabold">{eu?'Hitz Ezkutua':'Palabra oculta'}</h2><p className="text-xs text-[#51646F]">{board.playDate} · <span data-testid="wordle-attempts">{board.length} {eu?'letra':'letras'} · {session.guesses.length}/6</span></p></div>
      {session.result==='playing'&&<button type="button" className="wordle-hint-toggle" aria-expanded={hintOpen} onClick={()=>{if(!session.hint){persist({...current.current,hint:true});playHintSound(soundEnabled);}setHintOpen(v=>!v);}}>{eu?'Definizioa':'Definición en euskera'}{session.hint?' ✓':' (+1)'}</button>}
    </header>
    {hintOpen&&<p data-testid="wordle-definition" lang="eu" className="rounded-lg bg-[#E6F5F6] px-3 py-2 text-sm">{board.clue.definition_eu}</p>}
    <form onSubmit={submit} className="wordle-workspace" data-native-keyboard={nativeKeyboard||undefined}>
    <div className="wordle-play-area">
    <div data-testid="wordle-grid" className="wordle-grid mx-auto grid" style={{gridTemplateColumns:'repeat('+board.length+', var(--wordle-cell))'}}>
      {Array.from({length:6},(_,r)=>{
        const attempted=session.guesses[r],feedback=attempted?wordleFeedback(board.word,attempted):null;
        const text=attempted||(r===session.guesses.length&&session.result==='playing'?guess:'');
        return Array.from({length:board.length},(_,c)=>{
          const mark=feedback?.[c];
          return <div key={r+'-'+c} data-wordle-active={r===session.guesses.length&&session.result==='playing'||undefined} data-wordle-cursor={r===session.guesses.length&&c===Math.min(guess.length,board.length-1)&&session.result==='playing'||undefined} aria-label={(text[c]||'—')+(mark?' · '+statusLabel[mark]:'')} className={'aspect-square rounded-md border-2 flex flex-col items-center justify-center font-bold leading-none transition-colors '+(mark?statusStyle[mark]+' wordle-tile-reveal':'border-[#D6DDE0] bg-white text-[#1B2A32]')}>
            <span className="text-sm min-[375px]:text-lg sm:text-xl">{text[c]||''}</span>{mark&&<span className="text-[9px] mt-0.5" aria-hidden="true">{mark==='exact'?'✓':mark==='present'?'↔':'×'}</span>}
          </div>;
        });
      })}
    </div>
    <input ref={inputRef} aria-label={eu?'Idatzi hitza':'Escribe la palabra'} inputMode={nativeKeyboard?'text':'none'} enterKeyHint="done" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={guess} onChange={e=>{setGuess(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,board.length));setNotice('');}} maxLength={board.length} className={nativeKeyboard?"studio-input wordle-native-input w-full min-h-11 px-3 text-base":"wordle-board-input"} />
    </div>
    <div className="wordle-entry-area">
    {session.result==='playing'?<>
      {nativeKeyboard&&<button type="submit" className="tile-btn min-h-11 px-4 py-2 font-bold bg-[#15805E] text-white">{eu?'Bidali':'Enviar'}</button>}
      {!nativeKeyboard&&<div data-testid="wordle-keyboard" role="group" aria-label={eu?'Hitzaren teklatua':'Teclado de Palabra oculta'} className="space-y-1.5 select-none">
        {['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map((row,r)=><div key={row} className="flex justify-center gap-1">
          {[...row].map(letter=>{const mark=keyboardFeedback[letter];return <button key={letter} type="button" data-testid={'wordle-key-'+letter} aria-label={letter+(mark?' · '+statusLabel[mark]:'')} onClick={()=>typeLetter(letter)} className={'min-w-0 flex-1 max-w-[48px] min-h-11 rounded-md border font-bold text-xs sm:text-sm transition-colors '+(mark?statusStyle[mark]:'bg-white border-[#D6DDE0] text-[#1B2A32] hover:border-[#0D7A82]')}>{letter}</button>;})}
          {r===2&&<button type="submit" className="wordle-key-submit min-h-11 rounded-md border font-bold text-xs bg-[#0D7A82] text-white px-2 hover:bg-[#095C63]">{eu?'Bidali':'Enviar'}</button>}
          {r===2&&<button type="button" data-testid="wordle-key-delete" aria-label={eu?'Azken letra ezabatu':'Borrar última letra'} onClick={()=>{playTapSound(soundEnabled);setGuess(old=>old.slice(0,-1));setNotice('');}} className="min-h-11 px-2 rounded-md border border-[#D6DDE0] bg-white font-bold text-sm">⌫</button>}
        </div>)}
      </div>}
    </>:<div role="status" data-testid="wordle-result-card" className="rounded-2xl border-2 border-[#BCDDE0] bg-[#FBF7F0] p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="font-display text-lg text-[#1B2A32]">{session.result==='won'?(eu?'Asmatu duzu!':'¡Acertado!'):(eu?'Sei saiakerak amaitu dira.':'Has agotado los seis intentos.')}</strong>
        <span className="rounded-full bg-[#E6F5F6] border border-[#BCDDE0] px-2.5 py-0.5 text-xs font-mono font-bold text-[#095C63] tabular-nums">{session.result==='won'?`${session.guesses.length}/6`:'X/6'} · {eu?'Bolada':'Racha'} {streak}</span>
      </div>
      <div className="rounded-xl bg-white border border-[#E2D9C8] p-3 space-y-1">
        <p className="font-display text-xl font-extrabold text-[#1B2A32]"><span lang="eu">{board.clue.original}</span> <span className="font-normal text-sm text-[#0D7A82]" lang="es">· {board.clue.translation_es}</span></p>
        <p lang="eu" className="text-sm text-[#31545B] leading-relaxed">{board.clue.definition_eu}</p>
      </div>
      <p className="text-xs text-[#51646F]">{eu?'Hitza gogoratzeko, berrikusi bihar errepaso espaziatuan. Hurrengo hitza bihar.':'Para consolidar este término, vuelve a practicarlo en tu repaso espaciado. Mañana habrá una nueva palabra.'}</p>
      <button type="button" onClick={share} className="tile-btn min-h-11 px-4 py-2 bg-[#0D7A82] text-white font-bold text-sm">{eu?'Emaitza partekatu':'Compartir resultado'}</button>
    </div>}
    </div>
    </form>
    {!storageOK&&<p role="alert" className="text-sm text-[#B45309]">{eu?'Ezin izan da aurrerapena gorde.':'No se ha podido guardar el progreso en este navegador.'}</p>}
    {notice&&<p role="status" className="text-sm">{notice}</p>}
    <details className="wordle-help text-xs text-[#51646F]"><summary>{eu?'Nola jokatu eta teklatua':'Cómo jugar y teclado'}</summary>
      <p className="py-2">{eu?'Asmatu osasun-hitza sei saiakeratan. OSAHITZeko eta hautatutako hiztegi orokorreko hitzak onartzen dira. Eguneko soluzioa osasun-arlokoa da beti.':'Adivina el término sanitario en seis intentos. Se admiten palabras de OSAHITZ y del vocabulario general seleccionado. La solución diaria siempre es sanitaria.'}</p>
      <p>✓ {statusLabel.exact} · ↔ {statusLabel.present} · × {statusLabel.absent}</p>
      <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={nativeKeyboard} onChange={e=>setNativeKeyboard(e.target.checked)}/>{eu?'Gailuaren teklatua erabili':'Usar el teclado del dispositivo'}</label>
    </details>
    <details className="wordle-stats"><summary>{eu?'Nire estatistikak':'Mis estadísticas'}</summary>
    <div className="grid grid-cols-3 gap-2 border-t border-[#D6DDE0] pt-3 text-center">
      {[[eu?'Jokatuta':'Jugadas',stats.length],[eu?'Asmatuta':'Victorias',wins],[eu?'Bolada':'Racha',streak]].map(([label,n])=><div key={label} className="space-y-1"><p className="text-xs text-[#51646F]">{label}</p><p className="text-xl font-bold tabular-nums">{n}</p></div>)}
    </div>
    <p className="text-xs text-[#51646F]">{eu?'Estatistikak gailu honetako nabigatzailean gordetzen dira.':'Las estadísticas se guardan en este navegador.'}</p>
    </details>
    {<details className="text-xs text-[#51646F]"><summary className="cursor-pointer min-h-8">{eu?'Onartutako hitzak':'Palabras admitidas'} · {board.allowedGuesses.length}</summary><div className="space-y-2 py-2"><input type="search" value={allowedFilter} onChange={e=>setAllowedFilter(e.target.value)} aria-label={eu?'Iragazi onartutako hitzak':'Filtrar palabras admitidas'} placeholder={eu?'Egiaztatu hitz bat…':'Comprobar una palabra…'} className="studio-input w-full min-h-10 px-3 py-1.5 text-xs"/><ul data-testid="wordle-allowed-list" aria-label={eu?'Onartutako hitzak':'Palabras admitidas'} className="grid grid-cols-3 sm:grid-cols-5 gap-1 max-h-56 overflow-y-auto p-2 border rounded-lg">{filteredAllowed.map(word=><li key={word}>{word}</li>)}</ul>{filteredAllowed.length===0&&<p>{eu?'Ez dago bat datorren hitzik.':'No hay palabras coincidentes.'}</p>}{board.length===5&&<p><a className="underline" href={WORDLE_GENERAL_SOURCE.url} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.label}</a> · <a className="underline" href={WORDLE_GENERAL_SOURCE.licenseUrl} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.license}</a>. {eu?WORDLE_GENERAL_SOURCE.changesEu:WORDLE_GENERAL_SOURCE.changesEs}</p>}</div></details>}
  </section>;
}
