import {dailyCorpus} from '../data/lexicon/origin';
import {restoreDaily,type DailyDraft} from '../storage/dailyResume';
import {readSave,savePoint} from '../storage/resume';
import {retainPictures} from '../data/pictures';
import {PictureStatus,usePictures} from './Pictures';
import {club,demo} from '../data/clubApi';
import {VocabularyReview} from './VocabularyReview';
import {DailyRebus,DailySoup} from './DailyPuzzles';
import {PuzzlePicture} from './PuzzlePicture';
import {LetterKeyboard,WordleControls} from './WordleControls';
import {DailyStandings} from './Centres';
import {Training,type PracticeResult} from './Training';
import {Collection,ResultImage} from './EguneroRewards';
import {Maximize2,Minimize2} from 'lucide-react';
import {missedTerms,queueMissed} from '../data/training';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarCheck2, Check, Puzzle, Search, SpellCheck, Clock3, Flame, Grid3X3, Images, RotateCw, Share2, Trophy, X } from 'lucide-react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { madridDate } from '../data/activityRecords';
import { createEguneroChallenge, dailyEvidence, type DailyEvidence, type EguneroChallenge } from '../data/egunero';
import { loadDailyWordleWithEntry } from '../data/oposikAdapter';
import { crosswordCells } from '../data/visualLexicon';
import { isWordleGuessAllowed } from '../engines/newGames';
import {
  EGUNERO_ATTEMPTS, EGUNERO_KEY, EGUNERO_ROUNDS, isFinished, roundLabels, roundLimit, getEguneroStats, loadEguneroSession,
  newEguneroSession, parseEguneroSession, saveEguneroSession, scoreEguneroPartial, scoreEguneroWordle, totalEguneroScore, timedScore, timeLabel,
  type EguneroSession,
} from '../storage/egunero';

type VerifiedGame=EguneroChallenge & {preload?:string[];revision:number;progress:EguneroSession};
function restore(game:VerifiedGame,local:EguneroSession|null){
  return restoreDaily(game,local,readSave<DailyDraft>('daily'));
}
function corrections(c:EguneroChallenge,s:EguneroSession){
  const list:{round:number;attempt:string;answer:string;clue:string}[]=[];
  const add=(round:number,attempt:string|undefined,answer:string,clue:string)=>{
    list.push({round,attempt:attempt||'—',answer,clue});
  };
  if(s.scores[0]<20)add(0,s.guesses.join(' · '),c.wordle.word,c.wordle.clue.translation_es||'');
  for(const entry of c.crossword.entries){
    const attempt=s.crossword[entry.card.id];
    if(attempt!==entry.word||s.skipped?.includes(1))add(1,attempt,entry.word,entry.card.es);
  }
  if(s.scores[2]<20)add(2,s.rebus.join(' · '),c.rebus.answer,c.rebus.explain_eu||c.rebus.hint_eu);
  for(const card of c.pairs.images){
    if(s.pairs[card.id]!==card.id||s.skipped?.includes(3)){
      add(3,c.pairs.words.find(w=>w.id===s.pairs[card.id])?.eu,card.eu,card.es);
    }
  }
  for(const [i,word] of c.soup.words.entries()){
    if(!s.soup[word]||s.skipped?.includes(4))add(4,undefined,word,c.soup.terms[i].es);
  }
  return list;
}
function withRecap(challenge:EguneroChallenge,next:EguneroSession):EguneroSession{
  const {rebus,wordle,crossword,pairs,soup}=challenge;
  return {...next,recap:{
    missed:missedTerms(challenge,next),corrections:corrections(challenge,next),
    prompt:rebus.hint_eu, answer:rebus.answer,
    terms:[{code:wordle.clue.sourceCode,eu:wordle.clue.original,es:wordle.clue.translation_es},
      ...[...crossword.entries.map(e=>e.card),...pairs.images].map(({code,eu,es})=>({code,eu,es})),...soup.terms],
  }};
}

const rounds = [
  { eu: 'Hitza asmatu', es: 'Adivina la palabra', icon: SpellCheck },
  { eu: 'Irudi-gurutzegrama', es: 'Crucigrama visual', icon: Grid3X3 },
  { eu: 'Hieroglifoa', es: 'Jeroglífico', icon: Puzzle },
  { eu: 'Lotu bikoteak', es: 'Empareja imágenes', icon: Images },
  { eu: 'Letra-zopa', es: 'Sopa de letras', icon: Search },
];
const button = 'min-h-11 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
const primary = button + ' bg-[#0D7A82] text-white hover:bg-[#095C63]';
const secondary = button + ' border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)]';
const panel = 'rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:p-6 space-y-3 sm:space-y-4';


export function EguneroView({ focusMode=false,onToggleFocus,excluded,lang, corpus, loading, onBack, onDictionary, onLeague, onSoup, onLearn, onPracticeResult }: {
  onPracticeResult?: PracticeResult;
  onDictionary?:(code:string)=>void;
  onLeague?:()=>void;onSoup?:()=>void;
  focusMode?:boolean;onToggleFocus?:()=>void;
  excluded?:string[];
  onLearn?:(evidence:DailyEvidence)=>void;
  lang: UILang; corpus: CorpusSnapshot; loading: boolean; onBack:()=>void;
}) {
  const eu=lang==='eu';
  const t=(a:string,b:string)=>eu?a:b;
  const online=!demo&&Boolean(import.meta.env?.VITE_OPOSIK_SUPABASE_URL);
  // Online play is already curated server-side. Don't block or restart it
  // when the dictionary and additional references finish refreshing.
  const source=online?null:corpus;
  const waiting=!online&&loading;
  const [date,setDate]=useState(madridDate);
  const [challenge,setChallenge]=useState<EguneroChallenge|null>(null);
  const [session,setSession]=useState(()=>loadEguneroSession());
  const [failure,setFailure]=useState(false);
  const [retry,setRetry]=useState(0);
  const [saving,setSaving]=useState(true);
  const [skipRequested,setSkipRequested]=useState(false);
  const [manualShare,setManualShare]=useState('');
  const pending=useRef(false);
  const [checking,setChecking]=useState(false);
  const [notice,setNotice]=useState('');
  const inputRef=useRef<HTMLInputElement>(null);
  const [selectedImage,setSelectedImage]=useState<string|null>(null);
  const [clueId,setClueId]=useState<string>();
  const [nativeKeyboard,setNativeKeyboard]=useState(false);
  useEffect(()=>{
    if(!session||!challenge||challenge.id!==session.challengeId||session.reviewing)return;
    const {date,challengeId:id,draft,crossword,rebusDraft,pairs,soup,scores,guesses,rebus}=session;
    savePoint('daily',isFinished(session)?null:{date,id,stage:scores.length,attempts:guesses.length+rebus.length,draft,crossword,rebusDraft,pairs,soup,
      clueId:scores.length===1?clueId:undefined,selectedImage:scores.length===3?selectedImage:undefined});
  },[session,challenge,clueId,selectedImage]);
  const guess=session?.draft??'';
  // Several taps can be queued before React paints. Only chain edits from this render.
  const typing=useRef<{base:EguneroSession;latest:EguneroSession}|null>(null);
  const [outcome,setOutcome]=useState<{index:number;points:number;skipped:boolean;solution?:string}>();

  const [reviewOpen,setReviewOpen]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);

  useEffect(()=>{
    const refresh=()=>setDate(madridDate());
    const timer=window.setInterval(refresh,15000);
    window.addEventListener('focus',refresh);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[]);
  useEffect(()=>{
    setOutcome(undefined);setReviewOpen(false);setManualShare('');setChallenge(null);setSession(loadEguneroSession(date));setFailure(false);setNotice('');setSelectedImage(null);setClueId(undefined);
  },[date]);

  useEffect(()=>{
    if(waiting)return;
    // A finished result remains available, even if today's source connection
    // is down. Active rounds always use the current published corpus.
    const saved=loadEguneroSession(date);
    if(isFinished(saved)&&!saved.reviewing){
      savePoint('daily',null);
      setSession(saved);
      // The last checkpoint survives even when the previous device closed
      // before its optional review was synced. Rebuild that review on demand.
      if(!online||saved.version===1||saved.recap?.corrections||!reviewOpen)return;
    }
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),30000);
    let cancelled=false;
    setFailure(false);
    const prepare=async()=>{
      try{
        let snapshot=dailyCorpus(corpus);
        if(!online&&!source?.loadedAt)throw Error('Missing corpus');
        if(!online&&corpus.dailyWordle?.play_date!==date){
          const payload=await loadDailyWordleWithEntry();
          if(!payload)throw new Error('Daily word unavailable');
          const entries=payload.entry&&!snapshot.entries.some(e=>e.code===payload.entry?.code)?[...snapshot.entries,payload.entry]:snapshot.entries;
          snapshot={...snapshot,entries,dailyWordle:payload.daily};
        }
        const next=online?await club<EguneroChallenge>('daily',{version:2},controller.signal):createEguneroChallenge(snapshot);
        if(!next?.soup||!next.rebus||next.date!==date)throw Error('edition');
        if(cancelled||next.date!==date)return;
        const previous=loadEguneroSession(date);
        if(isFinished(previous)&&!previous.reviewing){
          if(online&&previous.version===2&&previous.challengeId===next.id&&!previous.recap?.corrections&&
              (next as VerifiedGame).progress?.scores.length===EGUNERO_ROUNDS){
            const recovered=withRecap(next,previous);
            setSession(recovered);setSaving(saveEguneroSession(recovered));
          }
          return;
        }
        setChallenge(next);
        const compatible=previous?.challengeId===next.id;
        if(previous&&!compatible){
          // Never silently score old answers against a changed published challenge.
          if(isFinished(previous)){const result={...previous,reviewing:false};setSession(result);setSaving(saveEguneroSession(result));return;}
          setNotice(t('Gaurko edukia eguneratu da. Erronka berriro hasi behar da.','El contenido de hoy se ha actualizado. Hay que volver a empezar el reto.'));
        }
        let current=online?restore(next as VerifiedGame,previous):compatible?{...previous,reviewing:false}:
          {...newEguneroSession(date,next.id),startedAt:Date.now()};
        const position=readSave<DailyDraft>('daily');
        if(position?.id===next.id&&position.stage===current.scores.length){
          if(position.stage===1&&next.crossword.entries.some(e=>e.card.id===position.clueId))setClueId(position.clueId);
          if(position.stage===3&&next.pairs.images.some(c=>c.id===position.selectedImage))setSelectedImage(position.selectedImage!);
        }
        if(isFinished(current)&&!current.recap)current=withRecap(next,current);
        if(current.pauseMs){
          const index=current.scores.length-1;
          setOutcome({index,points:current.scores[index],skipped:!!current.skipped?.includes(index),
            solution:index===0?next.wordle.word:index===2?next.rebus.answer:undefined});
        }else setOutcome(undefined);
        setSession(current);
        if(current&&(!compatible||JSON.stringify(parseEguneroSession(current,date))!==JSON.stringify(previous)))setSaving(saveEguneroSession(current));
      }catch{
        if(!cancelled)setFailure(true);
      }
    };
    void prepare();
    return ()=>{cancelled=true;window.clearTimeout(timeout);controller.abort();};
  },[source, waiting, date, retry,reviewOpen]);

  useEffect(()=>{
    const sync=(event:StorageEvent)=>{
      if(event.key!==EGUNERO_KEY+date&&event.key!==null)return;
      if(online){setRetry(n=>n+1);return;}
      const other=loadEguneroSession(date);
      if(other&&(!challenge||other.challengeId===challenge.id||isFinished(other))){
        setSession(other);setSelectedImage(null);
      }
    };
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[date,challenge]);

  const commit=(next:EguneroSession,expected=session,graded=challenge)=>{
    if(madridDate()!==next.date){setDate(madridDate());return;}
    // Reconcile with the most recent saved draft before committing a change.
    // A stale tab must not reopen an already graded round or overwrite answers.
    setSkipRequested(false);
    const current=loadEguneroSession(next.date);
    if(current && (current.challengeId!==next.challengeId || (saving && expected && JSON.stringify(current)!==JSON.stringify(parseEguneroSession(expected,next.date))))){
      if(current.challengeId!==next.challengeId && !isFinished(current)){
        setChallenge(null); setRetry(n=>n+1); return;
      }
      setSession(current);return;
    }
    if(graded&&expected&&next.scores.length===expected.scores.length+1){
      const index=expected.scores.length;
      const solution=index===0?graded.wordle.word:index===2?graded.rebus.answer:undefined;
      setOutcome({index,points:next.scores[index],skipped:!!next.skipped?.includes(index),solution});
    }
    const finishing=challenge && next.scores.length===EGUNERO_ROUNDS && session?.scores.length===EGUNERO_ROUNDS-1;
    if(finishing && challenge){
      if(!online&&next.startedAt!==undefined){
        const elapsedSeconds=Math.max(0,Math.floor((Date.now()-next.startedAt)/1000));
        next={...next,startedAt:undefined,elapsedSeconds,finalScore:timedScore(next.scores,elapsedSeconds).total};
      }
      next=withRecap(challenge,next);
    }
    setSession(next);
    const saved=saveEguneroSession(next);
    setSaving(saved);
    if(saved && finishing && challenge){
      queueMissed(next.recap?.missed??[],next.date);
      onLearn?.(dailyEvidence(challenge,next));
    }
  };
  const active=outcome?.index??(session ? session.scores.length-(session.reviewing?1:0) : 0);
  const stagePictures=(stage:number):string[]=>{
    if(!challenge)return [];
    if(stage===1)return challenge.crossword.entries.map(e=>e.card.src);
    if(stage===2)return [challenge.rebus.image];
    if(stage===3)return challenge.pairs.images.map(c=>c.src);
    return [];
  };
  const pictures=usePictures(stagePictures(active));
  const preload=(challenge as VerifiedGame|null)?.preload;
  const upcoming=usePictures(outcome&&preload?.length?preload:stagePictures(active+1));
  const complete=Boolean(session&&session.date===date&&isFinished(session)&&(!session.reviewing||failure));
  const reviewing=Boolean(outcome||(session?.reviewing&&challenge));
  useEffect(()=>{
    setSkipRequested(false);
    if(outcome){
      const feedback=document.querySelector<HTMLElement>('[data-testid="daily-feedback"]');
      feedback?.focus({preventScroll:true});
      feedback?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    // Bring the new step into view after the previous step's action disappears.
    heading.current?.focus({preventScroll:true});
    if(heading.current)window.scrollTo({top:0,behavior:'instant'});
  },[active,complete,outcome]);
  const ready=Boolean(challenge&&session&&challenge.id===session.challengeId&&session.date===date);
  const verify=async(kind:'answer'|'hint'|'skip',data?:unknown)=>{
    if(!session||!challenge||pending.current||reviewing||!pictures.ready)return;
    pending.current=true;setChecking(true);setNotice('');
    try{
      const updated=await club<VerifiedGame>('move',{challenge:challenge.id,stage:active,
        revision:(challenge as VerifiedGame).revision,manual:true,kind,data});
      if(updated.date!==madridDate()){setDate(madridDate());return;}
      const next=restore(updated,session);
      setChallenge(updated);
      setSelectedImage(null);setClueId(undefined);
      commit(next,session,updated);
    }catch(error){
      const reason=error instanceof Error?error.message:'';
      if(reason==='stale'||reason==='expired'){
        setChallenge(null);setRetry(n=>n+1);
      }else setNotice(reason==='invalid'?'Egiaztatu erantzuna.':'Ezin izan da egiaztatu. Saiatu berriro.');
    }finally{pending.current=false;setChecking(false);}
  };
  const finish=(score:number,patch:Partial<EguneroSession>={})=>{
    if(!session||session.reviewing||session.scores.length>=EGUNERO_ROUNDS)return;

    if(online){
      const data=active===1?session.crossword:active===3?session.pairs:patch.soup??session.soup;
      void verify(patch.skipped?'skip':'answer',data);
      return;
    }
    commit({...session,...patch,pauseMs:active<4?Date.now():undefined,draft:undefined,scores:[...session.scores,score],reviewing:false});
    setNotice('');setSelectedImage(null);setClueId(undefined);
  };
  const submitGuess=(event:FormEvent)=>{
    event.preventDefault();
    if(!challenge||!session||reviewing)return;
    if(!isWordleGuessAllowed(challenge.wordle,guess)){setNotice(t('Hitz hori ez dago hiztegian. Ez duzu saiakerarik galdu.','Esa palabra no está en el diccionario. No pierdes un intento.'));return;}
    if(session.guesses.includes(guess)){setNotice(t('Hitz hori erabili duzu dagoeneko.','Ya has utilizado esa palabra.'));return;}
    if(online){void verify('answer',guess);return;}
    const guesses=[...session.guesses,guess];
    if(guess===challenge.wordle.word||guesses.length>=EGUNERO_ATTEMPTS){
      finish(scoreEguneroWordle(guesses,challenge.wordle.word,session.hint),{guesses});
    }else{commit({...session,guesses,draft:undefined});setNotice('');}
  };

  const continueDaily=async()=>{
    if(!session||!outcome||pending.current||!upcoming.ready)return;
    if(outcome.index===4){setOutcome(undefined);return;}
    if(!challenge)return;
    pending.current=true;setChecking(true);setNotice('');
    try{
      let next:EguneroSession;
      if(online){
        const fresh=await club<VerifiedGame>('daily',{version:2,advance:true,date,challenge:challenge.id,revision:(challenge as VerifiedGame).revision});
        next=restore(fresh,null);
        setChallenge(fresh);
      }else{
        const pause=Math.max(0,Date.now()-(session.pauseMs??Date.now()));
        next={...session,pauseMs:undefined,startedAt:session.startedAt?session.startedAt+pause:undefined};
      }
      retainPictures(upcoming.urls);
      setSaving(saveEguneroSession(next));setSession(next);setOutcome(undefined);
    }catch(error){
      if(error instanceof Error&&['stale','expired'].includes(error.message)){location.reload();return;}
      setNotice(t('Saiatu berriro.','Inténtalo de nuevo.'));
    }finally{pending.current=false;setChecking(false);}
  };
  const repeatTest=async()=>{
    if(!session||session.testRevision===undefined||pending.current)return;
    pending.current=true;setChecking(true);setNotice('');
    try{
      const fresh=await club<VerifiedGame>('replay',{date:session.date,challenge:session.challengeId,revision:session.testRevision});
      if(fresh.date!==madridDate()){setDate(madridDate());return;}
      if(fresh.progress.testRevision===undefined||fresh.progress.scores.length)throw Error('invalid');
      const next=restore(fresh,null);
      setSaving(saveEguneroSession(next));setSession(next);setChallenge(fresh);
      setReviewOpen(false);setManualShare('');setClueId(undefined);setSelectedImage(null);
    }catch(error){
      if(error instanceof Error&&['stale','expired'].includes(error.message)){location.reload();return;}
      setNotice(t('Ezin izan da berriro hasi. Saiatu berriro.','No se pudo reiniciar. Inténtalo de nuevo.'));
    }finally{pending.current=false;setChecking(false);}
  };
  const practiceLabel=session?.testRevision!==undefined&&<p className="text-sm font-bold text-center" data-testid="practice-only">
    {t('Proba','Prueba')}<span>{t(' modua · Ez du ligan puntuatzen',' · No puntúa en la liga')}</span>
  </p>;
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

  let feedback=null;
  if(outcome){
    const {index,points,skipped,solution}=outcome;
    const mistakes=challenge&&session?corrections(challenge,session).filter(c=>c.round===index):[];
    const partial=points>0&&points<20&&index!==0&&index!==2;
    const kind=skipped?'skip':!points?'miss':partial?'partial':'hit';
    const label=skipped?t('Proba saltatuta','Prueba omitida'):!points?t('Ez da zuzena','Respuesta incorrecta'):
      partial?t('Zati bat zuzen','Acierto parcial'):t('Asmatu duzu!','¡Has acertado!');
    const showMistake=index===0||index===2;
    const Symbol=skipped?ArrowRight:!points?X:partial?Puzzle:Check;
    feedback=<div className="daily-inline" tabIndex={-1} data-testid="daily-feedback" data-kind={kind}>
      <div role="status" aria-atomic="true">
        <div className="daily-verdict"><Symbol aria-hidden="true" size={19}/><b>{label}</b>
          <span>{points} / 20 {t('puntu','puntos')}</span></div>
        {index===0&&solution&&!mistakes.length&&<strong lang="eu">{solution}</strong>}
        {showMistake&&mistakes.length>0&&<ul className="daily-errors">{mistakes.map((item,i)=><li key={i}>
          {index===0&&item.clue&&<p>{item.clue}</p>}
          <span>{t('Zure erantzuna','Tu respuesta')} · {item.attempt}</span>
          {index===0&&<b>{t('Erantzun zuzena','Respuesta correcta')} · {item.answer}</b>}
        </li>)}</ul>}
      </div>
        <PictureStatus pictures={upcoming} eu={eu}/>
        <button type="button" className="daily-continue" data-testid="daily-continue" disabled={checking||!upcoming.ready} onClick={continueDaily}>
          {checking?'…':index===4?t('Sailkapena ikusi','Ver clasificación'):t('Hurrengoa','Siguiente')+' · '+(eu?rounds[index+1].eu:rounds[index+1].es)}
          <ArrowRight size={18}/>
        </button>
        {notice&&<p role="alert">{notice}</p>}
    </div>;
  }
  if(!outcome&&complete&&session){
    const score=totalEguneroScore(session),stats=getEguneroStats(date);
    const names=roundLabels(session),max=roundLimit(session);
    const {accuracy,speed}=timedScore(session.scores,session.elapsedSeconds);
    const elapsed=session.elapsedSeconds===undefined?'':timeLabel(session.elapsedSeconds);
    const share=async()=>{
      const content='OSAHITZ Egunero · '+date+'\n'+score+'/100'+(elapsed?' · '+elapsed:'')+'\n'+session.scores.map(s=>s===max?'🟩':s>0?'🟨':'⬜').join('')+'\n'+location.origin+'/?section=daily';
      setNotice('');setManualShare('');
      if(navigator.share){
        try{await navigator.share({title:'Osahitz · Egunero',text:content});return;}
        catch(error){if((error as Error)?.name==='AbortError')return;}
      }
      try{await navigator.clipboard.writeText(content);setNotice(t('Kopiatuta!','¡Resultado copiado!'));}catch{setManualShare(content);setNotice(t('Kopiatu testua eskuz.','Copia el texto manualmente.'));}
    };
    return <div data-testid="egunero-result"  className="max-w-xl mx-auto space-y-4 pb-8">{title}<section className={panel+' text-center'}>
      <header className="daily-final">
        <h1 ref={heading} tabIndex={-1} className="font-display"><Trophy size={20}/>{t('Gaurko sailkapena','Clasificación de hoy')}</h1>
        <div>
          <span><strong data-testid="egunero-total">{score}</strong> / 100</span>
          {elapsed&&<time data-testid="egunero-time" dateTime={'PT'+session.elapsedSeconds+'S'}><Clock3 size={17}/>{elapsed}</time>}
        </div>
        {elapsed&&<p data-testid="egunero-weights">{t('Erantzunak','Respuestas')} {accuracy}/90　+　{t('Denbora','Tiempo')} {speed}/10</p>}
      </header>
      {practiceLabel}
      {session.testRevision!==undefined&&<button type="button" className={primary+' w-full inline-flex items-center justify-center gap-2'} disabled={checking} data-testid="replay-test" onClick={repeatTest}>
        <RotateCw size={17}/>{checking?'…':t('Jokatu berriro','Volver a jugar')}
      </button>}
      {onLeague&&<DailyStandings eu={eu} open={onLeague}/>}
      <button type="button" className={primary+' w-full'} data-testid="egunero-review" aria-expanded={reviewOpen}
        aria-controls="daily-review" onClick={()=>setReviewOpen(v=>!v)}>
        {reviewOpen?t('Itxi errepasoa','Cerrar repaso'):t('Berrikusi erantzunak eta akatsak','Repasar respuestas y errores')}
      </button>
      <div id="daily-review" hidden={!reviewOpen}>{reviewOpen&&<div className="daily-review">
      {elapsed&&<p className="text-sm">{t('Probetako puntuek 90 puntu balio dute gehienez. Lortutako puntuen arabera, beste 10 puntu lor ditzakezu azkartasunagatik. Lehen bi minutuetan sari osoa lortuko duzu. Hortik aurrera, gutxituz joango da 10. minutura arte.',
        'Las pruebas valen hasta 90 puntos. La rapidez suma hasta 10 más en proporción a los aciertos. El bonus se mantiene los dos primeros minutos y baja hasta cero a los diez minutos.')}</p>}
      {online&&session.version===2&&!session.recap?.corrections&&
        (failure?<button className={secondary} type="button" onClick={()=>setRetry(n=>n+1)}>{t('Kargatu erantzunak berriro','Volver a cargar respuestas')}</button>:
          <p role="status">{t('Erantzunak kargatzen…','Cargando respuestas…')}</p>)}
      {session.recap?.corrections&&<section>
        <h2 className="font-bold">{session.recap.corrections.length?t('Akatsak, pistak eta saiakerak','Errores, pistas e intentos'):t('Dena zuzen!','¡Todo correcto!')}</h2>
        <ul>{session.recap.corrections.map((item,i)=><li data-answer key={i}>
          <b>{names[item.round]}</b> · {item.clue}
          <p>{t('Zure erantzuna','Tu respuesta')} · {item.attempt}</p>
          <strong>{t('Erantzun zuzena','Respuesta correcta')} · {item.answer}</strong>
        </li>)}</ul>
      </section>}
      {elapsed&&<h3 className="font-bold">{t('Probetako puntuak denbora kontuan hartu aurretik','Puntos por prueba antes de aplicar el tiempo')} · {session.scores.reduce((a,b)=>a+b,0)}/100</h3>}
      <ol className="eg-breakdown" aria-label={t('Probetako puntuak','Puntos por prueba')}>
        {names.map((name,i)=><li key={name}>
          <span>{name}</span>
          <strong>{session.scores[i]}<small>/{max}</small></strong>
          <div aria-hidden="true"><div style={{width:session.scores[i]*100/max+'%'}}/></div>
          {session.skipped?.includes(i)&&<small>{t('Saltatuta','Omitida')}</small>}
        </li>)}
      </ol>
      <Training onPracticeResult={onPracticeResult} key={date} daily lang={lang} corpus={corpus} session={session} excluded={excluded}/>
      {session.recap&&<details className="eg-takeaway">
        <summary>{session.version===1?'Gaurko esaldia':'Gaurko hieroglifoa'}</summary>
        <p>{session.recap.prompt}</p>
        <strong>{session.recap.answer}</strong>
      </details>}
      {session.recap&&<VocabularyReview daily lang={lang} onDictionary={onDictionary}
        terms={session.recap.terms.map(({code,eu:term,es})=>{
          const entry=corpus.entries.find(e=>e.code===code&&e.lemma_eu===term&&e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state));
          return {code,eu:term,es:entry?.meaning_es||es,definition:entry?.definition_eu,
            inDictionary:!!entry,priority:session.recap?.missed?.includes(code)};
        })}/>}
      {onSoup&&<button type="button" className={secondary} onClick={onSoup}>{t('Letra-zopa','Sopa de letras')} →</button>}
      <p className="text-sm text-[var(--text-secondary)]">{t('Bihar, beste bost proba.','Mañana, cinco pruebas nuevas.')}</p>
      <Collection lang={lang} stats={stats} compact/>

      </div>}</div>
      <div className="flex items-center justify-center flex-wrap gap-3 text-sm">
        <span className="flex items-center gap-1"><Flame size={16}/>{stats.streak} {t('eguneko bolada',stats.streak===1?'día de racha':'días de racha')}</span>
        <span>{t('Marka','Récord')} · {Math.max(score,stats.best)}</span>
      </div>
      <div className="eg-share-row">
        <button type="button" onClick={share}><Share2 size={17}/>{t('Partekatu','Compartir')}</button>
        <ResultImage session={session} streak={stats.streak} lang={lang}/>
      </div>
      {notice&&<p role="status" className="text-sm">{notice}</p>}{saveIssue}
      {manualShare&&<textarea readOnly aria-label={t('Emaitza','Resultado')} className="w-full text-sm p-2" rows={4} value={manualShare} onFocus={e=>e.target.select()}/>}
      <button type="button" onClick={onBack} className={secondary+' w-full'}>{t('Hasierara itzuli','Volver al inicio')}</button>
    </section></div>;
  }
  if(!ready||!challenge||!session){
    return <div className="max-w-xl mx-auto space-y-4 pb-8">{title}<section className={panel}>
      <h1 className="font-display text-3xl font-extrabold">{t('Eguneko erronka','Reto diario')}</h1>
      {failure?<><p role="alert">{t('Gaurko erronka prestatzeko argitaratutako edukia falta da edo ezin izan da kargatu.','Falta contenido publicado para el reto de hoy o no se ha podido cargar.')}</p><button type="button" onClick={()=>setRetry(n=>n+1)} className={primary+' flex items-center gap-2'}><RotateCw size={18}/>{t('Saiatu berriro','Reintentar')}</button></>:<p role="status" className="flex items-center gap-2 text-sm text-[var(--text-secondary)]"><Clock3 size={18}/>{t('Gaurko erronka prestatzen…','Preparando el reto de hoy…')}</p>}
    </section></div>;
  }

  if(!pictures.ready&&!reviewing)return <div className="max-w-xl mx-auto space-y-4 pb-8">{title}
    <PictureStatus pictures={pictures} eu={eu}/>
  </div>;
  const puzzleSession=outcome?{...session,reviewing:true}:session;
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
    <div className="eg-mast">{practiceLabel}<p className="font-display font-extrabold">{eu?rounds[active].eu:rounds[active].es}</p>
      <div className="eg-points" role="status">{active+1} / 5</div>
    </div>
    <ol className="round-path" aria-label={t('Erronkaren aurrerapena','Progreso del reto')}>
      {rounds.map((round,i)=>{
        const Step=i<active?(session.scores[i]===0?X:session.scores[i]===20||i===0||i===2?Check:Puzzle):round.icon;
        return <li key={round.eu} aria-current={i===active?'step':undefined} data-done={i<active}>
          <Step size={18}/><span>{roundLabels()[i]}</span>
          {i<active&&<small>{session.scores[i]}/20</small>}
        </li>;
      })}
    </ol>
    {checking&&!outcome&&<p role="status" className="text-sm text-center">Egiaztatzen…</p>}
    <section key={active} aria-busy={checking} inert={checking&&!outcome} className={panel} data-testid={'egunero-round-'+active}>
      <header className="flex items-center gap-3"><div className="game-mark" data-skill={['recall','recall','recall','recognition','recognition'][active]}><Icon size={23}/></div><div className="min-w-0"><p className="text-xs font-bold text-[var(--text-secondary)]">{t('Proba','Prueba')} {active+1}/5 · 20 {t('puntu','puntos')}</p><h1 ref={heading} tabIndex={-1} className="font-display text-xl sm:text-2xl font-extrabold">{eu?rounds[active].eu:rounds[active].es}</h1></div></header>

      {active===0&&<>
        <form onSubmit={submitGuess} className="eg-word">
          <div className="eg-word-tools">
            <span>{t('5 letra','5 letras')} · {session.guesses.length}/{EGUNERO_ATTEMPTS} {t('saiakera','intentos')}</span>
            {!reviewing&&!session.hint&&<button type="button" onClick={()=>online?void verify('hint'):commit({...session,hint:true})}>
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
          {!outcome&&notice&&<p role="status" className="eg-word-notice">{notice}</p>}
          {!reviewing&&<details className="wordle-help text-xs">
            <summary>{t('Nola jokatu eta teklatua','Cómo jugar y teclado')}</summary>
            <p>{t('Asmatu bost letrako osasun-hitza bost saiakeratan.','Adivina el término sanitario de cinco letras en cinco intentos.')}</p>
            <p>✓ {t('Leku zuzena','Posición correcta')} · ↔ {t('Beste leku batean','Otra posición')} · × {t('Ez dago','No está')}</p>
            <label className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={nativeKeyboard} onChange={e=>setNativeKeyboard(e.target.checked)}/>{t('Gailuaren teklatua erabili','Usar el teclado del dispositivo')}</label>
          </details>}
        </form>
        {reviewing&&!outcome&&<div className="rounded-xl bg-[var(--surface-accent-soft)] p-3"><p className="font-bold text-lg" lang="eu">{challenge.wordle.clue.original} · <span lang="es" className="font-normal text-sm">{challenge.wordle.clue.translation_es}</span></p><p lang="eu" className="text-sm mt-1">{challenge.wordle.clue.definition_eu}</p></div>}
      </>}

      {active===1&&<>
        <p className="text-sm">{t('Idatzi hiztegiko forma. Ukitu irudia handitzeko.','Escribe las palabras como aparecen en el diccionario.')}</p>
        <div className="daily-cross-grid grid justify-center mx-auto gap-0.5" style={{'--daily-rows':cross.rows,gridTemplateColumns:'repeat('+cross.cols+', minmax(0,var(--daily-cell,clamp(20px,3dvh,28px))))'} as React.CSSProperties} aria-label={t('Gurutzegrama','Crucigrama')}>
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
            <PuzzlePicture compact eu={eu} resolved={pictures.urls.get(e.card.src)} src={e.card.src} alt={e.card.es}/>
            <label className="block text-xs font-semibold text-center" htmlFor={reviewing?undefined:'cross-'+e.number+'-'+e.dir}>
              {e.number} {e.dir==='H'?'→':'↓'} · {e.word.length} {t('letra','letras')}</label>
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
        <p className="text-[10px] text-[var(--text-secondary)]">
          {challenge.crossword.entries.some(e=>e.card.src.startsWith('/iruditegia/healthicons/'))&&<><a className="underline" href="https://healthicons.org/" target="_blank" rel="noreferrer">Health Icons · CC0</a> </>}
          {challenge.crossword.entries.some(e=>!e.card.src.startsWith('/iruditegia/healthicons/'))&&<><a className="underline" href="https://smart.servier.com/"  target="_blank" rel="noreferrer">Servier Medical Art</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · Osahitzek egokitutako irudiak</>}</p>
      </>}

      {active===2&&<DailyRebus resolved={pictures.urls.get(challenge.rebus.image)} verify={online?verify:undefined} {...{challenge,session:puzzleSession,commit,finish}}/>}
      {active===4&&<DailySoup {...{eu,challenge,session:puzzleSession,commit,finish}}/>}

      {active===3&&<>
        {reviewing&&<PictureStatus pictures={pictures} eu={eu}/>}
        <p className="text-sm">{reviewing?t('Berrikusi hitzak eta haien esanahia.','Comprueba cada palabra y su significado.'):t('Aukeratu irudi bat eta dagokion hitza.','Selecciona una imagen y su palabra correspondiente.')}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">{challenge.pairs.images.map((c,i)=>{
            const assigned=challenge.pairs.words.find(w=>w.id===session.pairs[c.id]);
            return <button type="button" key={c.id} data-testid="egunero-pair-image" aria-pressed={activeImage===c.id} disabled={reviewing} onClick={()=>setSelectedImage(c.id)} className={'w-full rounded-xl border-2 p-2 text-center space-y-1 '+(activeImage===c.id?'border-[#0D7A82] bg-[var(--surface-accent-soft)]':'border-[var(--border-subtle)]')}>
              {pictures.urls.has(c.src)?<img src={pictures.urls.get(c.src)} alt={reviewing?c.eu:"Irudia "+(i+1)} lang="eu" className="block w-full h-14 sm:h-16 object-contain rounded-lg bg-[var(--illustration-stage)]" width={80} height={80}/>:null}
              <span className="block break-words text-xs font-bold">{i+1}. {reviewing?c.eu:assigned?.eu||t('Aukeratu','Seleccionar')}</span>
              {reviewing&&<span lang="es" className="block text-sm">{c.es}</span>}
              {reviewing&&<span className="block text-xs text-[var(--text-secondary)]">{assigned?.id===c.id?'✓':('× '+t('Zurea: ','Tu respuesta: ')+(assigned?.eu||'—'))}</span>}
            </button>;
          })}</div>
          {reviewing?<div className="space-y-3 self-center">
            <strong>{correctPairs}/3 {t('zuzen','correctas')}</strong>
            <p className="text-sm">{t('Berrikusi irudi bakoitzari dagokion hitza.','Repasa la palabra que corresponde a cada imagen.')}</p>
          </div>:<div className="space-y-2 flex flex-col justify-center">{challenge.pairs.words.map(w=>{
            const assignedIndex=challenge.pairs.images.findIndex(c=>session.pairs[c.id]===w.id);
            return <button type="button" key={w.id} data-testid="egunero-pair-word" disabled={reviewing||!activeImage} onClick={()=>choosePair(w.id)} className={secondary+' w-full break-words text-left '+(assignedIndex>=0?'!border-[#0D7A82]':'')}>
              <span lang="eu" className="min-w-0 break-words">{w.eu}</span>{assignedIndex>=0&&<span className="ml-1 text-xs text-[var(--text-accent)]">· {assignedIndex+1}</span>}
            </button>;
          })}</div>}
        </div>
        {!reviewing&&<button type="button" className={primary+' w-full'} disabled={pairCount!==3} onClick={()=>finish(scoreEguneroPartial(correctPairs,3))}>{t('Egiaztatu','Comprobar')} · {pairCount}/3</button>}
        <p className="text-[10px] text-[var(--text-secondary)]">Health Icons · CC0 1.0</p>
      </>}

      {feedback??(skipRequested?<div className="flex items-center justify-between gap-2 flex-wrap">
        <button type="button" className={secondary} onClick={()=>setSkipRequested(false)}>{t('Jokatzen jarraitu','Seguir jugando')}</button>
        <button type="button" className={primary} onClick={()=>finish(0,{skipped:[...(session.skipped||[]),active]})}>{t('Bai, saltatu (0 puntu)','Sí, omitir (0 puntos)')}</button>
      </div>:<button type="button" data-testid="egunero-skip" className="flex items-center justify-center gap-1.5 w-full min-h-11 text-xs font-bold text-[var(--text-secondary)] hover:underline" onClick={()=>setSkipRequested(true)}><X size={14}/>{t('Proba saltatu (0 puntu)','Omitir prueba (0 puntos)')}</button>)}
      {!outcome&&active!==0&&notice&&<p role="status" className="text-sm">{notice}</p>}{saveIssue}
    </section>
  </div>;
}
