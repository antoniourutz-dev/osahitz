import { ArrowRight, Check, Clock3, Puzzle, Search, Play, Grid3X3, Images, SpellCheck } from 'lucide-react';
import type { UILang } from '../types/osasun';
import { isFinished, roundLabels, roundLimit, totalEguneroScore } from '../storage/egunero';
import type { useEguneroHistory } from './useEguneroHistory';

export function EguneroHomeCard({lang,onStart,snapshot}:{lang:UILang;onStart:()=>void;snapshot:ReturnType<typeof useEguneroHistory>}) {
  const eu=lang==='eu';
  const {date,current,streak}=snapshot;
  const score=current ? totalEguneroScore(current) : 0;
  const count=current?.scores.length ?? 0;
  const done=isFinished(current) && !current?.reviewing;
  const started=Boolean(current?.startedAt || count || current?.draft || current?.hint || current?.guesses.length);
  const rounds=roundLabels(current);
  const day = new Date(date+'T12:00:00Z');
  const months = ['urtarrilak','otsailak','martxoak','apirilak','maiatzak','ekainak','uztailak','abuztuak','irailak','urriak','azaroak','abenduak'];
  const weekdays=['Igandea','Astelehena','Asteartea','Asteazkena','Osteguna','Ostirala','Larunbata'];
  const dateLabel = eu ? weekdays[day.getUTCDay()]+', '+months[day.getUTCMonth()]+' '+day.getUTCDate()
    : new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Madrid'}).format(day);
  return <section className="eg-cover" data-testid="egunero-home" aria-labelledby="eg-name">
    <div className="eg-copy">
      <time dateTime={date}>{dateLabel}</time>
      <h2 id="eg-name" className="font-display">{eu?'Eguneko erronka':'Reto diario'} <span>Egunero</span></h2>
        <p>{done?(eu?'Eginda! Berrikusi gaur ikasitakoa.':'¡Lo has conseguido! Repasa lo aprendido.')
          :started?(eu?'Jarraitu utzitako lekutik. Denbora aurrera doa.':'Continúa donde lo dejaste. El tiempo sigue contando.')
          :(eu?'Bost proba. Denborak ere balio du, gehienez 10 puntu.':'Cinco pruebas. El tiempo cuenta hasta 10 puntos.')}</p>
        <div className="eg-cta">
          <button data-testid="egunero-start" onClick={onStart} type="button">
            {done?<Check size={18}/>:<Play fill="currentColor" size={15}/>}
            {done?(eu?'Emaitza ikusi':'Ver resultado'):started?(eu?'Jarraitu':'Continuar'):(eu?'Hasi erronka':'Jugar el reto')}
          </button>
          <span>{done?<strong>{score}/100</strong>:started?<strong>{count}/5</strong>:<><Clock3 size={15}/>3–5 min</>}
            {streak>0&&<> · {streak} {eu?'egun':streak===1?'día':'días'}</>}
          </span>
        </div>
    </div>
    <div className="eg-art" aria-hidden="true">
      <div className="eg-tiles">
        <b className="font-display">A</b>
        <b><svg viewBox="0 0 64 64" fill="currentColor">{[0,1,2,3,4,7,10,11,12,13,14,17,22].map(i=><rect key={i} x={2+(i%5)*12} y={2+Math.floor(i/5)*12} width="10" height="10" rx="2"/>)}</svg></b>
        <b><Puzzle strokeWidth={1.8}/></b>
        <b><img src="/iruditegia/healthicons/outline/body/heart-organ.svg" width="72" height="72" alt="" /></b>
      </div>
    </div>
    <ol className="eg-road" aria-label={eu?'Gaurko probak':'Pruebas de hoy'}>
      {rounds.map((name,i)=>{
        const Icon=i<count?Check:[SpellCheck,Grid3X3,Puzzle,Images,Search][i];
        return <li key={name} data-finished={i<count} aria-current={i===count?'step':undefined}>
          <span><Icon size={17}/></span>{name}{i<count&&<small>{current?.scores[i]}/{roundLimit(current)}</small>}
        </li>;
      })}
    </ol>
  </section>;
}

export function EguneroHistory({lang,onStart,snapshot}:{lang:UILang;onStart:()=>void;snapshot:ReturnType<typeof useEguneroHistory>}) {
  const eu=lang==='eu';
  const {current,history,streak,best}=snapshot;
  return <section className="eg-history">
    <button className="flex items-center justify-between w-full font-bold min-h-11" type="button" onClick={onStart}>
      {eu?'Eguneko erronka':'Reto diario'} <span className="inline-flex items-center gap-2 text-sm">{isFinished(current)?(eu?'Emaitza ikusi':'Ver resultado'):(eu?'Jokatu':'Jugar')} <ArrowRight size={17}/></span>
    </button>
    <p>{eu?'Azken zazpi egunak':'Últimos siete días'} · {eu?'Bolada':'Racha'} {streak} · {eu?'Marka':'Récord'} {best}/100</p>
    <ol className="eg-week">{history.map(({day,score})=><li key={day} data-complete={score!==null}>
      <time dateTime={day}>{day.slice(8)}/{day.slice(5,7)}</time><strong>{score??'–'}</strong>
    </li>)}</ol>
    <p>{eu?'Nabigatzaile honetan gordeta. Egun bakoitza behin bakarrik zenbatzen da asteko helburuan.':'Guardado en este navegador. Cada día de práctica cuenta una sola vez para la meta semanal.'}</p>
  </section>;
}
