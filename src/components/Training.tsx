import {normalizeAnswer} from '../engines/prng';
import {variants} from '../data/lexicon/answers';
import {readSave,savePoint} from '../storage/resume';
import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,CheckCircle2} from 'lucide-react';
import type {CorpusSnapshot,UILang,OsasunEntry} from '../types/osasun';
import {dailyReviewTerms,type PracticeTerm,buildPractice,loadTraining,saveTraining,reviewItem,sameTerm,paths,type Training as Plan} from '../data/training';
import {madridDate} from '../data/activityRecords';
import type {EguneroSession} from '../storage/egunero';

const none:string[]=[];
type TrainingState={firstCard?:boolean;queue:PracticeTerm[];selection?:string[];date:string;input:string;outcome:boolean|null;corrected:boolean;retry:string[];recovered:string[];hint:boolean};
export type PracticeResult=(code:string,correct:boolean,guided?:boolean)=>void;
interface Props {
  lang:UILang;
  corpus:CorpusSnapshot;
  session:EguneroSession|null;
  excluded?:string[];
  selection?:OsasunEntry[];
  daily?:boolean;
  onReview?:PracticeResult;
  onPracticeResult?:PracticeResult;
}
export function Training({lang,corpus,session,excluded=none,selection,daily=false,onReview,onPracticeResult}:Props){
  const t=(eu:string,es:string)=>lang==='eu'?eu:es;
  const [plan,setPlan]=useState(loadTraining);
  // The itinerary remains mounted behind the review dialog in Progress.
  useEffect(()=>{
    if(selection||daily)return;
    const sync=()=>setPlan(loadTraining());
    window.addEventListener('osahitz:practice',sync);
    return ()=>window.removeEventListener('osahitz:practice',sync);
  },[daily,selection]);
  const today=madridDate();
  const slot=onReview?'review':selection?'lexical':daily?'recap':'training';
  const [last]=useState(()=>{
    const saved=readSave<TrainingState>(slot);
    if(!saved?.queue?.length||daily&&saved.date!==today)return;
    if(selection&&JSON.stringify(saved.selection)!==JSON.stringify(selection.map(e=>e.code)))return;
    return saved;
  });
  const [firstCard,setFirstCard]=useState(!last);
  const [queue,setQueue]=useState<PracticeTerm[]>(last?.queue??selection??[]);
  const [input,setInput]=useState(last?.input??'');
  const [outcome,setOutcome]=useState<boolean|null>(last?.outcome??null);
  const [unsaved,setUnsaved]=useState(false);
  const [corrected,setCorrected]=useState(last?.corrected??false);
  const [done,setDone]=useState(false);
  const [retry,setRetry]=useState<string[]>(last?.retry??[]);
  const [recovered,setRecovered]=useState<string[]>(last?.recovered??[]);
  const [hint,setHint]=useState(last?.hint??false);
  useEffect(()=>{
    if(!done&&!queue.length)return;
    savePoint(slot,done?null:{firstCard,queue:queue.map(({code,lemma_eu,meaning_es,definition_eu})=>({code,lemma_eu,meaning_es,definition_eu})),
      selection:selection?.map(e=>e.code),date:today,input,outcome,corrected,retry,recovered,hint} satisfies TrainingState);
  },[slot,done,firstCard,queue,selection,today,input,outcome,corrected,retry,recovered,hint]);
  const misses=session?.recap?.missed;
  const practice=useMemo(()=>selection?{entries:selection,pending:0,todayErrors:[]}:buildPractice(corpus,plan,today,misses,excluded),[selection,corpus,plan,today,misses,excluded]);
  const write=(next:Plan)=>{setPlan(next);setUnsaved(!saveTraining(next));};
  const card=queue[0];
  const expression=card?.code.startsWith('OH26-')&&!card.code.startsWith('OH26-N');
  const level=onReview?3:plan.items[card?.code]?.level??0;
  const firstTry=Boolean(card&&!retry.includes(card.code));
  const needsRetry=(outcome===false||hint)&&firstTry;
  const check=(ok:boolean)=>{
    if(outcome!==null)return;
    if(onReview){
      // A retry can restore confidence, but only unaided recall advances spacing.
      if(firstTry){
        const independent=ok&&!hint;
        onReview(card.code,independent);
        if(plan.items[card.code]){
          const next=reviewItem(plan,card.code,independent,today);
          setPlan(next);
          if(saveTraining(next))window.dispatchEvent(new Event('osahitz:practice'));
          else setUnsaved(true);
        }
      }else if(ok&&!hint)setRecovered([...recovered,card.code]);
    }else if(firstTry){
      write(reviewItem(plan,card.code,ok,today));
      // The itinerary and the dictionary can show the first letter.
      onPracticeResult?.(card.code,ok,level<2);
    }
    setFirstCard(false);setOutcome(ok);
  };
  const start=(entries:PracticeTerm[])=>{
    setFirstCard(true);setQueue(entries);setRetry([]);setRecovered([]);setHint(false);setDone(false);setCorrected(false);
  };
  const next=()=>{
    const rest=queue.slice(1);
    if(needsRetry){
      setCorrected(true);rest.push(card);setRetry([...retry,card.code]);
    }
    setQueue(rest);setHint(false);setDone(!rest.length);setInput('');setOutcome(null);
  };
  if(daily&&!card){
    const errors=dailyReviewTerms(corpus,session?.recap,plan,today,excluded,practice.todayErrors);
    const focus=errors.length>0;
    const entries=focus?errors:practice.entries;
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
    <h3>{onReview?t('Gaurko errepasoa','Repaso de hoy'):selection?t('Hiztegiko praktika','Práctica del diccionario'):t('Nire ibilbidea','Mi itinerario')}</h3>
    {onReview&&done&&selection?<div role="status" className="recall-summary">
      <strong><CheckCircle2 size={20}/>{t('Errepasoa amaituta.','Repaso completado.')}</strong>
      <p>{t('Lehen saiakeran, laguntzarik gabe','A la primera y sin ayuda')} · {selection.length-retry.length}/{selection.length}</p>
      {recovered.length>0&&<p>{t('Bigarren saiakeran','En el segundo intento')} · {recovered.length}</p>}
      {retry.length>0&&<ul>{selection.filter(item=>retry.includes(item.code)).map(item=>
        <li key={item.code}>
          <div><b lang="eu">{item.lemma_eu}</b> · <span lang="es">{item.meaning_es}</span></div>
          <small>{recovered.includes(item.code)?t('Lortu duzu!','¡Ya te sale!'):t('Berrikusteko','Para repasar')}</small>
        </li>)}</ul>}
    </div>:
    selection&&done?<p role="status">{t('Saioa amaituta. Errepasoak zure ibilbidean aurkituko dituzu.','Sesión terminada. Los repasos estarán en Mi itinerario.')}</p>:
    !card?<><label>{t('Lan-eremua','Área de trabajo')}
      <select value={plan.path} onChange={e=>{write({...plan,path:e.target.value});setDone(false);}}>
        {paths.map(p=><option value={p.id} key={p.id}>{lang==='eu'?p.eu:p.es}</option>)}
      </select>
    </label>
    {done&&<p role="status">{corrected?t('Saioa amaituta. Bihar berrikusiko dituzu zalantzak.','Sesión terminada. Mañana volverán los términos que te costaron.'):t('Saioa amaituta.','Sesión terminada.')}</p>}
    <p>{practice.pending?t('Zailenak izan diren hitzekin hasiko zara.','Empezarás por las palabras que más te han costado.'):t('Hitz berriak zure arlokoak dira.','Los términos nuevos pertenecen al área elegida.')}</p>
    {session?.scores[2]===0&&session.recap&&<details><summary>{t('Berrikusi elkarrizketa','Repasar la conversación')}</summary>
      <p lang="eu">{session.recap.prompt}</p>
      <details><summary>{t('Nola erantzungo zenuke?','¿Cómo responderías?')}</summary><p lang="eu">{session.recap.answer}</p>
        </details></details>}
    {practice.entries.length?<button className="eg-main" type="button" onClick={()=>start(practice.entries)}>
      {t('Praktikatu','Practicar')} · {practice.entries.length} <ArrowRight size={16}/></button>:<p>{t('Ez dago hitz gehiagorik. Aukeratu beste arlo bat.','No quedan términos disponibles. Prueba otra área.')}</p>}</>:<>
    {onReview&&selection?<div className="recall-steps">
      <span className="eg-label">{firstTry?t('Lehen saiakera','Primer intento'):t('Saiatu berriro','Vuelve a intentarlo')}</span>
      <span className="eg-label">{t('Falta diren hitzak','Pendientes')} · {queue.length}</span>
      <div aria-hidden="true">{selection.map(item=><i key={item.code} data-state={
        item.code===card.code?'current':recovered.includes(item.code)?'known':retry.includes(item.code)?'retry':
        queue.some(c=>c.code===item.code)?'next':'known'
      }/>)}</div>
    </div>:<div className="eg-label">{t('Falta diren hitzak','Términos pendientes')} · {queue.length}</div>}
    {expression?<><p className="eg-label">{t('Itzuli esamolde osoa euskarara','Traduce la expresión completa al euskera')}</p>
      <p lang="es">{card.meaning_es}</p>{hint&&<p lang="eu">{card.definition_eu}</p>}</>:card.definition_eu?<p lang="eu">{card.definition_eu}</p>:<p lang="es">{card.meaning_es}</p>}
    {outcome===null?<form onSubmit={e=>{e.preventDefault();check([card.lemma_eu,...variants(card)].some(form=>sameTerm(input,form)));}}>
      {!expression&&card.definition_eu&&(level===0||hint)&&!normalizeAnswer(card.meaning_es).includes(normalizeAnswer(card.lemma_eu))&&<p lang="es">{card.meaning_es}</p>}
      <label>{t('Idatzi euskaraz','Escribe en euskera')}{level<2||hint?' · '+card.lemma_eu[0]+'…':''}
        <input value={input} onChange={e=>setInput(e.target.value)} autoComplete="off" spellCheck={false} maxLength={150}/>
      </label>
      <button className="eg-main" disabled={!input.trim()}>{t('Egiaztatu','Comprobar')}</button>
      {onReview&&!hint&&<button type="button" className="recall-hint" onClick={()=>setHint(true)}>{t('Pista','Pista')}</button>}
      <button type="button" onClick={()=>check(false)}>{t('Ez dakit','No lo sé')}</button>
    </form>:<div role="status">
      <strong>{outcome?<><CheckCircle2 size={16}/> {t('Zuzena','Correcto')}</>:t('Hiztegiko forma','Forma del diccionario')}</strong>
      <p lang="eu">{card.lemma_eu} · <span lang="es">{card.meaning_es}</span></p>
      {!outcome&&input.trim()&&<p>{t('Zure erantzuna','Tu respuesta')} · <span lang="eu">{input}</span></p>}
      {needsRetry&&<p className="text-sm">{t('Berriro saiatuko zara saioaren amaieran.','Volverás a intentarlo al final del repaso.')}</p>}
      <button type="button" onClick={next} className="eg-main">{queue.length===1&&!needsRetry?t('Amaitu','Terminar'):t('Jarraitu','Continuar')} <ArrowRight size={16}/></button>
    </div>}</>}
    {unsaved&&<p role="alert">{t('Ezin izan da gorde.','No se pudo guardar en este dispositivo.')}</p>}
  </section>;
}
