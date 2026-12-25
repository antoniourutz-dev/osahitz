import {readSave,savePoint} from '../storage/resume';
import {PictureStatus,usePictures} from './Pictures';
import {pictureList} from '../data/pictures';
import {useEffect,useState} from 'react';

type Round={images:string[];words:string[]};
export function MusaiPairs(){
  const [saved]=useState(()=>readSave<{round:Round;selected:string;matched:Record<string,string>;errors:number;status:string}>('pairs'));
  const [round,setRound]=useState<Round|undefined>(saved?.round);
  const [turn,again]=useState(0);
  const [selected,select]=useState(saved?.selected??'');
  const [matched,setMatched]=useState<Record<string,string>>(saved?.matched??{});
  const [busy,wait]=useState(false),[error,fail]=useState(false);
  const [status,tell]=useState(saved?.status??''),[errors,setErrors]=useState(saved?.errors??0);
  useEffect(()=>{
    if(turn===0&&saved?.round)return;
    const controller=new AbortController();
    pictureList(async signal=>{
      const r=await fetch('/api/musai?mode=pairs',{signal});
      if(!r.ok)throw Error();
      const data=await r.json();
      if(!Array.isArray(data?.images)||!data.images.length||!Array.isArray(data.words)||
        data.words.length!==data.images.length||new Set(data.words).size!==data.words.length||
        new Set(data.images).size!==data.images.length)throw Error();
      return data;
    },controller.signal).then(data=>{
      if(!controller.signal.aborted)setRound(data);
    }).catch(()=>{if(!controller.signal.aborted)fail(true);});
    return ()=>controller.abort();
  },[turn]);
  function next(){
    savePoint('pairs',null);
    window.scrollTo(0,0);
    select('');setMatched({});setRound(undefined);tell('');fail(false);setErrors(0);again(n=>n+1);
  }
  async function check(word:string){
    if(!selected||busy)return;
    wait(true);
    try{
      const res=await fetch('/api/musai',{method:'POST',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:selected.split('image=')[1],word})});
      if(!res.ok)throw Error();
      const result=await res.json();
      if(typeof result?.ok!=='boolean')throw Error();
      if(result.ok){
        setMatched(m=>({...m,[selected]:word}));select('');tell('Ongi! '+word);
      }else{tell('Saiatu beste hitz batekin.');setErrors(n=>n+1);}
    }catch{tell('Ezin izan da egiaztatu. Saiatu berriro.');}finally{wait(false);}
  }
  const pictures=usePictures(round?.images??[]);
  const done=round&&Object.keys(matched).length===round.images.length;
  useEffect(()=>{
    if(round)savePoint('pairs',done?null:{round,selected,matched,status,errors});
  },[round,selected,matched,status,errors,done]);
  return <section className="q-panel space-y-3" data-testid="visual-pairs">
    <h2 className="font-bold text-lg">Irudi-bikoteak · Musai</h2>
    {error?<><p role="alert">Ezin izan dira irudiak kargatu.</p><button className="q-link" onClick={next}>Saiatu berriro</button></>:!round?<p role="status">Irudiak kargatzen…</p>:!pictures.ready?<PictureStatus pictures={pictures} alternate={next}/>:<>
      <p>{done?'Bikote guztiak osatu dituzu!':'Aukeratu irudia eta ondoren dagokion hitza.'} · {Object.keys(matched).length}/{round.images.length}</p>
      <div className="grid grid-cols-3 gap-2 max-w-xl mx-auto">
        {round.images.map((src,i)=><button type="button" key={src} data-testid="visual-pair-image" aria-pressed={selected===src}
          disabled={busy||!!matched[src]} onClick={()=>{select(src);tell('');}}
          className={'rounded-xl overflow-hidden min-w-0 border-2 cursor-pointer '+(selected===src?'border-teal-700 ring-2 ring-teal-400':matched[src]?'border-green-600':'border-slate-200')}>
          <img alt={'Irudia '+(i+1)} src={pictures.urls.get(src)} className="w-full aspect-square object-contain bg-white"/>
          <span className="block text-xs font-bold break-words py-1">{matched[src]||i+1}</span>
        </button>)}
      </div>
      <p role="status" className="text-center font-bold">{busy?'Egiaztatzen…':done?'Hutsak · '+errors:status||(selected?'Zein hitz da?':'Hautatu irudi bat.')}</p>
      {done?<button className="q-primary" onClick={next}>Beste partida bat</button>:<div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-xl mx-auto">
        {round.words.map(w=><button type="button" data-testid="visual-pair-word" key={w} disabled={!selected||busy||Object.values(matched).includes(w)}
          className={'min-h-12 cursor-pointer border rounded-xl font-bold text-sm break-words p-2 '+(Object.values(matched).includes(w)?'line-through opacity-50':'')} onClick={()=>check(w)}>{w}</button>)}
      </div>}
    </>}
  </section>;
}
