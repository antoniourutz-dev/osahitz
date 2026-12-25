import {readSave,savePoint} from '../storage/resume';
import {demo} from '../data/clubApi';
import {PhotoSigns} from './PhotoSigns';
import {useState,useEffect} from 'react';
import {ArrowLeft,Check,DoorOpen,Hand,CalendarDays,Armchair,PhoneOff,FileText,Clock,ArrowRight,X,Hospital,Smartphone,CreditCard,Trash2,Footprints} from 'lucide-react';
import {shuffleDeterministic,createSeededRng} from '../engines/prng';

export const signs=[
  [Hand,'Higienea','Garbitu itzazu eskuak urarekin eta xaboiarekin.','Garbitu ezazu eskuak urarekin eta xaboiarekin.','«Eskuak» pluralean dago. Horregatik, «itzazu» dagokio.'],
  [Armchair,'Itxarongela','Medikuak deituko dizu zure txanda iristen denean.','Medikua deituko dizu zure txanda iristen denean.','Nork deituko dizu? Medikuak. Ekintza egiten duenak -k darama hemen.'],
  [DoorOpen,'4. kontsulta','Mesedez, itxaron hemen sartu baino lehen.','Mesedez, itxaron hemen sartu baño lehen.','Euskara batuan «baino» idazten da.'],
  [CalendarDays,'Hitzorduak','Hitzordua aldatu nahi baduzu, deitu hona.','Hitzordua aldatu nahi ba duzu, deitu hona.','Baldintzazko ba- aditzari lotuta idazten da.'],
  [PhoneOff,'Isilik, mesedez','Itzali telefonoa, mesedez.','Itzali telefonoa, mese dez.','«Mesedez» hitz bakarra da.'],
  [FileText,'Txostenak','Ekarri bi txostenak kontsultara.','Ekarri bi txostenak kontsulta ra.','Norabidea adierazten duen -ra hitzari lotzen zaio.'],
  [Clock,'Ordutegia','Astelehenetik ostiralera','Astelehenetik ostiralean','Tartearen hasiera eta amaiera adierazteko, -tik eta -ra erabiltzen ditugu.'],
  [Hospital,'Harrera','Zertan lagun diezazuket?','Zertan lagun diezazuket','Galdera zuzenaren amaieran galdera-marka jarri behar da.'],
  [Smartphone,'Telefono bidezko arreta','Erizainak bihar deituko dizu.','Erizainak biar deituko dizu.','«Bihar» h-rekin idazten da.'],
  [CreditCard,'Osasun txartela','Erakutsi zure txartela harreran.','Erakutsi zure txartela hareran.','«Harrera» bi r-rekin idazten da. Tokia adierazteko, «harreran».'],
  [Trash2,'Hondakinak','Ez bota paperik lurrera.','Ezbota paperik lurrera.','«Ez» eta «bota» bereiz idazten dira.'],
  [Footprints,'Irteera','Eskerrik asko etortzeagatik.','Eskerrikasko etortzeagatik.','«Eskerrik asko» bi hitzetan idazten da.']
] as const;
export function signRound(seed:string){
  const rng=createSeededRng(seed);
  const variants=shuffleDeterministic([true,false,true,false,rng()<.5],rng);
  return shuffleDeterministic([...signs],rng).slice(0,5).map((item,i)=>({item,valid:variants[i],style:Math.floor(rng()*3)}));
}
const fresh=()=>String(Math.random());
export function SignGame({back}:{back:()=>void}){
  return demo?<DemoSigns back={back}/>:<PhotoSigns back={back}/>;
}
function DemoSigns({back}:{back:()=>void}){
  const [saved]=useState(()=>readSave<{seed:string;index:number;answers:boolean[]}>('signs'));
  const [seed,setRound]=useState(saved?.seed??fresh);
  const round=signRound(seed);
  const [index,move]=useState(saved?.index??0),[answers,save]=useState<boolean[]>(saved?.answers??[]);
  useEffect(()=>savePoint('signs',index<round.length?{seed,index,answers}:null),[index,answers,seed,round.length]);
  const score=answers.filter(Boolean).length;
  const entry=round[index],answered=answers.length>index;
  function reset(){setRound(fresh());move(0);save([]);}
  const Icon=entry?.item[0];
  return <section className="sign-game" data-testid="sign-game">
    <header><button type="button" onClick={back}><ArrowLeft size={18}/> Jokoak</button><b>Ondo idatzita?</b><span>{Math.min(index+1,round.length)} / {round.length}</span></header>
    <progress max={round.length} value={answers.length} aria-label="Aurrerapena"/>
    {!entry?<div className="q-panel space-y-4">
      <h2 className="text-xl font-bold">{score} / {round.length} · {score===round.length?'Bikain!':'Txanda amaituta'}</h2>
      {round.map(({item},i)=><div key={i}><b>{answers[i]?'✓':'↻'} {item[1]}</b><p>{item[2]}</p>{!answers[i]&&<small>{item[4]}</small>}</div>)}
      <button className="q-primary" onClick={reset}>Berriro jokatu</button>
    </div>:<>
      <div className={'sign-wall sign-'+entry.style}>
        <article className="sign-sheet">
          <div className="sign-brand"><span>✚</span> OSASUN ZENTROA</div>
          <Icon aria-hidden="true" size={54} strokeWidth={1.6}/>
          <h2>{entry.item[1]}</h2><p>{entry.item[entry.valid?2:3]}</p>
        </article>
      </div>
      {!answered?<><h1>Ondo idatzita dago kartela?</h1>
        <div className="sign-choices">{[true,false].map(v=><button type="button" key={String(v)} onClick={()=>save([...answers,v===entry.valid])}>
          {v?<Check/>:<X/>}{v?'Bai, ondo dago':'Ez, akatsa du'}</button>)}</div></>:
        <div role="status" className="sign-answer">
          <b>{answers[index]?'Asmatu duzu!':'Oraingoan ez.'} {entry.valid?'Ondo idatzita dago.':'Akatsa dago.'}</b>
          {!entry.valid&&<p><strong>Zuzen</strong> · {entry.item[2]}</p>}
          <p>{entry.item[4]}</p>
          <button type="button" className="q-primary" onClick={()=>{move(index+1);window.scrollTo(0,0);}}>{index===round.length-1?'Emaitzak':'Hurrengoa'} <ArrowRight size={17}/></button>
        </div>}
    </>}
  </section>;
}
