import {useEffect,useMemo,useState} from 'react';
import {knownLetters,openingChoices,openingWords} from '../data/wordleCoach';
import type {Dispatch,RefObject,SetStateAction,ReactNode} from 'react';
import type { HitzEzkutuaBoard } from '../types/osasun';
import { wordleFeedback, wordleKeyboardFeedback } from '../engines/newGames';

interface Props {
  board:HitzEzkutuaBoard & {
    marks?:ReturnType<typeof wordleFeedback>[];
    keyboard?:ReturnType<typeof wordleKeyboardFeedback>;
  };
  eu:boolean;
  attempts:number;
  guesses:string[];
  playing:boolean;
  nativeKeyboard:boolean;
  inputRef:RefObject<HTMLInputElement|null>;
  inputTestId?:string;
  guess:string;
  setGuess:Dispatch<SetStateAction<string>>;
  setNotice:(text:string)=>void;
  children?:ReactNode;
}

// Both modes use the same keyboard and feedback. The parent owns scoring and persistence.
export function WordleControls({board,eu,attempts,guesses,playing,nativeKeyboard,inputRef,inputTestId,guess,setGuess,setNotice,children}:Props){
  const {statusLabel,statusStyle}=keyStyles(eu);
  const keyboardFeedback=board.keyboard??wordleKeyboardFeedback(board.word,guesses);
  const marksFor=(word:string,i:number)=>board.marks?.[i]??(board.word?wordleFeedback(board.word,word):[]);
  const typeLetter=(letter:string)=>{inputRef.current?.focus({preventScroll:true});setGuess(old=>(old+letter).slice(0,board.length));setNotice('');};
  const clues=knownLetters(board.length,guesses.map((guess,i)=>({guess,marks:marksFor(guess,i)})));
  const [examplePage,setExamplePage]=useState(0);
  const suggest=playing&&guesses.length===0;
  const choices=useMemo(()=>suggest?openingChoices(board):[],[suggest,board]);
  const starters=openingWords(board,examplePage,choices);
  const canRotate=choices.length>3;
  useEffect(()=>{
    if(!playing||nativeKeyboard)return;
    const onKey=(event:KeyboardEvent)=>{
      if(event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented||event.isComposing)return;
      const target=event.target;
      const field=inputRef.current;
      if(!field||!(target instanceof HTMLElement)||target.isContentEditable||
        target.closest('input,textarea,select,dialog,[role=dialog],summary'))return;
      if(target!==document.body&&!field.form?.contains(target)&&!target.matches('h1'))return;
      if(!/^[a-z]$/i.test(event.key)&&event.key!=='Backspace')return;
      event.preventDefault();
      field.focus({preventScroll:true});
      setGuess(old=>event.key==='Backspace'?old.slice(0,-1):(old+event.key.toUpperCase()).slice(0,board.length));
      setNotice('');
    };
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[playing,nativeKeyboard,inputRef,board.length,setGuess,setNotice]);
  return <>
    <div className="wordle-play-area">
    <div data-testid="wordle-grid" className="wordle-grid mx-auto grid" style={{gridTemplateColumns:'repeat('+board.length+', var(--wordle-cell))'}}>
      {Array.from({length:attempts},(_,r)=>{
        const attempted=guesses[r],feedback=attempted?marksFor(attempted,r):null;
        const text=attempted||(r===guesses.length&&playing?guess:'');
        return Array.from({length:board.length},(_,c)=>{
          const mark=feedback?.[c];
          return <div key={r+'-'+c} data-wordle-active={r===guesses.length&&playing||undefined} data-wordle-cursor={r===guesses.length&&c===Math.min(guess.length,board.length-1)&&playing||undefined} aria-label={(text[c]||'—')+(mark?' · '+statusLabel[mark]:'')} className={'aspect-square rounded-md border-2 flex flex-col items-center justify-center font-bold leading-none transition-colors '+(mark?statusStyle[mark]+' wordle-tile-reveal':'border-[#D6DDE0] bg-white text-[#1B2A32]')}>
            <span className="text-sm min-[375px]:text-lg sm:text-xl">{text[c]||''}</span>{mark&&<span className="text-[9px] mt-0.5" aria-hidden="true">{mark==='exact'?'✓':mark==='present'?'↔':'×'}</span>}
          </div>;
        });
      })}
    </div>
    {playing&&<input data-testid={inputTestId} ref={inputRef} aria-label={eu?'Idatzi hitza':'Escribe la palabra'} inputMode={nativeKeyboard?'text':'none'} enterKeyHint="done" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={guess} onChange={e=>{setGuess(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,board.length));setNotice('');}} maxLength={board.length} className={nativeKeyboard?"studio-input wordle-native-input w-full min-h-11 px-3 text-base":"wordle-board-input"} />}
    </div>
    <div className="wordle-entry-area">
    {playing&&<div className="coaching" aria-live="polite">
      {guesses.length?<div className="known-letters">
        <span>{eu?'Mantendu':'Conserva'} <b>{clues.fixed}</b></span>
        {clues.move&&<span>{eu?'Mugitu':'Mueve'} <b>{clues.move.split('').join(' ')}</b></span>}
        {clues.avoid&&<span>{eu?'Saihestu':'Evita'} <b>{clues.avoid.split('').join(' ')}</b></span>}
      </div>:<>
        <p>{starters.length
          ?eu?'Idatzi hitz bat edo hautatu adibide bat.':'Escribe una palabra o elige un ejemplo.'
          :eu?'Idatzi bost letrako hitz bat.':'Escribe una palabra de cinco letras.'}
          {canRotate&&<button type="button" className="ml-2 min-h-8 font-bold text-teal-800 underline underline-offset-2"
            onClick={()=>setExamplePage(n=>n+1)}>{eu?'Beste adibide batzuk':'Otros ejemplos'}</button>}</p>
        <div className="openers">{starters.map(([word,meaning])=><button type="button" key={word} onClick={()=>{
          setGuess(word);setNotice('');inputRef.current?.focus({preventScroll:true});
        }}><b lang="eu">{word}</b><small lang="es">{meaning}</small></button>)}</div>
      </>}
    </div>}
    {playing?<>
      {nativeKeyboard&&<button type="submit" disabled={guess.length!==board.length} className="tile-btn min-h-11 px-4 py-2 font-bold bg-[#15805E] text-white">{eu?'Bidali':'Enviar'}</button>}
      {!nativeKeyboard&&<LetterKeyboard eu={eu} label={eu?'Hitzaren teklatua':'Teclado de Palabra oculta'}
        keyboardFeedback={keyboardFeedback} typeLetter={typeLetter} disabled={guess.length!==board.length}
        submitLabel={eu?'Bidali':'Enviar'} onDelete={()=>{inputRef.current?.focus({preventScroll:true});setGuess(old=>old.slice(0,-1));setNotice('');}}/>}
    </>:children}
    </div>
  </>;
}

function keyStyles(eu:boolean){
  const statusLabel={exact:eu?'Leku zuzena':'Posición correcta',present:eu?'Beste leku batean':'En otra posición',absent:eu?'Ez dago':'No está'};
  const statusStyle={exact:'bg-[#15805E] text-white border-[#065F46]',present:'bg-[#B45309] text-white border-[#92400E]',absent:'bg-[#64748B] text-white border-[#475569]'};
  return {statusLabel,statusStyle};
}

export function LetterKeyboard({eu,label,keyboardFeedback={},typeLetter,onDelete,disabled,submitLabel,extra=''}:{
  eu:boolean; label:string; keyboardFeedback?:ReturnType<typeof wordleKeyboardFeedback>;
  typeLetter:(letter:string)=>void; onDelete:()=>void; disabled:boolean; submitLabel:string; extra?:string;
}){
  const {statusLabel,statusStyle}=keyStyles(eu);
  return <div data-testid="wordle-keyboard" role="group" aria-label={label} className="space-y-1.5 select-none">
        {['QWERTYUIOP','ASDFGHJKL'+extra,'ZXCVBNM'].map((row,r)=><div key={row} className="flex justify-center gap-1">
          {[...row].map(letter=>{const mark=keyboardFeedback[letter];return <button key={letter} type="button" data-testid={'wordle-key-'+letter} data-mark={mark} aria-label={letter+(mark?' · '+statusLabel[mark]:'')} onClick={()=>typeLetter(letter)} className={'min-w-0 flex-1 max-w-[48px] min-h-11 rounded-md border font-bold text-xs sm:text-sm transition-colors '+(mark?statusStyle[mark]:'bg-white border-[#D6DDE0] text-[#1B2A32] hover:border-[#0D7A82]')}>{letter}</button>;})}
          {r===2&&<button type="submit" disabled={disabled} className="wordle-key-submit min-h-11 rounded-md border font-bold text-xs bg-[#0D7A82] text-white px-2 hover:bg-[#095C63]">{submitLabel}</button>}
          {r===2&&<button type="button" data-testid="wordle-key-delete" aria-label={eu?'Azken letra ezabatu':'Borrar última letra'} onClick={onDelete} className="min-h-11 px-2 rounded-md border border-[#D6DDE0] bg-white font-bold text-sm">⌫</button>}
        </div>)}
      </div>;
}
