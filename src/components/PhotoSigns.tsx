import {readSave,savePoint} from '../storage/resume';
import {pictureList,loadPicture} from '../data/pictures';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,X} from 'lucide-react';
import {PuzzlePicture} from './PuzzlePicture';

type Card={id:string;question:string;notice?:{heading:string;text:string}};
type Result={ok:boolean;valid:boolean;correct:string;why:string};
export function PhotoSigns({back}:{back:()=>void}){
  const [saved]=useState(()=>readSave<{round:Card[];index:number;answers:Result[]}>('signs'));
  const [round,setRound]=useState<Card[]>(saved?.round??[]);
  const [turn,restart]=useState(0),[index,move]=useState(saved?.index??0);
  const [answers,save]=useState<Result[]>(saved?.answers??[]);
  const [failed,fail]=useState(false),[busy,wait]=useState(false);
  const [loaded,ready]=useState(false);
  const card=round[index],result=answers[index],score=answers.filter(a=>a.ok).length;
  useEffect(()=>{
    if(round.length)savePoint('signs',card?{round,index,answers}:null);
  },[round,index,answers,card]);
  useEffect(()=>{
    if(turn===0&&saved?.round.length)return;
    const ctrl=new AbortController();
    pictureList(async signal=>{
      const res=await fetch('/api/akatsak?edition=2',{signal});
      if(!res.ok)throw Error();
      const list=await res.json();
      if(!Array.isArray(list)||!list.length)throw Error();
      return list;
    },ctrl.signal).then(list=>{
      if(!ctrl.signal.aborted)setRound(list);
    }).catch(()=>{if(!ctrl.signal.aborted)fail(true);});
    return ()=>ctrl.abort();
  },[turn]);
  useEffect(()=>{
    const next=round[index+1];
    if(next&&!next.notice)void loadPicture('/api/akatsak?image='+next.id).catch(()=>{});
  },[round,index]);
  function reset(repeat=false){
    savePoint('signs',null);
    setRound(repeat?round.filter((_,i)=>!answers[i].ok):[]);
    save([]);move(0);ready(false);fail(false);
    if(!repeat)restart(t=>t+1);
    window.scrollTo(0,0);
  }
  async function check(answer:boolean){
    if((!loaded&&!card.notice)||busy||result)return;
    wait(true);fail(false);
    try{
      const response=await fetch('/api/akatsak',{method:'POST',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body:JSON.stringify({id:card.id,answer})});
      if(!response.ok)throw Error();
      const value=await response.json();
      if(typeof value?.ok!=='boolean'||typeof value.valid!=='boolean')throw Error();
      save(old=>[...old,value]);
    }catch{fail(true);}finally{wait(false);}
  }
  return <section className="sign-game" data-testid="sign-game">
    <header><button type="button" onClick={back}><ArrowLeft size={18}/> Jokoak</button><b>Ondo idatzita?</b>
      <span>{round.length?Math.min(index+1,round.length)+' / '+round.length:'…'}</span></header>
    <progress max={round.length||1} value={answers.length} aria-label="Aurrerapena"/>
    {!round.length?failed?<div className="q-panel"><p role="alert">Ezin izan dira kartelak kargatu.</p><button className="q-link" onClick={()=>reset()}>Saiatu berriro</button></div>:<p role="status">Kartelak kargatzen…</p>:
    !card?<div className="q-panel space-y-4">
      <h2 className="text-xl font-bold">{score} / {round.length} · {score===round.length?'Bikain!':'Txanda amaituta'}</h2>
      {round.map(({question,id},i)=><div key={id}><b>{answers[i].ok?'✓':'↻'} {round[i].notice?.text||question}</b><p>{answers[i].correct}</p>{!answers[i].ok&&<small>{answers[i].why}</small>}</div>)}
      {score<round.length&&<button className="q-primary" onClick={()=>reset(true)}>Berrikusi hutsak</button>}
      <button className="q-link" onClick={()=>reset()}>Beste partida bat</button>
    </div>:<>
      {card.notice?<div lang="eu" className="my-4 overflow-hidden rounded-xl border-2 border-[#165376] bg-white text-left shadow-sm">
        <div className="bg-[#165376] px-5 py-3 text-white font-semibold">{card.notice.heading}</div>
        <p className="px-5 py-8 text-2xl font-bold text-[#14394B]">{card.notice.text}</p>
      </div>:<PuzzlePicture alternate={()=>{ready(false);setRound(list=>list.filter(c=>c.id!==card.id));if(round.length===1)reset();}} key={card.id} src={'/api/akatsak?image='+card.id} alt={'Osasun-zentroko kartela '+(index+1)} onReady={()=>ready(true)}/>}
      <h1>{card.question}</h1>
      {!result?<>{busy&&<p role="status">Egiaztatzen…</p>}{failed&&<p role="alert">Ezin izan da egiaztatu. Saiatu berriro.</p>}
        <div className="sign-choices" aria-busy={busy}>{[true,false].map(v=><button type="button" key={String(v)} disabled={(!loaded&&!card.notice)||busy} onClick={()=>check(v)}>
          {v?<Check/>:<X/>}{v?'Bai':'Ez'}</button>)}</div></>:
        <div role="status" className="sign-answer">
          <b>{result.ok?'Asmatu duzu!':'Oraingoan ez.'} {result.valid?'Bai.':'Ez.'}</b>
          {result.correct&&<p><strong>Zuzen</strong> · {result.correct}</p>}
          <p>{result.why}</p>
          <button type="button" className="q-primary" onClick={()=>{ready(false);move(index+1);window.scrollTo(0,0);}}>{index===round.length-1?'Emaitzak':'Hurrengoa'} <ArrowRight size={17}/></button>
        </div>}
    </>}
  </section>;
}
