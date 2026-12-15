import {club,demo} from '../data/clubApi';
import {VocabularyReview} from './VocabularyReview';
import {ConversationPractice,TurnTranslation} from './ConversationPractice';
import {LetterKeyboard,WordleControls} from './WordleControls';
import {submitResult} from '../data/centres';
import {SubmitDaily} from './Centres';
import {Training,type PracticeResult} from './Training';
import {Collection,ResultImage} from './EguneroRewards';
import {BasqueAudio} from './BasqueAudio';
import {Maximize2,Minimize2} from 'lucide-react';
import {missedTerms,queueMissed} from '../data/training';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarCheck2, Check, MessagesSquare, SpellCheck, Clock3, Flame, Grid3X3, Images, RotateCw, Share2, Trophy, X } from 'lucide-react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { madridDate } from '../data/activityRecords';
import { createEguneroChallenge, dailyEvidence, type DailyEvidence, type EguneroChallenge } from '../data/egunero';
import { loadDailyWordleWithEntry } from '../data/oposikAdapter';
import { crosswordCells } from '../data/visualLexicon';
import { isWordleGuessAllowed } from '../engines/newGames';
import {
  EGUNERO_ATTEMPTS, EGUNERO_KEY, EGUNERO_ROUNDS, getEguneroStats, loadEguneroSession,
  newEguneroSession, parseEguneroSession, saveEguneroSession, scoreEguneroPartial, scoreEguneroWordle, totalEguneroScore,
  type EguneroSession,
} from '../storage/egunero';

const rounds = [
  { eu: 'Hitza asmatu', es: 'Adivina la palabra', icon: SpellCheck },
  { eu: 'Irudi-gurutzegrama', es: 'Crucigrama visual', icon: Grid3X3 },
  { eu: 'Kontsulta', es: '¿Qué le dirías?', icon: MessagesSquare },
  { eu: 'Lotu bikoteak', es: 'Empareja imágenes', icon: Images },
];
const button = 'min-h-11 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
const primary = button + ' bg-[#0D7A82] text-white hover:bg-[#095C63]';
const secondary = button + ' border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)]';
const panel = 'rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:p-6 space-y-3 sm:space-y-4';
const neutralImage = 'block h-20 sm:h-24 w-full object-contain rounded-xl bg-[var(--illustration-stage)] p-2';

export function EguneroView({ focusMode=false,onToggleFocus,excluded,lang, corpus, loading, onBack, onDictionary, onPractice, onProgress, onLeague, onSoup, onLearn, onPracticeResult }: {
  onPracticeResult?: PracticeResult;
  onDictionary?:(code:string)=>void;
  onPractice?:()=>void;
  onProgress?:()=>void;onLeague?:()=>void;onSoup?:()=>void;
  focusMode?:boolean;onToggleFocus?:()=>void;
  excluded?:string[];
  onLearn?:(evidence:DailyEvidence)=>void;
  lang: UILang; corpus: CorpusSnapshot; loading: boolean; onBack:()=>void;
}) {
  const eu=lang==='eu';
  const t=(a:string,b:string)=>eu?a:b;
  const [date,setDate]=useState(madridDate);
  const [challenge,setChallenge]=useState<EguneroChallenge|null>(null);
  const [session,setSession]=useState(()=>loadEguneroSession());
  const [failure,setFailure]=useState(false);
  const [retry,setRetry]=useState(0);
  const [saving,setSaving]=useState(true);
  const [skipRequested,setSkipRequested]=useState(false);
  const [manualShare,setManualShare]=useState('');
  const [notice,setNotice]=useState('');
  const inputRef=useRef<HTMLInputElement>(null);
  const [clueId,setClueId]=useState<string>();
  const [nativeKeyboard,setNativeKeyboard]=useState(false);
  const guess=session?.draft??'';
  // Several taps can be queued before React paints. Only chain edits from this render.
  const typing=useRef<{base:EguneroSession;latest:EguneroSession}|null>(null);
  const [selectedImage,setSelectedImage]=useState<string|null>(null);
  const feedback=useRef<HTMLDivElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);

  useEffect(()=>{
    const refresh=()=>setDate(madridDate());
    const timer=window.setInterval(refresh,15000);
    window.addEventListener('focus',refresh);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[]);
  useEffect(()=>{
    setManualShare('');setChallenge(null);setSession(loadEguneroSession(date));setFailure(false);setNotice('');setSelectedImage(null);setClueId(undefined);
  },[date]);

  useEffect(()=>{
    if(loading)return;
    if(!corpus.loadedAt){setFailure(true);return;}
    // A finished result remains available, even if today's source connection
    // is down. Active rounds always use the current published corpus.
    const saved=loadEguneroSession(date);
    if(saved?.scores.length===EGUNERO_ROUNDS&&!saved.reviewing){setSession(saved);return;}
    let cancelled=false;
    setFailure(false);
    const prepare=async()=>{
      try{
        let snapshot=corpus;
        const online=!demo&&Boolean(import.meta.env?.VITE_OPOSIK_SUPABASE_URL);
        if(!online&&corpus.dailyWordle?.play_date!==date){
          const payload=await loadDailyWordleWithEntry();
          if(!payload)throw new Error('Daily word unavailable');
          const entries=payload.entry&&!corpus.entries.some(e=>e.code===payload.entry?.code)?[...corpus.entries,payload.entry]:corpus.entries;
          snapshot={...corpus,entries,dailyWordle:payload.daily};
        }
        const next=online?await club<EguneroChallenge>('daily'):createEguneroChallenge(snapshot);
        if(!next||next.date!==date)throw Error('edition');
        if(cancelled||next.date!==date)return;
        const previous=loadEguneroSession(date);
        if(previous?.scores.length===EGUNERO_ROUNDS&&!previous.reviewing){setSession(previous);return;}
        setChallenge(next);
        const compatible=previous?.challengeId===next.id;
        if(previous&&!compatible){
          // Never silently score old answers against a changed published challenge.
          if(previous.scores.length===EGUNERO_ROUNDS){const result={...previous,reviewing:false};setSession(result);setSaving(saveEguneroSession(result));return;}
          setNotice(t('Gaurko edukia eguneratu da. Erronka berriro hasi behar da.','El contenido de hoy se ha actualizado. Hay que volver a empezar el reto.'));
        }
        const current=compatible?previous:newEguneroSession(date,next.id);
        setSession(current);
        if(current&&!compatible)setSaving(saveEguneroSession(current));
      }catch{
        if(!cancelled)setFailure(true);
      }
    };
    void prepare();
    return ()=>{cancelled=true;};
  // UI language changes must not generate a different challenge.
  },[corpus, loading, date, retry]);

  useEffect(()=>{
    const sync=(event:StorageEvent)=>{
      if(event.key!==EGUNERO_KEY+date&&event.key!==null)return;
      const other=loadEguneroSession(date);
      if(other&&(!challenge||other.challengeId===challenge.id||other.scores.length===4)){
        setSession(other);setSelectedImage(null);
      }
    };
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[date,challenge]);

  const commit=(next:EguneroSession,expected=session)=>{
    if(madridDate()!==next.date){setDate(madridDate());return;}
    // Reconcile with the most recent saved draft before committing a change.
    // A stale tab must not reopen an already graded round or overwrite answers.
    setSkipRequested(false);
    const current=loadEguneroSession(next.date);
    if(current && (current.challengeId!==next.challengeId || (saving && expected && JSON.stringify(current)!==JSON.stringify(parseEguneroSession(expected,next.date))))){
      if(current.challengeId!==next.challengeId && current.scores.length<4){
        setChallenge(null); setRetry(n=>n+1); return;
      }
      setSession(current);return;
    }
    const finishing=challenge && next.scores.length===EGUNERO_ROUNDS && session?.scores.length===EGUNERO_ROUNDS-1;
    if(finishing && challenge){
      const {question,wordle,crossword,pairs}=challenge;
      next={...next,recap:{missed:missedTerms(challenge,next),
        prompt:question.turns.at(-1)?.text_eu || question.prompt_eu, answer:question.answer,
        terms:[{code:wordle.clue.sourceCode,eu:wordle.clue.original,es:wordle.clue.translation_es},
          ...[...crossword.entries.map(e=>e.card),...pairs.images].map(({code,eu,es})=>({code,eu,es}))],
      }};
    }
    setSession(next);
    const saved=saveEguneroSession(next);
    setSaving(saved);
    // Submit before the last explanation is dismissed. Summary and league retry on failure.
    if(finishing&&onLeague)void submitResult(next).catch(()=>{});
    if(saved && finishing && challenge){
      queueMissed(next.recap?.missed??[],next.date);
      onLearn?.(dailyEvidence(challenge,next));
    }
  };
  const active=session ? session.scores.length-(session.reviewing?1:0) : 0;
  const complete=Boolean(session&&session.date===date&&session.scores.length===EGUNERO_ROUNDS&&(!session.reviewing||failure));
  const reviewing=Boolean(session?.reviewing&&challenge);
  useEffect(()=>{
    setSkipRequested(false);
    // Bring the new step into view after the previous step's action disappears.
    heading.current?.focus({preventScroll:true});
    if(heading.current)window.scrollTo({top:0,behavior:'instant'});
  },[active,complete]);
  useEffect(()=>{
    if(reviewing)feedback.current?.scrollIntoView({block:'nearest'});
  },[reviewing,active]);
  const ready=Boolean(challenge&&session&&challenge.id===session.challengeId&&session.date===date);
  const finish=(score:number,patch:Partial<EguneroSession>={})=>{
    if(!session||session.reviewing||session.scores.length>=EGUNERO_ROUNDS)return;

    commit({...session,...patch,draft:undefined,scores:[...session.scores,score],reviewing:true});
    setNotice('');setSelectedImage(null);setClueId(undefined);
  };
  const submitGuess=(event:FormEvent)=>{
    event.preventDefault();
    if(!challenge||!session||reviewing)return;
    if(!isWordleGuessAllowed(challenge.wordle,guess)){setNotice(t('Hitz hori ez dago hiztegian. Ez duzu saiakerarik galdu.','Esa palabra no está en el diccionario. No pierdes un intento.'));return;}
    if(session.guesses.includes(guess)){setNotice(t('Hitz hori erabili duzu dagoeneko.','Ya has utilizado esa palabra.'));return;}
    const guesses=[...session.guesses,guess];
    if(guess===challenge.wordle.word||guesses.length>=EGUNERO_ATTEMPTS){
      finish(scoreEguneroWordle(guesses,challenge.wordle.word,session.hint),{guesses});
    }else{commit({...session,guesses,draft:undefined});setNotice('');}
  };

  const back=<button type="button" onClick={onBack} className="inline-flex items-center gap-2 min-h-11 font-bold text-sm text-[var(--text-accent)]"><ArrowLeft size={18}/>{t('Hasiera','Inicio')}</button>;
  const title=<header data-focused={focusMode} className="daily-tools flex justify-between items-center gap-2 flex-wrap">
    {back}
    <div className="flex items-center">
      {onToggleFocus&&<button type="button" className="p-3 play-focus" aria-label={t('Foku modua','Modo foco')} aria-pressed={focusMode} onClick={onToggleFocus}>
        {focusMode?<Minimize2 size={18}/>:<Maximize2 size={18}/>}
      </button>}
    </div>
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]"><CalendarCheck2 size={16}/>{date}</span>
  </header>;
  const saveIssue=!saving&&<p role="alert" className="text-sm text-[#B45309]">{t('Ezin izan da partida nabigatzaile honetan gorde.','No se pudo guardar la partida en este navegador.')}</p>;

  if(complete&&session){
    const score=totalEguneroScore(session),stats=getEguneroStats(date);
    const names=eu?['Hitza','Gurutzea','Kontsulta','Bikoteak']:['Palabra','Crucigrama','Consulta','Parejas'];
    const share=async()=>{
      const content='OSAHITZ Egunero · '+date+'\n'+score+'/100\n'+session.scores.map(s=>s===25?'🟩':s>0?'🟨':'⬜').join('')+'\n'+location.origin+'/?section=daily';
      setNotice('');setManualShare('');
      if(navigator.share){
        try{await navigator.share({title:'Osahitz · Egunero',text:content});return;}
        catch(error){if((error as Error)?.name==='AbortError')return;}
      }
      try{await navigator.clipboard.writeText(content);setNotice(t('Kopiatuta!','¡Resultado copiado!'));}catch{setManualShare(content);setNotice(t('Kopiatu testua eskuz.','Copia el texto manualmente.'));}
    };
    return <div data-testid="egunero-result"  className="max-w-xl mx-auto space-y-4 pb-8">{title}<section className={panel+' text-center'}>
      <div className="eg-score">
        <h1 ref={heading} tabIndex={-1} className="font-display"><Trophy size={21}/>{t('Gaurko erronka amaituta!','¡Reto de hoy completado!')}</h1>
        <p className="font-display"><span data-testid="egunero-total">{score}</span><small> / 100</small></p>
        <div className="eg-personal">
          <span><Flame size={16}/>{stats.streak} {t('eguneko bolada',stats.streak===1?'día de racha':'días de racha')}</span>
          <span><Trophy size={15}/>{t('Marka','Récord')} · {Math.max(score,stats.best)}</span>
        </div>
      </div>
      <ol className="eg-breakdown" aria-label={t('Probetako puntuak','Puntos por prueba')}>
        {rounds.map((round,i)=><li key={round.eu}>
          <span>{names[i]}</span>
          <strong>{session.scores[i]}<small>/25</small></strong>
          <div aria-hidden="true"><div style={{width:session.scores[i]*4+'%'}}/></div>
          {session.skipped?.includes(i)&&<small>{t('Saltatuta','Omitida')}</small>}
        </li>)}
      </ol>
      <div className="eg-share-row">
        <button type="button" onClick={share}><Share2 size={17}/>{t('Partekatu','Compartir')}</button>
        <ResultImage session={session} streak={stats.streak} lang={lang}/>
      </div>
      {notice&&<p role="status" className="text-sm">{notice}</p>}{saveIssue}
      {manualShare&&<textarea readOnly aria-label={t('Emaitza','Resultado')} className="w-full text-sm p-2" rows={4} value={manualShare} onFocus={e=>e.target.select()}/>}
      <Training onPracticeResult={onPracticeResult} key={date} daily lang={lang} corpus={corpus} session={session} excluded={excluded}/>
      {session.recap&&<section className="eg-takeaway">
        <h2>{session.scores[2]===0?t('Saiatu berriro · Kontsulta','Inténtalo de nuevo · Kontsulta'):t('Gaurko esaldia','La frase de hoy')}</h2>
        <p lang="eu">{session.recap.prompt}</p>
        <ConversationPractice lang={lang} prompt={session.recap.prompt} answer={session.recap.answer}/>
        <details><summary>{t('Ikusi eredua','Ver respuesta modelo')}</summary>
          <blockquote lang="eu">{session.recap.answer}</blockquote>
          <BasqueAudio lang={lang} lines={[session.recap.prompt,session.recap.answer]}/>
        </details>
        {onPractice&&corpus.consultations?.length ? <button className="font-bold min-h-11" type="button" onClick={onPractice}>{t('Jarraitu Kontsultan','Practicar en Kontsulta')} →</button>:null}
      </section>}
      {session.recap&&<VocabularyReview daily lang={lang} onDictionary={onDictionary}
        terms={session.recap.terms.map(({code,eu:term,es})=>{
          const entry=corpus.entries.find(e=>e.code===code&&e.lemma_eu===term&&e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state));
          return {code,eu:term,es:entry?.meaning_es||es,definition:entry?.definition_eu,
            inDictionary:!!entry,priority:session.recap?.missed?.includes(code)};
        })}/>}
      {onSoup&&<button type="button" className={secondary} onClick={onSoup}>{t('Letra-zopa','Sopa de letras')} →</button>}
      <p className="text-sm text-[var(--text-secondary)]">{t('Bihar, beste lau proba.','Mañana, cuatro pruebas nuevas.')}</p>
      <Collection lang={lang} stats={stats} compact/>
      {onLeague&&<SubmitDaily session={session} eu={eu} open={onLeague}/>}
      {onProgress&&<button type="button" className="font-bold min-h-11" onClick={onProgress}>{t('Nire astea ikusi','Ver mi semana')} →</button>}
      <button type="button" onClick={onBack} className={secondary+' w-full'}>{t('Hasierara itzuli','Volver al inicio')}</button>
    </section></div>;
  }
  if(!ready||!challenge||!session){
    return <div className="max-w-xl mx-auto space-y-4 pb-8">{title}<section className={panel}>
      <h1 className="font-display text-3xl font-extrabold">{t('Eguneko erronka','Reto diario')}</h1>
      {failure?<><p role="alert">{t('Gaurko erronka prestatzeko argitaratutako edukia falta da edo ezin izan da kargatu.','Falta contenido publicado para el reto de hoy o no se ha podido cargar.')}</p><button type="button" onClick={()=>setRetry(n=>n+1)} className={primary+' flex items-center gap-2'}><RotateCw size={18}/>{t('Saiatu berriro','Reintentar')}</button></>:<p role="status" className="flex items-center gap-2 text-sm text-[var(--text-secondary)]"><Clock3 size={18}/>{t('Gaurko erronka prestatzen…','Preparando el reto de hoy…')}</p>}
    </section></div>;
  }

  const Icon=rounds[active].icon;
  const cross=challenge.crossword;
  const incomplete=cross.entries.find(e=>session.crossword[e.card.id]?.length!==e.word.length);
  const clue=cross.entries.find(e=>e.card.id===clueId)??incomplete??cross.entries[0];
  const editClue=(id:string,update:(value:string)=>string)=>{
    const prev=typing.current?.base===session?typing.current.latest:session;
    const latest={...prev,crossword:{...prev.crossword,[id]:update(prev.crossword[id]??'')}};
    typing.current={base:session,latest};
    setClueId(id);
    commit(latest,prev);
  };
  const keyPress=(letter:string)=>{

    const field=document.getElementById('cross-'+clue.number+'-'+clue.dir) as HTMLInputElement|null;
    const start=field?.selectionStart??0,end=field?.selectionEnd??0;
    editClue(clue.card.id,old=>end>start?old.slice(0,start)+letter+old.slice(end)
      :letter?(old+letter).slice(0,clue.word.length):old.slice(0,-1));
  };
  const cells=crosswordCells(cross,session.crossword,reviewing&&active===1);
  const conflict=[...cells.values()].some(cell=>cell.conflict);
  const correctPairs=challenge.pairs.images.filter(c=>session.pairs[c.id]===c.id).length;
  const pairCount=challenge.pairs.images.filter(c=>challenge.pairs.words.some(w=>w.id===session.pairs[c.id])).length;
  const crossCount=cross.entries.filter(e=>session.crossword[e.card.id]?.normalize('NFC').toLocaleUpperCase('eu')===e.word).length;
  const activeImage=selectedImage||challenge.pairs.images.find(c=>!session.pairs[c.id])?.id||null;
  const choosePair=(wordId:string)=>{
    if(!activeImage||reviewing)return;
    const pairs=Object.fromEntries(Object.entries(session.pairs).filter(([id,w])=>id!==activeImage&&w!==wordId));
    pairs[activeImage]=wordId;
    commit({...session,pairs});
    setSelectedImage(challenge.pairs.images.find(c=>!pairs[c.id])?.id||null);
  };

  return <div data-testid="egunero-board" data-step={active} className="max-w-xl mx-auto space-y-3 pb-8">{title}
    <div className="eg-mast"><p className="font-display font-extrabold">{t('Eguneko erronka','Reto diario')}</p>
      <div className="eg-points">{totalEguneroScore(session)}/100</div>
    </div>
    <ol className="round-path" aria-label={t('Erronkaren aurrerapena','Progreso del reto')}>
      {rounds.map((round,i)=>{
        const Step=i<active?Check:round.icon;
        return <li key={round.eu} aria-current={i===active?'step':undefined} data-done={i<active}>
          <Step size={18}/><span>{[t('Hitza','Palabra'),t('Gurutzea','Crucigrama'),'Kontsulta',t('Bikoteak','Parejas')][i]}</span>
          {i<active&&<small>{session.scores[i]}/25</small>}
        </li>;
      })}
    </ol>
    <section key={active} className={panel} data-testid={'egunero-round-'+active}>
      <header className="flex items-center gap-3"><div className="game-mark" data-skill={['recall','recall','application','recognition'][active]}><Icon size={23}/></div><div className="min-w-0"><p className="text-xs font-bold text-[var(--text-secondary)]">{t('Proba','Prueba')} {active+1}/4 · 25 {t('puntu','puntos')}</p><h1 ref={heading} tabIndex={-1} className="font-display text-xl sm:text-2xl font-extrabold">{eu?rounds[active].eu:rounds[active].es}</h1></div></header>

      {active===0&&<>
        <form onSubmit={submitGuess} className="eg-word">
          <div className="eg-word-tools">
            <span>{t('5 letra','5 letras')} · {session.guesses.length}/{EGUNERO_ATTEMPTS} {t('saiakera','intentos')}</span>
            {!reviewing&&!session.hint&&<button type="button" onClick={()=>commit({...session,hint:true})}>
              {t('Pista (−3 puntu)','Pista (−3 puntos)')}</button>}
          </div>
          {session.hint&&!reviewing&&<p lang="eu" className="text-sm rounded-xl bg-[var(--surface-accent-soft)] p-3">{challenge.wordle.clue.definition_eu}</p>}
          <div className="wordle-workspace" data-native-keyboard={nativeKeyboard||undefined}>
            <WordleControls board={challenge.wordle} eu={eu} attempts={EGUNERO_ATTEMPTS} guesses={session.guesses}
              playing={!reviewing} nativeKeyboard={nativeKeyboard} inputRef={inputRef}
              inputTestId="egunero-word-input" guess={guess} setGuess={value=>{
                const prev=typing.current?.base===session?typing.current.latest:session;
                const draft=typeof value==='function'?value(prev.draft??''):value;
                if(draft===(prev.draft??''))return;
                const latest={...prev,draft:draft||undefined};
                typing.current={base:session,latest};
                commit(latest,prev);
              }} setNotice={setNotice}/>
          </div>
          {notice&&<p role="status" className="eg-word-notice">{notice}</p>}
          {!reviewing&&<details className="wordle-help text-xs">
            <summary>{t('Nola jokatu eta teklatua','Cómo jugar y teclado')}</summary>
            <p>{t('Asmatu bost letrako osasun-hitza bost saiakeratan.','Adivina el término sanitario de cinco letras en cinco intentos.')}</p>
            <p>✓ {t('Leku zuzena','Posición correcta')} · ↔ {t('Beste leku batean','Otra posición')} · × {t('Ez dago','No está')}</p>
            <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={nativeKeyboard} onChange={e=>setNativeKeyboard(e.target.checked)}/>{t('Gailuaren teklatua erabili','Usar el teclado del dispositivo')}</label>
          </details>}
        </form>
        {reviewing&&<div className="rounded-xl bg-[var(--surface-accent-soft)] p-3"><p className="font-bold text-lg" lang="eu">{challenge.wordle.clue.original} · <span lang="es" className="font-normal text-sm">{challenge.wordle.clue.translation_es}</span></p><p lang="eu" className="text-sm mt-1">{challenge.wordle.clue.definition_eu}</p><BasqueAudio lang={lang} lines={[challenge.wordle.clue.original]}/></div>}
      </>}

      {active===1&&<>
        <p className="text-sm">{t('Idatzi irudietako hitzak hiztegiko forman.','Escribe las palabras como aparecen en el diccionario.')}</p>
        <div className="grid justify-center mx-auto gap-0.5" style={{gridTemplateColumns:'repeat('+cross.cols+', minmax(0,clamp(20px,3dvh,28px)))'}} aria-label={t('Gurutzegrama','Crucigrama')}>
          {Array.from({length:cross.rows*cross.cols},(_,i)=>{
            const row=Math.floor(i/cross.cols),col=i%cross.cols;
            const c=cells.get(row+','+col);
            if(!c)return <span key={i}/>;
            const entries=cross.entries.filter(e=>e.dir==='H'
              ?e.row===row&&e.col<=col&&col<e.col+e.word.length
              :e.col===col&&e.row<=row&&row<e.row+e.word.length);
            const next=entries.find(e=>e!==clue)??clue;
            return <button type="button" key={i} className="cross-cell" data-selected={!reviewing&&entries.includes(clue)}
              data-conflict={c.conflict} disabled={reviewing}
              aria-label={(c.conflict?t('Letra desberdinak','Letras distintas')+' · ':'')+next.number+' · '+(next.dir==='H'?t('Horizontala','Horizontal'):t('Bertikala','Vertical'))+' · '+(c.letter||'—')}
              onClick={()=>{
                setClueId(next.card.id);
                const field=document.getElementById('cross-'+next.number+'-'+next.dir) as HTMLInputElement|null;
                field?.focus({preventScroll:true});
                const k=next.dir==='H'?col-next.col:row-next.row;
                field?.setSelectionRange(k,k+1);
              }}>
              {c.number!==undefined&&<small>{c.number}</small>}{c.conflict?'!':c.letter}
            </button>;
          })}
        </div>
        {conflict&&<p className="cross-conflict" role="status">{t('Bi letrak ez datoz bat. Sakatu ! gurutzatzen diren hitzak txandaka hautatzeko.','Las letras del cruce no coinciden. Pulsa ! para alternar entre las dos palabras.')}</p>}
        <form className="eg-cross space-y-2" onSubmit={ev=>{
          ev.preventDefault();
          if(reviewing)return;
          if(incomplete){
            setClueId(incomplete.card.id);
            document.getElementById('cross-'+incomplete.number+'-'+incomplete.dir)?.focus({preventScroll:true});
          }else finish(scoreEguneroPartial(crossCount,cross.entries.length));
        }}>
          <div className="grid grid-cols-2 gap-3">{cross.entries.map(e=><div key={e.card.id} data-selected={!reviewing&&e===clue||undefined} className="min-w-0 rounded-xl border border-[var(--border-subtle)] p-1 space-y-1">
            <label className="block text-xs font-semibold text-center" htmlFor={reviewing?undefined:'cross-'+e.number+'-'+e.dir}>
              <img src={e.card.src} alt={e.card.es} lang="es" className={neutralImage} width={96} height={96}/>{e.number} · {e.dir==='H'?t('Horizontala','Horizontal'):t('Bertikala','Vertical')} · {e.word.length} {t('letra','letras')}</label>
            {reviewing?<p className="break-words text-sm font-bold" lang="eu">{e.card.eu} <span className="block font-normal" lang="es">{e.card.es}</span><span className="block text-xs">{session.crossword[e.card.id]?.toLocaleUpperCase('eu')===e.word?'✓ '+t('Zuzena','Correcta'):t('Zure erantzuna: ','Tu respuesta: ')+(session.crossword[e.card.id]||'—')}</span></p>:<input data-testid="egunero-cross-answer" id={'cross-'+e.number+'-'+e.dir} value={session.crossword[e.card.id]||''} inputMode={nativeKeyboard?'text':'none'} onFocus={()=>setClueId(e.card.id)} onClick={()=>setClueId(e.card.id)}
              onChange={ev=>editClue(e.card.id,()=>ev.target.value.normalize('NFC').toLocaleUpperCase('eu').replace(/[^\p{L}]/gu,'').slice(0,e.word.length))} maxLength={e.word.length} autoComplete="off" spellCheck={false} className="studio-input w-full min-h-11 px-2 text-base uppercase font-bold"/>}
          </div>)}</div>
          {!reviewing&&<>
            {nativeKeyboard?<button type="submit" disabled={!!incomplete} className={primary+' w-full'}>{t('Egiaztatu','Comprobar')}</button>:
              <LetterKeyboard eu={eu} label={t('Gurutzegrama','Crucigrama')+' · '+clue.number}
                extra={'Ñ'+[...new Set(cross.entries.map(e=>e.word).join('').replace(/[A-ZÑ]/g,''))].join('')}
                typeLetter={keyPress} onDelete={()=>keyPress('')}
                disabled={incomplete===clue}
                submitLabel={incomplete?t('Hurrengoa','Siguiente'):t('Egiaztatu','Comprobar')}/>}
            <label className="flex items-center gap-2 min-h-11 text-xs"><input type="checkbox" checked={nativeKeyboard} onChange={e=>setNativeKeyboard(e.target.checked)}/>{t('Gailuaren teklatua erabili','Usar el teclado del dispositivo')}</label>
          </>}
        </form>
        <p className="text-[10px] text-[var(--text-secondary)]">Health Icons · CC0 1.0</p>
      </>}

      {active===2&&<>
        <div className="rounded-xl bg-[var(--surface-subtle)] p-3 space-y-2">
          <p className="font-bold" lang={lang}>{eu?challenge.question.title_eu:challenge.question.title_es}</p>
          <p className="text-sm">{eu?challenge.question.context_eu:challenge.question.context_es}</p>
          <p className="text-xs text-[var(--text-secondary)]">{t('Helburua: ','Objetivo: ')}{eu?challenge.question.objective_eu:challenge.question.objective_es}</p>
          <BasqueAudio lang={lang} lines={challenge.question.turns.map(t=>t.text_eu)}/>
          {challenge.question.turns.map(turn=><div key={turn.id} className="rounded-lg bg-[var(--surface-card)] p-2 text-sm"><p className="text-xs font-bold text-[var(--text-accent)]">{eu?turn.speaker_eu:turn.speaker_es}</p><p lang="eu">{turn.text_eu}</p></div>)}
        </div>
        <TurnTranslation lang={lang} turns={challenge.question.turns}/>
        <p className="font-bold text-sm">{eu?challenge.question.prompt_eu:challenge.question.prompt_es}</p>
        <fieldset className="space-y-2"><legend className="sr-only">{t('Aukeratu erantzuna','Selecciona una respuesta')}</legend>
          {challenge.question.options.map(option=>{
            const chosen=session.question===option;
            const correct=reviewing&&challenge.question.answer===option;
            return <label key={option} className={'flex items-center gap-2 rounded-xl border p-3 min-h-11 text-sm '+(correct?'border-[#15805E] bg-[var(--surface-accent-soft)]':chosen?'border-[#0D7A82] bg-[var(--surface-accent-soft)]':'border-[var(--border-subtle)]')}>
              <input type="radio" name="egunero-question" checked={chosen} disabled={reviewing} onChange={()=>commit({...session,question:option})} className="accent-[#0D7A82] shrink-0"/><span lang="eu" className="min-w-0">{option}</span>{correct&&<Check size={18} className="shrink-0 text-[#15805E]"/>}
            </label>;
          })}
        </fieldset>
        {!reviewing&&<button type="button" className={primary+' w-full'} disabled={!challenge.question.options.includes(session.question||'')} onClick={()=>finish(session.question===challenge.question.answer?25:0)}>{t('Egiaztatu','Comprobar')}</button>}
        {reviewing&&<div className="rounded-xl bg-[var(--surface-accent-soft)] p-3 space-y-2 text-sm"><p>{eu?challenge.question.explanation_eu:challenge.question.explanation_es}</p><a className="block underline text-xs break-words" href={challenge.question.sourceUrl} target="_blank" rel="noreferrer">{challenge.question.source}</a></div>}
        {reviewing&&<ConversationPractice lang={lang} prompt={challenge.question.turns.at(-1)?.text_eu||challenge.question.prompt_eu}
          answer={challenge.question.answer} translation={challenge.question.answer_es}/>}
        <p className="text-xs text-[var(--text-secondary)]">{t('Hizkuntza-praktika da, ez erabaki klinikoen ebaluazioa.','Es práctica lingüística, no una evaluación de decisiones clínicas.')}</p>
      </>}

      {active===3&&<>
        <p className="text-sm">{reviewing?t('Berrikusi hitzak eta haien esanahia.','Comprueba cada palabra y su significado.'):t('Aukeratu irudi bat eta dagokion hitza.','Selecciona una imagen y su palabra correspondiente.')}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">{challenge.pairs.images.map((c,i)=>{
            const assigned=challenge.pairs.words.find(w=>w.id===session.pairs[c.id]);
            return <button type="button" key={c.id} data-testid="egunero-pair-image" aria-pressed={activeImage===c.id} disabled={reviewing} onClick={()=>setSelectedImage(c.id)} className={'w-full rounded-xl border-2 p-2 text-center space-y-1 '+(activeImage===c.id?'border-[#0D7A82] bg-[var(--surface-accent-soft)]':'border-[var(--border-subtle)]')}>
              <img src={c.src} alt={c.es} lang="es" className="block w-full h-14 sm:h-16 object-contain rounded-lg bg-[var(--illustration-stage)]" width={80} height={80}/>
              <span className="block text-xs font-bold">{i+1}. {reviewing?c.eu:assigned?.eu||t('Aukeratu','Seleccionar')}</span>
              {reviewing&&<span lang="es" className="block text-sm">{c.es}</span>}
              {reviewing&&<span className="block text-xs text-[var(--text-secondary)]">{assigned?.id===c.id?'✓':('× '+t('Zurea: ','Tu respuesta: ')+(assigned?.eu||'—'))}</span>}
            </button>;
          })}</div>
          {reviewing?<div className="space-y-3 self-center">
            <strong>{correctPairs}/3 {t('zuzen','correctas')}</strong>
            <BasqueAudio lang={lang} lines={challenge.pairs.images.map(c=>c.eu)}/>
            <p className="text-sm">{t('Entzun hitzak irudien ordenan eta errepikatu ozen.','Escucha las palabras en el orden de las imágenes y repítelas en voz alta.')}</p>
          </div>:<div className="space-y-2 flex flex-col justify-center">{challenge.pairs.words.map(w=>{
            const assignedIndex=challenge.pairs.images.findIndex(c=>session.pairs[c.id]===w.id);
            return <button type="button" key={w.id} data-testid="egunero-pair-word" disabled={reviewing||!activeImage} onClick={()=>choosePair(w.id)} className={secondary+' w-full break-words text-left '+(assignedIndex>=0?'!border-[#0D7A82]':'')}>
              <span lang="eu">{w.eu}</span>{assignedIndex>=0&&<span className="ml-1 text-xs text-[var(--text-accent)]">· {assignedIndex+1}</span>}
            </button>;
          })}</div>}
        </div>
        {!reviewing&&<button type="button" className={primary+' w-full'} disabled={pairCount!==3} onClick={()=>finish(scoreEguneroPartial(correctPairs,3))}>{t('Egiaztatu','Comprobar')} · {pairCount}/3</button>}
        <p className="text-[10px] text-[var(--text-secondary)]">Health Icons · CC0 1.0</p>
      </>}

      {reviewing?<div ref={feedback} className="eg-feedback rounded-xl border border-[var(--border-accent)] bg-[var(--surface-accent-soft)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2" role="status"><strong>{session.scores[active]===25?t('Bikain!','¡Excelente!'):t('Proba amaituta','Prueba finalizada')}</strong><span className="font-extrabold tabular-nums text-[var(--text-accent)]">+{session.scores[active]}/25</span></div>
        <button type="button" data-testid="egunero-next" onClick={()=>{commit({...session,reviewing:false});setNotice('');}} className={primary+' w-full inline-flex justify-center items-center gap-2'}>{active===3?t('Emaitza ikusi','Ver resultado'):t('Hurrengo proba','Siguiente prueba')}<ArrowRight size={18}/></button>
      </div>:skipRequested?<div className="flex items-center justify-between gap-2 flex-wrap">
        <button type="button" className={secondary} onClick={()=>setSkipRequested(false)}>{t('Jokatzen jarraitu','Seguir jugando')}</button>
        <button type="button" className={primary} onClick={()=>finish(0,{skipped:[...(session.skipped||[]),active]})}>{t('Bai, saltatu (0 puntu)','Sí, omitir (0 puntos)')}</button>
      </div>:<button type="button" data-testid="egunero-skip" className="flex items-center justify-center gap-1.5 w-full min-h-11 text-xs font-bold text-[var(--text-secondary)] hover:underline" onClick={()=>setSkipRequested(true)}><X size={14}/>{t('Proba saltatu (0 puntu)','Omitir prueba (0 puntos)')}</button>}
      {active!==0&&notice&&<p role="status" className="text-sm">{notice}</p>}{saveIssue}
    </section>
  </div>;
}
