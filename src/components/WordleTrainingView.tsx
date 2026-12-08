import { useEffect, useState } from 'react';
import type { CorpusSnapshot, HitzEzkutuaBoard, UILang } from '../types/osasun';
import { loadDailyWordle } from '../data/oposikAdapter';
import { PRACTICE_ACTIVE_KEY, PRACTICE_SESSION_PREFIX, practiceBoard, readPracticeIdentity, selectPractice, type PracticeIdentity } from '../data/wordleTraining';
import { DailyWordleBoard, restoreWordleSession } from './DailyWordleBoard';
import { madridDate } from '../data/activityRecords';

export function WordleTrainingView({corpus,lang,onBack,onDaily}:{corpus:CorpusSnapshot;lang:UILang;onBack:()=>void;onDaily:()=>void}){
 const eu=lang==='eu';
 const [round,setRound]=useState<{identity:PracticeIdentity;board:HitzEzkutuaBoard}|null>(null);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [warning,setWarning]=useState('');
 useEffect(()=>{
  let cancelled=false;
  async function restore(){
   setLoading(true);setError('');
   try{
    const today=corpus.sourceMode==='oposik'?await loadDailyWordle():corpus.dailyWordle;
    if(cancelled)return;
    const excluded=today?.play_date===madridDate()?today.word_eu:'';
    let old:PracticeIdentity|null=null;
    try{old=readPracticeIdentity(localStorage);}catch{setWarning('storage');}
    const identity=old&&practiceBoard(corpus,old,excluded)?old:selectPractice(corpus,'TRAIN-'+crypto.randomUUID(),excluded,old?.entryCode);
    const board=identity&&practiceBoard(corpus,identity,excluded);
    if(!identity||!board){setRound(null);setError('empty');return;}
    try{localStorage.setItem(PRACTICE_ACTIVE_KEY,JSON.stringify(identity));}catch{setWarning('storage');}
    setRound({identity,board});
   }catch{if(!cancelled)setError('load');}
   finally{if(!cancelled)setLoading(false);}
  }
  void restore();return()=>{cancelled=true;};
 },[corpus,retry]);
 async function next(){
  if(loading)return;
  if(round){
   let raw:unknown=null;try{raw=JSON.parse(localStorage.getItem(PRACTICE_SESSION_PREFIX+round.identity.id)||'null');}catch{}
   if(restoreWordleSession(raw,round.board).result==='playing'&&!window.confirm(eu?'Entrenamendu berria hasi?':'¿Empezar un nuevo entrenamiento?'))return;
  }
  setLoading(true);setError('');
  try{
   const today=corpus.sourceMode==='oposik'?await loadDailyWordle():corpus.dailyWordle;
   const excluded=today?.play_date===madridDate()?today.word_eu:'';
   const identity=selectPractice(corpus,'TRAIN-'+crypto.randomUUID(),excluded,round?.identity.entryCode);
   const board=identity&&practiceBoard(corpus,identity,excluded);
   if(!identity||!board){setError('empty');return;}
   try{localStorage.setItem(PRACTICE_ACTIVE_KEY,JSON.stringify(identity));}catch{setWarning('storage');}
   setRound({identity,board});
  }catch{setError('load');}
  finally{setLoading(false);}
 }
 return <div data-testid="wordle-training-view" className="max-w-3xl mx-auto pb-10 space-y-4">
  <div className="flex flex-wrap gap-3 justify-between"><button type="button" className="min-h-11 font-bold text-[#0D7A82]" onClick={onBack}>{eu?'Hasiera':'Inicio'}</button><button type="button" className="min-h-11 font-bold text-[#0D7A82]" onClick={onDaily}>{eu?'Gaurko hitza':'Palabra del día'}</button></div>
  <h1 className="font-display text-2xl font-extrabold">Hitz Ezkutua · {eu?'Entrenamendua':'Entrenamiento'}</h1>
  <p className="text-sm text-[#51646F]">{eu?'Bost letra, sei saiakera. Partida eta estatistika bereiziak.':'Cinco letras, seis intentos. Partidas y estadísticas independientes.'}</p>
  {loading&&<p role="status">{eu?'Kargatzen…':'Cargando…'}</p>}
  {error&&<div role="alert" className="rounded-xl bg-[#FEF3C7] p-3 text-sm">{error==='empty'?(eu?'Ez dago hautagai sanitario egokirik.':'No hay candidatos sanitarios aptos.'):(eu?'Ezin izan da entrenamendua prestatu.':'No se pudo preparar el entrenamiento.')} <button type="button" className="underline font-bold" disabled={loading} onClick={()=>setRetry(n=>n+1)}>{eu?'Saiatu berriro':'Reintentar'}</button></div>}
  {warning&&<p role="alert" className="text-sm">{eu?'Ezin izan da partida gorde.':'No se ha podido guardar la partida.'}</p>}
  {!loading&&round&&<div className="tile-card p-3 sm:p-5 space-y-3"><DailyWordleBoard key={round.identity.id} board={round.board} lang={lang} practiceId={round.identity.id} onRefresh={next}/><button type="button" data-testid="wordle-training-new" className="min-h-11 text-sm font-bold text-[#0D7A82] underline" onClick={next}>{eu?'Entrenamendu berria':'Nuevo entrenamiento'}</button></div>}
 </div>;
}
