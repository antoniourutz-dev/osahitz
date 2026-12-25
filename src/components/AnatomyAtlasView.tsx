import {readSave,savePoint} from '../storage/resume';
import {PictureStatus,usePictures} from './Pictures';
import {Thumbnail} from './Pictures';
import {lazy} from 'react';
const AtlasPaper=lazy(()=>import('./VisualPaper').then(m=>({default:m.AtlasPaper})));
import {useStudio} from './StudioAccess';
import {storageAtlas} from '../data/storageAtlas';
import {getStoredOposikConfig} from '../data/oposikAdapter';
import {visualNormalize} from '../data/visualLexicon';
import {useRef,useEffect,useMemo,useState,type CSSProperties,type FormEvent} from 'react';
import {ChevronLeft,ChevronRight,LayoutGrid,BookOpen,MapPin,Tags,Printer,RotateCcw,ArrowRight,CheckCircle2,Search,ZoomIn,X} from 'lucide-react';
import type {CorpusSnapshot,UILang} from '../types/osasun';
import {atlasPlates,acceptsAtlasAnswer,atlasLabelScore,ATLAS_CREDIT,type AtlasPlate,type AtlasPoint} from '../data/anatomyAtlas';
import {shuffleDeterministic,createSeededRng} from '../engines/prng';
import {newVisualSeed} from '../data/visualLexicon';
type Mode='study'|'locate'|'identify'|'labels'|'sheet';
const MODES=[{id:'study',eu:'Ikasi',es:'Explorar',icon:BookOpen},{id:'locate',eu:'Non dago?',es:'Localizar',icon:MapPin},{id:'identify',eu:'Zer da?',es:'Identificar',icon:Search},{id:'labels',eu:'Etiketak',es:'Etiquetas',icon:Tags},{id:'sheet',eu:'Fitxak',es:'Imprimir',icon:Printer}] as const;
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#C7D9DC] px-3 py-2 text-sm font-bold text-[#174F56] bg-white hover:bg-[#E6F5F6] disabled:opacity-50 cursor-pointer';
const primary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0D7A82] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 cursor-pointer';
function useStorageAtlas(corpus:CorpusSnapshot){
 const [urls,setUrls]=useState<Record<string,string>>({});
 const [error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const config=getStoredOposikConfig();
  if(!config)return;
  let live=true;
  async function load(){
   if(!config)return;
   const {createClient}=await import('@supabase/supabase-js');
   const db=createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   const {data,error}=await db.storage.from('osahitz-iruditegia').createSignedUrls(storageAtlas.map(a=>a.path),7200);
   if(!live)return;
   if(error||!data)throw Error();
   const links:Record<string,string>={};
   for(const row of data)if(row.path&&row.signedUrl)links[row.path]=row.signedUrl;
   setUrls(links);setError(Object.keys(links).length!==storageAtlas.length);
  }
  const refresh=()=>load().catch(()=>{if(live)setError(true)});
  refresh();
  const timer=setInterval(refresh,6000000);
  return ()=>{live=false;clearInterval(timer)};
 },[retry,corpus.sourceMode]);
 const extras=useMemo(()=>{
  const entries=new Map(corpus.entries.filter(e=>e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state)).map(e=>[e.code,e]));
  const valid=(t:{code:string;eu:string;es:string})=>{
   const e=entries.get(t.code);
   return !!e&&visualNormalize(e.lemma_eu)===visualNormalize(t.eu)&&visualNormalize(e.meaning_es)===visualNormalize(t.es);
  };
  return storageAtlas.flatMap<AtlasPlate>(a=>{
   if(!urls[a.path]||!a.points.every(valid))return [];
   const points=a.points.map(p=>{
    const alternatives=p.alternatives.filter(valid);
    return {...p,alternatives,accepted:[...new Set([p.eu,...p.forms,...alternatives.flatMap(t=>[t.eu,...t.forms])])]};
   });
   const page='https://smart.servier.com/image-kits-by-category/';
   return [{...a,points,page,url:page,src:urls[a.path],author:'Servier Medical Art',license:'CC BY 4.0',sha:'',aspect:a.width/a.height}];
  });
 },[corpus,urls]);
 return {extras,error,retry:()=>setRetry(n=>n+1)};
}
export function Diagram({plate,eu,active,correct,wrong,onPick,paper=false,enlarged=false}:{plate:AtlasPlate;eu:boolean;active?:string;correct?:string;wrong?:string;onPick?:(p:AtlasPoint)=>void;paper?:boolean;enlarged?:boolean}){
 const [failed,setFailed]=useState(false),[ready,setReady]=useState(false);
 const ratio=plate.width/plate.height;
 const style={width:'min(100%, '+Math.round(ratio*(enlarged?980:580))+'px)', '--atlas-paper-width':Math.min(105,175*ratio).toFixed(2)+'mm'} as CSSProperties;
 return <div className={'atlas-diagram '+(paper?'atlas-diagram-paper':'')} style={style} data-testid={enlarged?'atlas-diagram-zoomed':'atlas-diagram'}>
  {failed?<p role="alert" className="text-sm">{eu?'Irudia ezin da kargatu.':'No se puede cargar la ilustración.'}</p>:<><img src={plate.src} width={plate.width} height={plate.height} alt={eu?plate.eu:plate.es} onLoad={()=>setReady(true)} onError={()=>setFailed(true)} className="atlas-art" draggable={false}/>{ready&&plate.points.map(p=>{
   const style={left:p.x+'%',top:p.y+'%'},state=p.id===correct?' atlas-correct':p.id===wrong?' atlas-wrong':p.id===active?' atlas-active':'',label=(eu?'Puntua ':'Punto ')+p.number;
   return onPick&&!paper?<button type="button" className={'atlas-marker atlas-marker-button'+state} style={style} key={p.id} aria-label={label} aria-pressed={p.id===active} data-testid={(enlarged?'atlas-zoom-point-':'atlas-point-')+p.id} onClick={()=>onPick(p)}><span>{p.number}</span></button>:<span key={p.id} className={'atlas-marker'+state} style={style} data-testid={(enlarged?'atlas-zoom-point-':'atlas-point-')+p.id} aria-label={label}><span>{p.number}</span></span>;
  })}</>}
 </div>;
}
export function AnatomyAtlasView({lang,corpus}:{lang:UILang;corpus:CorpusSnapshot}){
 const canEdit=useStudio();
 const storage=useStorageAtlas(corpus);
 const [last]=useState(()=>readSave<AtlasState>('atlas'));
 const eu=lang==='eu',plates=useMemo(()=>[...atlasPlates(corpus),...storage.extras],[corpus,storage.extras]),[selected,setSelected]=useState(last?.id??'digestive'),[selectedMode,setMode]=useState<Mode>(last?.mode??'study'),[seed,setSeed]=useState(()=>last?.seed??newVisualSeed());
 const mode=selectedMode==='sheet'&&!canEdit?'study':selectedMode;
 const plate=plates.find(p=>p.id===selected)||plates[0];
 const [gallery,setGallery]=useState(false);
 const picker=useRef<HTMLSelectElement>(null);
 function pick(id:string){
  setGallery(false);
  if(id!==plate?.id){setSelected(id);setSeed(newVisualSeed());}
 }
 function move(delta:number){
  if(plate) pick(plates[(plates.indexOf(plate)+delta+plates.length)%plates.length].id);
 }
 return <section data-testid="anatomy-atlas" className="space-y-3 min-w-0">
 <div className="no-print space-y-2.5">
  <header className="rounded-2xl bg-white border border-[#C7D9DC] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg sm:text-xl font-extrabold font-display text-[#1B2A32]">{eu?'Aukeratu lamina':'Elige una lámina'}</h2>
        <span className="rounded-full bg-[#E6F5F6] border border-[#BCDDE0] px-2.5 py-0.5 text-[11px] font-bold text-[#095C63] tabular-nums">{plates.length} {eu?'lamina · ':'láminas · '}{plates.reduce((n,p)=>n+p.points.length,0)} {eu?'egitura':'estructuras'}</span>
      </div>
    </div>
  </header>
  {storage.error&&<button type="button" className={button} onClick={storage.retry}>{eu?'Kargatu berriro laminak':'Reintentar carga de láminas'}</button>}
  {!plate?<p role="status" className="rounded-2xl border p-4 bg-white">{eu?'Ez dago lamina erabilgarririk.':'No hay láminas disponibles.'}</p>:<>
  <div className="flex items-center gap-1.5 min-w-0">
   <button type="button" className={button+' shrink-0'} data-testid="atlas-prev" aria-label={eu?'Aurreko lamina':'Lámina anterior'} onClick={()=>move(-1)}><ChevronLeft size={18}/></button>
   <select ref={picker} aria-label={eu?'Aukeratu lamina':'Elegir lámina'} data-testid="atlas-picker" value={plate.id} onChange={e=>pick(e.target.value)} className="flex-1 w-0 min-w-0 min-h-11 rounded-xl border border-[#93BCC0] bg-white px-2 text-sm sm:text-base font-bold text-[#174F56] cursor-pointer">
    {plates.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {eu?p.eu:p.es}</option>)}
   </select>
   <span className="hidden sm:inline px-2 text-xs font-bold tabular-nums text-[#51646F]">{plates.indexOf(plate)+1} / {plates.length}</span>
   <button type="button" data-testid="atlas-next" aria-label={eu?'Hurrengo lamina':'Lámina siguiente'} className={button+' shrink-0'} onClick={()=>move(1)}><ChevronRight size={18}/></button>
   <button type="button" aria-expanded={gallery} data-testid="atlas-gallery" aria-label={eu?'Lamina guztiak':'Todas las láminas'} className={(gallery?primary:button)+' shrink-0'} onClick={()=>setGallery(!gallery)}><LayoutGrid size={18}/><span className="hidden sm:inline">{eu?'Lamina guztiak':'Todas las láminas'}</span></button>
  </div>
  {gallery&&(<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[42dvh] overflow-y-auto overscroll-contain p-1">{plates.map(p=><button type="button" data-testid={'atlas-plate-'+p.id} key={p.id} aria-pressed={p.id===plate.id} onClick={()=>{pick(p.id);picker.current?.focus({preventScroll:true});}} className={'osahitz-game-card rounded-xl border p-2 min-w-0 text-left flex flex-col gap-1 items-center text-center cursor-pointer '+(p.id===plate.id?'border-[#0D7A82] bg-[#E6F5F6] ring-1 ring-[#0D7A82]':'border-[#D6DDE0] bg-white')}><Thumbnail src={p.src} alt="" width={120} height={80} className="w-full h-16 sm:h-20 object-contain visual-illustration-stage rounded-lg p-1" loading="lazy"/><strong className="text-xs break-words max-w-full">{eu?p.eu:p.es}</strong><span className="text-[11px] text-[#51646F]">{p.points.length} {eu?'egitura':'estructuras'}</span></button>)}</div>)}
  <nav className="flex flex-wrap gap-1.5" aria-label={eu?'Atlasaren jarduerak':'Actividades del atlas'}>{MODES.filter(m=>canEdit||m.id!=='sheet').map(m=><button type="button" key={m.id} data-testid={'atlas-mode-'+m.id} aria-pressed={mode===m.id} onClick={()=>{setMode(m.id);setSeed(newVisualSeed());}} className={mode===m.id?primary:button}><m.icon className="w-4 h-4 shrink-0" aria-hidden="true"/>{eu?m.eu:m.es}</button>)}</nav></>}
 </div>
 {plate&&<AtlasActivity current={plate.id===selected} key={plate.id+':'+mode+':'+seed+':'+plate.points.map(p=>p.code).join('|')} plate={plate} eu={eu} mode={mode} seed={seed} restart={()=>setSeed(newVisualSeed())}/>}
 </section>;
}
type AtlasState={seed:string;id:string;mode:Mode;active:string;step:number;attempts:number;score:number;correct:boolean;wrong?:string;answer:string;revealed:boolean;labels:Record<string,string>;checked:boolean};
function AtlasActivity({current,plate,eu,mode,seed,restart}:{current:boolean;plate:AtlasPlate;eu:boolean;mode:Mode;seed:string;restart:()=>void}){
 const id=plate.id;
 const [last]=useState(()=>{
   const value=readSave<AtlasState>('atlas');
   if(value?.id===id&&value.seed===seed&&value.mode===mode)return value;
 });
 const [active,setActive]=useState(last?.active??plate.points[0].id),[step,setStep]=useState(last?.step??0);
 const [attempts,setAttempts]=useState(last?.attempts??0),[score,setScore]=useState(last?.score??0);
 const [correct,setCorrect]=useState(last?.correct??false),[wrong,setWrong]=useState<string|undefined>(last?.wrong);
 const [answer,setAnswer]=useState(last?.answer??''),[revealed,setRevealed]=useState(last?.revealed??false);
 const [labels,setLabels]=useState<Record<string,string>>(last?.labels??{}),[checked,setChecked]=useState(last?.checked??false),[zoomOpen,setZoomOpen]=useState(false);
 useEffect(()=>{if(!zoomOpen)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setZoomOpen(false);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[zoomOpen]);
 const round=useMemo(()=>shuffleDeterministic(plate.points,createSeededRng(seed)),[plate,seed]),wordOptions=useMemo(()=>shuffleDeterministic(plate.points,createSeededRng(seed+':labels')),[plate,seed]),point=round[step],detail=plate.points.find(p=>p.id===active)||plate.points[0];
 const quiz=mode==='locate'||mode==='identify';
 useEffect(()=>{
   if(!current||mode==='sheet')return;
   savePoint('atlas',quiz&&!point?null:{id,mode,seed,active,step,attempts,score,correct,wrong,answer,revealed,labels,checked});
 },[current,quiz,point,id,mode,seed,active,step,attempts,score,correct,wrong,answer,revealed,labels,checked]);
 function choose(p:AtlasPoint){if(mode==='study'){setActive(p.id);return;}if(mode!=='locate'||!point||correct||revealed)return;if(p.id===point.id){setCorrect(true);setWrong(undefined);if(!attempts)setScore(s=>s+1);}else{setWrong(p.id);setAttempts(n=>n+1);}}
 function submit(e:FormEvent){e.preventDefault();if(!point||correct||revealed||!answer.trim())return;if(acceptsAtlasAnswer(point,answer)){setCorrect(true);setWrong(undefined);if(!attempts)setScore(s=>s+1);}else{setWrong(point.id);setAttempts(n=>n+1);}}
 function next(){setStep(s=>s+1);setAttempts(0);setCorrect(false);setWrong(undefined);setAnswer('');setRevealed(false);}
 const ready=correct||revealed;
 const credits=<p className="text-[10px] leading-relaxed text-[#51646F] break-words"><a href={plate.page} target="_blank" rel="noreferrer" className="underline">{eu?'Jatorrizko ilustrazioa':'Ilustración original'}</a> · {ATLAS_CREDIT}. {eu?'Zenbakiak OsaHitzek gehituak.':'Numeración añadida por OsaHitz.'}</p>;
 const pictures=usePictures([plate.src]);
 if(!pictures.ready)return <PictureStatus pictures={pictures} eu={eu}/>;
 plate={...plate,src:pictures.urls.get(plate.src)!};
 if(mode==='sheet')return <AtlasPaper eu={eu} plate={plate}/>;
 if(quiz&&!point)return <div data-testid="atlas-result" className="rounded-2xl border p-6 text-center bg-white space-y-3"><CheckCircle2 className="w-10 h-10 mx-auto text-[#0D7A82]"/><h3 className="text-2xl font-extrabold">{score} / {round.length}</h3><p className="text-sm">{eu?'Lehen saiakeran zuzen':'Correctas al primer intento'}</p><button className={primary} onClick={restart}><RotateCcw className="w-4 h-4"/>{eu?'Berriro':'Repetir'}</button></div>;
 return <div className="rounded-2xl border border-[#C7D9DC] p-3 sm:p-5 bg-white space-y-4 no-print" data-testid={'atlas-activity-'+mode}>
 {quiz&&point&&<div className="rounded-xl bg-[#E6F5F6] p-3 space-y-2"><div className="flex justify-between gap-2 text-xs font-bold"><span>{step+1} / {round.length}</span><span>{score} {eu?'zuzen':'correctas'}</span></div><p className="text-sm">{mode==='locate'?(eu?'Non dago egitura hau?':'¿Dónde está esta estructura?'):(eu?'Zer egitura da seinalatutakoa?':'¿Qué estructura está señalada?')}</p><h3 className="font-display text-xl font-extrabold" data-testid="atlas-question">{mode==='locate'?point.eu:(eu?'Puntua ':'Punto ')+point.number}</h3>{mode==='identify'&&<form onSubmit={submit} className="flex flex-wrap gap-2"><input data-testid="atlas-answer" aria-label={eu?'Erantzuna':'Respuesta'} value={answer} disabled={ready} onChange={e=>{setAnswer(e.target.value);setWrong(undefined);}} className="studio-input min-w-0 flex-1 min-h-11 px-2" placeholder={eu?'Idatzi euskaraz':'Escribe en euskera'} autoComplete="off" autoCapitalize="none" spellCheck={false}/><button type="submit" className={primary} disabled={ready||!answer.trim()}>{eu?'Egiaztatu':'Comprobar'}</button></form>}
 <div className="flex flex-wrap items-center gap-2">{!ready&&<button className={button} onClick={()=>{setRevealed(true);setWrong(undefined);}}>{eu?'Erantzuna ikusi':'Ver solución'}</button>}{ready&&<><span role="status" className="text-sm font-bold text-[#095C63]">{correct?(eu?'Ongi!':'¡Correcto!'):(eu?'Erantzuna: ':'Solución: ')} {point.eu} · {point.es}</span><button className={primary} onClick={next}>{eu?'Hurrengoa':'Siguiente'}<ArrowRight className="w-4 h-4"/></button></>}{wrong&&!ready&&<span role="status" className="text-sm font-bold text-[#B42318]">{eu?'Saiatu berriro.':'Inténtalo de nuevo.'}</span>}</div></div>}
 <div className="atlas-study-layout">
  <div className="min-w-0 space-y-2">
    <div className="flex justify-end">
      <button type="button" data-testid="atlas-zoom-toggle" onClick={()=>setZoomOpen(true)} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#C7D9DC] bg-[#FBF7F0] px-3 py-1.5 text-xs font-bold text-[#174F56] hover:border-[#0D7A82] cursor-pointer">
        <ZoomIn className="w-4 h-4" aria-hidden="true"/>
        {eu?'Lamina handitu':'Ampliar lámina'}
      </button>
    </div>
    <Diagram key={plate.id} plate={plate} eu={eu} active={mode==='study'?active:mode==='identify'?point?.id:undefined} correct={ready?point?.id:undefined} wrong={wrong} onPick={mode==='study'||mode==='locate'?choose:undefined}/>
  </div>
  <div className="space-y-3 min-w-0">
   {mode==='study'&&<><div className="rounded-xl bg-[#E6F5F6] p-3"><p className="text-xs font-bold text-[#0D7A82]">{eu?'Egituraren izena':'Nombre de la estructura'} · {detail.number}</p><h3 className="text-xl font-display font-extrabold break-words" data-testid="atlas-detail">{detail.eu}</h3><p className="text-sm">{detail.es}</p>{detail.alternatives.length>0&&<p className="text-xs mt-1">{eu?'Beste formak:':'Otras formas:'} {detail.alternatives.map(a=>a.eu).join(' · ')}</p>}</div><div className="space-y-1">{plate.points.map(p=><button key={p.id} type="button" onClick={()=>setActive(p.id)} className={'w-full min-h-11 flex items-center gap-2 rounded-lg text-left p-2 text-sm border cursor-pointer '+(p.id===active?'bg-[#E6F5F6] border-[#0D7A82] font-bold':'bg-white border-[#D6DDE0]')}><strong>{p.number}.</strong><span className="flex-1 break-words">{p.eu}</span></button>)}</div></>}
   {mode==='locate'&&<div className="space-y-2"><p className="text-xs text-[#51646F]">{eu?'Aukeratu irudiko puntua.':'Selecciona el punto sobre la ilustración.'}</p><div className="grid grid-cols-3 gap-2">{plate.points.map(p=><button type="button" key={p.id} onClick={()=>choose(p)} disabled={ready} className={button} aria-label={(eu?'Hautatu puntua ':'Elegir punto ')+p.number}>{p.number}</button>)}</div></div>}
   {mode==='identify'&&<p className="text-sm text-[#51646F]">{eu?'Hautatutako zenbakiari begiratu eta idatzi dagokion hitza.':'Observa el número resaltado y escribe el término. Se admiten las variantes registradas.'}</p>}
   {mode==='labels'&&<><p className="text-sm text-[#51646F]">{eu?'Lotu zenbaki bakoitza bere etiketarekin.':'Asocia cada número con su etiqueta en euskera.'}</p>{plate.points.map(p=><label key={p.id} className="flex min-w-0 gap-2 items-center"><span className="font-bold text-sm w-6">{p.number}.</span><select data-testid={'atlas-label-'+p.id} value={labels[p.id]||''} onChange={e=>{setLabels(old=>({...old,[p.id]:e.target.value}));setChecked(false);}} className={'studio-input w-full min-w-0 min-h-11 px-2 '+(checked?(labels[p.id]===p.code?'border-[#15805E]':'border-[#B42318]'):'')}><option value="">{eu?'Hautatu…':'Selecciona…'}</option>{wordOptions.map(w=><option key={w.code} value={w.code}>{w.eu}</option>)}</select></label>)}<div className="flex gap-2 flex-wrap"><button className={primary} onClick={()=>setChecked(true)}>{eu?'Egiaztatu':'Comprobar'}</button><button className={button} onClick={()=>{setLabels({});setChecked(false);}}>{eu?'Garbitu':'Borrar'}</button></div>{checked&&<p role="status" data-testid="atlas-label-score" className="font-bold">{atlasLabelScore(plate,labels)} / {plate.points.length} {eu?'zuzen':'correctas'}</p>}</>}
   {credits}
  </div>
 </div>
 {zoomOpen&&(
   <div role="dialog" aria-modal="true" aria-label={eu?plate.eu:plate.es} data-testid="atlas-zoom-modal" className="fixed inset-0 z-50 bg-[#0F181C]/80 p-3 sm:p-6 flex items-center justify-center overflow-auto" onClick={()=>setZoomOpen(false)}>
     <div className="max-w-4xl w-full rounded-3xl bg-white border border-[#C7D9DC] p-4 sm:p-6 space-y-3" onClick={(e)=>e.stopPropagation()}>
       <div className="flex items-center justify-between gap-2">
         <div>
           <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">{eu?plate.eu:plate.es}</h3>
           {mode==='study'&&<p className="text-xs font-semibold text-[#0D7A82]">{detail.number}. {detail.eu} · {detail.es}</p>}
         </div>
         <button type="button" data-testid="atlas-zoom-close" aria-label={eu?'Itxi':'Cerrar'} onClick={()=>setZoomOpen(false)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-[#D6DDE0] bg-white text-[#1B2A32] cursor-pointer"><X className="w-5 h-5"/></button>
       </div>
       <div className="flex justify-center overflow-auto max-h-[72vh]">
         <Diagram key={plate.id+'zoom'} plate={plate} eu={eu} enlarged active={mode==='study'?active:mode==='identify'?point?.id:undefined} correct={ready?point?.id:undefined} wrong={wrong} onPick={mode==='study'||mode==='locate'?choose:undefined}/>
       </div>
       {credits}
     </div>
   </div>
 )}
 </div>;
}

