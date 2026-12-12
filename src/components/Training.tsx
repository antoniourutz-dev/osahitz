import {useMemo,useState} from 'react';
import {ArrowRight,CheckCircle2} from 'lucide-react';
import type {CorpusSnapshot,UILang,OsasunEntry} from '../types/osasun';
import {buildPractice,loadTraining,saveTraining,reviewItem,sameTerm,paths,type Training as Plan} from '../data/training';
import {madridDate} from '../data/activityRecords';
import type {EguneroSession} from '../storage/egunero';
import {BasqueAudio} from './BasqueAudio';

const none:string[]=[];
export function Training({lang,corpus,session,excluded=none,selection,daily=false}:{daily?:boolean;selection?:OsasunEntry[];lang:UILang;corpus:CorpusSnapshot;session:EguneroSession|null;excluded?:string[]}){
  const t=(eu:string,es:string)=>lang==='eu'?eu:es;
  const [plan,setPlan]=useState(loadTraining);
  const [queue,setQueue]=useState<OsasunEntry[]>(selection??[]);
  const [input,setInput]=useState('');
  const [outcome,setOutcome]=useState<boolean|null>(null);
  const [unsaved,setUnsaved]=useState(false);
  const [corrected,setCorrected]=useState(false);
  const [done,setDone]=useState(false);
  const [retry,setRetry]=useState<string[]>([]);
  const today=madridDate();
  const misses=session?.recap?.missed;
  const practice=useMemo(()=>selection?{entries:selection,pending:0,todayErrors:[]}:buildPractice(corpus,plan,today,misses,excluded),[selection,corpus,plan,today,misses,excluded]);
  const write=(next:Plan)=>{setPlan(next);setUnsaved(!saveTraining(next));};
  const card=queue[0];
  const level=plan.items[card?.code]?.level??0;
  const check=(ok:boolean)=>{
    if(outcome!==null)return;
    write(reviewItem(plan,card.code,ok,today));
    setOutcome(ok);
  };
  const start=(entries:OsasunEntry[])=>{
    setQueue(entries);setRetry([]);setDone(false);setCorrected(false);
  };
  const next=()=>{
    const rest=queue.slice(1);
    if(outcome===false&&!retry.includes(card.code)){
      setCorrected(true);rest.push(card);setRetry([...retry,card.code]);
    }
    setQueue(rest);setDone(!rest.length);setInput('');setOutcome(null);
  };
  if(daily&&!card){
    const focus=practice.todayErrors.length>0;
    const entries=focus?practice.todayErrors:practice.entries;
    if(!entries.length&&!done)return null;
    return <section className="eg-followup">
      {done?<p role="status">{corrected?t('Bihar berrikusiko dituzu zalantzak.','Mañana volverán los términos que te costaron.'):t('Praktika amaituta.','Práctica completada.')}</p>:<>
        <button type="button" className="eg-main" onClick={()=>start(entries)}>
          {focus?t('Berrikusi zalantzak','Repasar dudas de hoy'):t('Praktikatu','Practicar')} · {entries.length} <ArrowRight size={17}/>
        </button>
        <p>{focus?t('Akatsak, pistak eta saltatutako hitzak.','Errores, palabras con pista y omisiones.'):t('Zure ibilbideko hitzak.','Términos de tu itinerario.')} {t('Puntuazioa ez da aldatuko.','Tu puntuación se mantiene.')}</p>
      </>}
      {unsaved&&<p role="alert">{t('Ezin izan da gorde.','No se pudo guardar en este dispositivo.')}</p>}
    </section>;
  }
  return <section className="eg-training">
    <h3>{selection?t('Hiztegiko praktika','Práctica del diccionario'):t('Nire ibilbidea','Mi itinerario')}</h3>
    {selection&&done?<p role="status">{t('Saioa amaituta. Errepasoak zure ibilbidean aurkituko dituzu.','Sesión terminada. Los repasos estarán en Mi itinerario.')}</p>:
    !card?<><label>{t('Lan-eremua','Área de trabajo')}
      <select value={plan.path} onChange={e=>{write({...plan,path:e.target.value});setDone(false);}}>
        {paths.map(p=><option value={p.id} key={p.id}>{lang==='eu'?p.eu:p.es}</option>)}
      </select>
    </label>
    {done&&<p role="status">{t('Saioa amaituta. Bihar berrikusiko dituzu zalantzak.','Sesión terminada. Mañana volverán los términos que te costaron.')}</p>}
    <p>{practice.pending?t('Lehenik, aurreko zalantzak eta errepasoak.','Primero, errores y repasos pendientes.')+' '+practice.pending:t('Hitz berriak zure arlokoak dira.','Los términos nuevos pertenecen al área elegida.')}</p>
    {session?.scores[2]===0&&session.recap&&<details><summary>{t('Berrikusi elkarrizketa','Repasar la conversación')}</summary>
      <p lang="eu">{session.recap.prompt}</p>
      <details><summary>{t('Nola erantzungo zenuke?','¿Cómo responderías?')}</summary><p lang="eu">{session.recap.answer}</p>
        <BasqueAudio lang={lang} lines={[session.recap.prompt,session.recap.answer]}/></details></details>}
    {practice.entries.length?<button className="eg-main" type="button" onClick={()=>start(practice.entries)}>
      {t('Praktikatu','Practicar')} · {practice.entries.length} <ArrowRight size={16}/></button>:<p>{t('Ez dago hitz gehiagorik. Aukeratu beste arlo bat.','No quedan términos disponibles. Prueba otra área.')}</p>}</>:<>
    <div className="eg-label">{t('Falta diren hitzak','Términos pendientes')} · {queue.length}</div>
    <p lang="eu">{card.definition_eu}</p>
    {outcome===null?<form onSubmit={e=>{e.preventDefault();check(sameTerm(input,card.lemma_eu));}}>
      {level===0&&<p lang="es">{card.meaning_es}</p>}
      <label>{t('Idatzi euskaraz','Escribe en euskera')}{level<2?' · '+card.lemma_eu[0]+'…':''}
        <input value={input} onChange={e=>setInput(e.target.value)} autoComplete="off" spellCheck={false} maxLength={150}/>
      </label>
      <button className="eg-main" disabled={!input.trim()}>{t('Egiaztatu','Comprobar')}</button>
      <button type="button" onClick={()=>check(false)}>{t('Ez dakit','No lo sé')}</button>
    </form>:<div role="status">
      <strong>{outcome?<><CheckCircle2 size={16}/> {t('Zuzena','Correcto')}</>:t('Hiztegiko forma','Forma del diccionario')}</strong>
      <p lang="eu">{card.lemma_eu} · <span lang="es">{card.meaning_es}</span></p>
      <button type="button" onClick={next} className="eg-main">{t('Jarraitu','Continuar')} <ArrowRight size={16}/></button>
    </div>}</>}
    {unsaved&&<p role="alert">{t('Ezin izan da gorde.','No se pudo guardar en este dispositivo.')}</p>}
  </section>;
}
