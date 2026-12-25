import {readSave,savePoint} from '../storage/resume';
import {PictureStatus,usePictures} from './Pictures';
import {Thumbnail} from './Pictures';
import {pictureList} from '../data/pictures';
import {MusaiPairs} from './MusaiPairs';
import {demo} from '../data/clubApi';
import {personal} from '../storage/account';
import {lazy} from 'react';
const Sheets=lazy(()=>import('./VisualPaper').then(m=>({default:m.Sheets})));
const CrosswordPaper=lazy(()=>import('./CrosswordPaper').then(m=>({default:m.CrosswordPaper})));
import {useStudio,useCrosswordPrint} from './StudioAccess';
import {PuzzlePicture} from './PuzzlePicture';
import {SectionHeading} from './ui/SectionHeading';
import { galleryTopics } from '../data/galleryTopics';
import { ActivityPager } from './ActivityPager';
import { usePhoneLayout } from '../utils/deviceLayout';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { SlidersHorizontal, ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Grid3X3, Image, Layers, Printer, RefreshCw, Search, X } from 'lucide-react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { VISUAL_GROUPS, acceptsVisualAnswer, freshCrossword, crosswordCells, newVisualSeed, practiceVisualCards, sampleVisual, searchVisualCards, visualCards, visualPairs, visualChoices, selectVisualSource, selectVisualPracticeSource, visualSourceOptions, visualCredits, isServier, isServierDrive, isAnnotatedVisual, type VisualSource, type VisualCard, type VisualCrossword } from '../data/visualLexicon';
import type { VisualGroup } from '../data/visualPilot';
import { AnatomyAtlasView } from './AnatomyAtlasView';

type Mode='dictionary'|'identify'|'pairs'|'crossword'|'sheets'|'atlas';
type IdentifyMethod='write'|'choose';
type VisualSettings={group:VisualGroup|'all';source:VisualSource;method:IdentifyMethod;size:number;seed:string;gallery:VisualCard[]};
type IdentifyState={index:number;input:string;feedback:'right'|'wrong'|'skip'|null;score:number;hint:boolean;usedHint:boolean;attempts:number;mistakes:string[];mistakeCodes:string[];unavailable:number;reviewCodes:string[]|null;round:VisualCard[]};
type PairState={selected:string|null;matched:string[];mistakes:number;feedback:'right'|'wrong'|null};
type GridState={answers:Record<string,string>;checked:boolean;board:VisualCrossword;activeClue:string};
function visualSave<T>(mode:Mode,seed?:string){
 if(mode!=='identify'&&mode!=='crossword'&&!(mode==='pairs'&&demo))return;
 const value=readSave<VisualSettings&T>(mode);
 if(value?.seed&&(!seed||seed===value.seed))return value;
}
type ImageStatus='loading'|'ready';
const MODES:{id:Mode;eu:string;es:string;icon:typeof BookOpen}[]=[
 {id:'dictionary',eu:'Iruditegia',es:'Diccionario visual',icon:BookOpen},
 {id:'identify',eu:'Irudia eta hitza',es:'Imagen y palabra',icon:Image},
 {id:'pairs',eu:'Irudi-bikoteak',es:'Parejas',icon:Layers},
 {id:'crossword',eu:'Irudi-gurutzegramak',es:'Crucigramas',icon:Grid3X3},
 {id:'sheets',eu:'Irudi-fitxak',es:'Fichas',icon:Printer},
 {id:'atlas',eu:'Anatomia-atlasa',es:'Atlas anatómico',icon:BookOpen},
];
export const primary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0D7A82] px-4 py-2.5 text-sm font-bold text-white cursor-pointer hover:bg-[#095C63] disabled:opacity-50 disabled:cursor-not-allowed';
export const secondary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#D6DDE0] bg-white px-3 py-2 text-sm font-semibold text-[#31545B] cursor-pointer hover:border-[#0D7A82] disabled:opacity-50 disabled:cursor-not-allowed';
export const panel='rounded-2xl border border-[#D6DDE0] bg-white p-3 sm:p-5';
export function Picture({card,eu,showName=false,eager=false,className='',onState}:{card:VisualCard;eu:boolean;showName?:boolean;eager?:boolean;className?:string;onState?:(state:ImageStatus)=>void}){

 if(!card.src)return <div className={'bg-slate-50 rounded-xl '+className} aria-busy="true"/>;
 const alt=showName?(eu?card.eu:card.es):(eu?'Irudi bidezko pista':'Pista visual');
 return <div className={'aspect-square flex items-center justify-center min-w-0 visual-illustration-stage p-1 '+className}><Thumbnail src={card.src} alt={alt} width={96} height={96} loading={eager?'eager':'lazy'} decoding="async" draggable={false} onLoad={()=>onState?.('ready')} className="w-full h-full max-h-full object-contain"/></div>;
}
function Empty({eu,onReset}:{eu:boolean;onReset:()=>void}){
 return <div className={panel+' space-y-3 text-center'}><p className="text-sm text-[#51646F]">{eu?'Ez dago nahikoa irudi hautatutako arloan.':'No hay suficientes imágenes en la categoría seleccionada.'}</p><button className={secondary} onClick={onReset}>{eu?'Arlo guztiak':'Todas las categorías'}</button></div>;
}
export function VisualLibraryView({lang,corpus,initialMode='dictionary',initialQuery='',onModeChange,onOpenDictionaryTerm,onBack}:{lang:UILang;corpus:CorpusSnapshot;initialMode?:Mode;initialQuery?:string;onModeChange?:(mode:Mode)=>void;onOpenDictionaryTerm?:(code:string)=>void;onBack:()=>void}){
 const canEdit=useStudio();
 const [restored]=useState(()=>visualSave(initialMode));
 const eu=lang==='eu',[selectedMode,setMode]=useState<Mode>(initialMode),[group,setGroup]=useState<VisualGroup|'all'>(restored?.group??'all');
 const mode=selectedMode==='sheets'&&!canEdit?'dictionary':selectedMode;
 const modes=MODES.filter(m=>canEdit||m.id!=='sheets');
 const phoneLayout=usePhoneLayout();
 const livePairs=mode==='pairs'&&!demo;
 const playing=['identify','pairs','crossword'].includes(mode);
 const compact=phoneLayout&&playing;
 const [expandedFilters,setExpandedFilters]=useState(false);
 const [source,setSource]=useState<VisualSource>(restored?.source??(initialMode==='crossword'?'servier':'mixed'));
 const [identifyMethod,setIdentifyMethod]=useState<IdentifyMethod>(restored?.method??'write');
 const [seed,setSeed]=useState(()=>restored?.seed??newVisualSeed());
 const [crosswordSize,setCrosswordSize]=useState(restored?.size??4);
 const [galleryPractice,setGalleryPractice]=useState<VisualCard[]>(restored?.gallery??[]);
 const settings:VisualSettings={seed,group,source,method:identifyMethod,size:crosswordSize,gallery:galleryPractice};
 const allCards=useMemo(()=>visualCards(corpus,'all'),[corpus]);
 // The offline sample vocabulary has its own entry codes. Only link to a real match.
 const dictionaryLinks=useMemo(()=>{
   const entries=corpus.entries.filter(e=>e.status==='published'&&e.editorial_state!=='blocked');
   const links=new Map(entries.map(e=>[e.code,e.code]));
   if(corpus.sourceMode==='demo'){
     const byLemma=new Map(entries.map(e=>[e.lemma_eu.toLowerCase(),e.code]));
     for(const card of allCards){
       const code=byLemma.get(card.eu.toLowerCase());
       if(code&&card.code&&!links.has(card.code))links.set(card.code,code);
     }
   }
   return links;
 },[allCards,corpus]);
 const [rows,setRows]=useState<GalleryRow[]>([]);
 const [failed,fail]=useState(false),[retry,reload]=useState(0);
 useEffect(()=>{
   if(mode!=='dictionary'||rows.length||!getStoredOposikConfig())return;
   let live=true;fail(false);
   void galleryClient().then(async db=>{
     const {data,error}=await db.from('osahitz_visual_gallery').select('web_path,title_es,category').order('title_es').order('web_path').range(0,999);
     if(error||!data?.length)throw Error();
     if(live)setRows(data);
   }).catch(()=>{if(live)fail(true);});
   return ()=>{live=false};
 },[mode,retry,rows.length]);
 const remote=useMemo(()=>galleryCards(rows,allCards),[rows,allCards]);
 const [musai,setMusai]=useState<VisualCard[]>([]);
 const [musaiFailed,failedMusai]=useState(false);
 useEffect(()=>{
   if(mode!=='dictionary'||demo||musai.length)return;
   const ctrl=new AbortController();
   failedMusai(false);
   pictureList(async signal=>{
     const r=await fetch('/api/musai?mode=dictionary',{signal});
     if(!r.ok)throw Error();
     return r.json();
   },ctrl.signal).then(data=>{
     if(!ctrl.signal.aborted)setMusai(data);
   }).catch(()=>{if(!ctrl.signal.aborted)failedMusai(true);});
   return ()=>ctrl.abort();
 },[mode,retry,musai.length]);
 const library=useMemo(()=>[...musai,...allCards,...remote],[allCards,remote,musai]);
 const activeSet=galleryPractice.length?galleryPractice:allCards;
 const cards=useMemo(()=>mode==='dictionary'?dictionarySource(library,source):mode==='identify'||mode==='pairs'?selectVisualPracticeSource(activeSet,source,seed):selectVisualSource(activeSet,source),[activeSet,source,mode,seed,library]);
 const allPool=useMemo(()=>searchVisualCards(cards,'',group),[cards,group]);
 const pool=useMemo(()=>mode==='dictionary'?allPool:practiceVisualCards(allPool),[mode,allPool]);
 const reset=()=>{setGroup('all');setSeed(newVisualSeed());};
 const chooseMode=(value:Mode,fresh=false)=>{if(value===mode||(value==='sheets'&&!canEdit))return;setExpandedFilters(false);
   const saved=!fresh&&visualSave(value);
   if(saved){
     setSource(saved.source);setGroup(saved.group);setSeed(saved.seed);setGalleryPractice(saved.gallery);
     setIdentifyMethod(saved.method);setCrosswordSize(saved.size);setMode(value);onModeChange?.(value);return;
   }
   if(source==='musai')setSource('mixed');
   if(value==='crossword'){setSource('servier');setGroup('all');}
   else if(mode==='crossword'&&!galleryPractice.length){setSource('mixed');setGroup('all');}
   if(value==='dictionary')setGalleryPractice([]);setMode(value);setSeed(newVisualSeed());onModeChange?.(value);};
 const gameKey=mode+':'+source+':'+group+':'+seed+':'+pool.map(c=>c.id).join('|');
 return <div data-testid="visual-library" data-visual-mode={mode} data-practice={playing} data-compact={compact} className="max-w-5xl mx-auto space-y-4 sm:space-y-5 pb-12 min-w-0">
   <div className="no-print space-y-3">
    {compact&&<button className="inline-flex items-center gap-2 min-h-11 text-sm font-bold text-[#0D7A82] cursor-pointer" onClick={onBack}><ArrowLeft className="w-4 h-4" aria-hidden="true"/>{eu?'Atzera':'Volver'}</button>}
    {compact&&<>
      <select className="visual-picker" aria-label={eu?'Iruditegiaren atalak':'Secciones del diccionario visual'} value={mode} onChange={event=>chooseMode(event.target.value as Mode)}>
        {modes.map(m=><option key={m.id} value={m.id}>{eu?m.eu:m.es}</option>)}
      </select>
      {!livePairs&&<button className="visual-settings" type="button" aria-expanded={expandedFilters} aria-controls="image-filters" aria-label={eu?'Iragazkiak':'Filtros'} onClick={()=>setExpandedFilters(v=>!v)}>
        <SlidersHorizontal size={18}/>{(group!=='all'||source!=='mixed')&&<span>•</span>}
      </button>}
    </>}
    {!compact&&<><SectionHeading section={mode==='atlas'?'atlas':'visual'} onBack={onBack} backLabel={eu?'Atzera':'Volver'}
      title={mode==='atlas'?(eu?'Anatomia-atlasa':'Atlas anatómico'):(eu?'Iruditegia':'Diccionario visual')}
      description={(mode==='atlas'?(eu?'Arakatu gorputza eta landu atalen izenak.':'Explora el cuerpo y practica los nombres de sus partes.')
        :(eu?'Lotu irudiak eta hitzak, eta jarri memoria proban.':'Relaciona cada imagen con su nombre y pon a prueba tu memoria.'))
}>
      {!livePairs&&mode!=='atlas'&&<span>{pool.length} {mode==='dictionary'?(eu?'irudi':'imágenes'):(eu?'kontzeptu':'conceptos')}</span>}
    </SectionHeading>
    <nav aria-label={eu?'Iruditegiaren atalak':'Secciones del diccionario visual'} className="visual-mode-nav board-scroll-region grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
     {modes.map(m=><button type="button" key={m.id} data-testid={'visual-tab-'+m.id} aria-pressed={mode===m.id} onClick={()=>chooseMode(m.id)} className={'min-h-11 flex items-center gap-2 sm:flex-col sm:justify-center p-2 rounded-xl border text-xs font-bold text-left sm:text-center cursor-pointer '+(mode===m.id?'bg-[#0D7A82] text-white border-[#0D7A82]':'bg-white border-[#D6DDE0] text-[#31545B] hover:border-[#0D7A82]')}><m.icon className="w-4 h-4 shrink-0" aria-hidden="true"/><span className="min-w-0 break-words">{eu?m.eu:m.es}</span></button>)}
    </nav></>}
    <div id="image-filters" hidden={livePairs||(compact&&!expandedFilters)} className="space-y-2">
    {mode!=='atlas'&&mode!=='dictionary'&&source==='mixed'&&<p className="text-xs text-[#51646F]">{eu?'Bi bildumetan dauden kontzeptuak behin bakarrik zenbatzen dira.':'Los conceptos presentes en ambas colecciones se cuentan una sola vez.'}</p>}
    {mode!=='atlas'&&<div className="visual-game-filters grid grid-cols-1 sm:grid-cols-2 gap-2">
     <div className="min-w-0"><label htmlFor="visual-source" className="block text-xs font-bold text-[#51646F] mb-1">{eu?'Irudi-bilduma':'Colección de imágenes'}</label><select id="visual-source" value={source} onChange={e=>{setGalleryPractice([]);setSource(e.target.value as VisualSource);setGroup('all');setSeed(newVisualSeed());}} className="studio-input min-w-0 w-full min-h-11 rounded-xl bg-white px-3 text-sm">{mode==='dictionary'&&!demo&&<option value="musai">Musai ({musai.length})</option>}{visualSourceOptions(allCards).map(s=><option key={s.id} value={s.id}>{s.id==='servier'&&galleryPractice.length
 ? 'Servier · '+galleryPractice.length+(eu?' hitz':' términos')
 : (mode==='dictionary'&&s.id==='mixed'?(eu?'Bilduma guztiak':'Todas las colecciones'):eu?s.eu:s.es)+' ('+(mode==='dictionary'?dictionarySource(library,s.id):practiceVisualCards(selectVisualSource(allCards,s.id))).length+')'}</option>)}</select></div>
     <div className="min-w-0"><label htmlFor="visual-group" className="block text-xs font-bold text-[#51646F] mb-1">{mode==='dictionary'&&source==='servier'?(eu?'Fitxen arloa':'Categoría de las fichas'):(eu?'Arloa':'Categoría')}</label>
     <select id="visual-group" value={group} onChange={e=>{setGroup(e.target.value as VisualGroup|'all');setSeed(newVisualSeed());}} className="studio-input min-w-0 w-full min-h-11 rounded-xl bg-white px-3 text-sm"><option value="all">{eu?'Arlo guztiak':'Todas las categorías'} ({mode==='dictionary'?cards.length:practiceVisualCards(cards).length})</option>{VISUAL_GROUPS.filter(g=>cards.some(c=>c.group===g.id&&(mode==='dictionary'||c.practice))||g.id===group).map(g=><option key={g.id} value={g.id}>{eu?g.eu:g.es} ({cards.filter(c=>c.group===g.id&&(mode==='dictionary'||c.practice)).length})</option>)}</select></div>
    </div>}
    </div>
   </div>
   {galleryPractice.length>0&&<button className={secondary+' no-print'} onClick={()=>{setGalleryPractice([]);reset();}}>{eu?'Bilduma osoa berreskuratu':'Volver a la colección completa'}</button>}
   {mode==='dictionary'&&musaiFailed&&<button className={secondary} onClick={()=>reload(retry+1)}>Musai · Saiatu berriro</button>}
   {mode==='dictionary'&&source!=='healthicons'&&source!=='musai'&&failed&&<button className={secondary} onClick={()=>reload(retry+1)}>{eu?'Saiatu berriro':'Reintentar carga'}</button>}
   {mode==='atlas'&&<AnatomyAtlasView lang={lang} corpus={corpus}/>}
   {mode==='dictionary'&&<Dictionary links={dictionaryLinks} key={source+':'+group+':'+initialQuery} cards={pool} start={(selected,next)=>{
     // Use the corresponding bundled art during practice. Gallery URLs expire after two hours.
     const permanent=new Map(allCards.map(c=>[c.id,c]));
     setGalleryPractice(selected.flatMap(c=>{
       const card=permanent.get(practicePaths[c.id.slice(remotePrefix.length)]);
       return card?[card]:[];
     }));
     setSource("servier");setGroup("all");chooseMode(next,true);
   }} variants={allCards} eu={eu} initialQuery={initialQuery} onOpenDictionaryTerm={onOpenDictionaryTerm} onReset={reset}/>}
   {mode==='identify'&&<div role="group" aria-label={eu?'Praktika modua':'Modo de práctica'} className="no-print flex flex-wrap gap-2 justify-center">
     {(['write','choose'] as const).map(method=><button type="button" key={method} data-testid={'visual-identify-'+method} aria-pressed={identifyMethod===method} onClick={()=>{if(identifyMethod!==method){setIdentifyMethod(method);setSeed(newVisualSeed());}}} className={identifyMethod===method?primary:secondary}>{method==='write'?(eu?'Hitza idatzi':'Escribir palabra'):(eu?'Hitza hautatu':'Elegir palabra')}</button>)}
   </div>}
   {mode==='identify'&&(pool.length?<Identify settings={settings} key={gameKey+':'+identifyMethod} method={identifyMethod} cards={pool} seed={seed} eu={eu} restart={()=>setSeed(newVisualSeed())}/>:<Empty eu={eu} onReset={reset}/>)}
   {livePairs?<MusaiPairs/>:mode==='pairs'&&(pool.length>=2?<Pairs settings={settings} key={gameKey} cards={pool} seed={seed} eu={eu} restart={()=>setSeed(newVisualSeed())}/>:<Empty eu={eu} onReset={reset}/>)}
   {mode==='crossword'&&<>
     <div role="group" aria-label={eu?'Hitz kopurua':'Número de palabras'} className="no-print flex gap-2 flex-wrap items-center">
       {[4,5].map(n=><button type="button" key={n} aria-pressed={crosswordSize===n} className={crosswordSize===n?primary:secondary}
         onClick={()=>{if(n!==crosswordSize){setCrosswordSize(n);setSeed(newVisualSeed());}}}>
         {n} {eu?'hitz':'palabras'}</button>)}
       {crosswordSize===4&&<span className="text-sm font-bold">{eu?'2 horizontalean · 2 bertikalean':'2 horizontales · 2 verticales'}</span>}
     </div>
     <Crossword settings={settings} key={gameKey+':'+crosswordSize} size={crosswordSize} cards={pool} seed={seed} eu={eu} restart={()=>setSeed(newVisualSeed())} reset={reset}/>
   </>}
   {canEdit&&mode==='sheets'&&(pool.length?<Sheets key={gameKey} cards={pool} seed={seed} eu={eu} restart={()=>setSeed(newVisualSeed())}/>:<Empty eu={eu} onReset={reset}/>)}
   <p className="no-print text-xs leading-relaxed text-[#51646F]">{eu?'Irudiak:':'Imágenes:'} Musai ·  <a className="underline" href="https://healthicons.org/" target="_blank" rel="noreferrer">Health Icons</a> · CC0 1.0. {allCards.some(isServier)&&<><a className="underline" href="https://smart.servier.com/" target="_blank" rel="noreferrer">Servier Medical Art</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. </>}{allCards.some(isServierDrive)&&(eu?'SMART PowerPointetik bereizitako, rasterizatutako eta tamainaz egokitutako irudiak ere badira. ':'Incluye figuras aisladas, rasterizadas y redimensionadas de los PowerPoint SMART. ')}{allCards.some(isAnnotatedVisual)&&(eu?'OsaHitzek geziak eta inguruak gehitu ditu hautatutako irudi anatomikoetan. ':'OsaHitz ha añadido flechas y contornos a determinadas figuras anatómicas. ')}{eu?'Hitzak: OsaHitz. Hiztegia ikasteko irudiak dira, ez diagnostikoak egiteko edo prozedura klinikoak jarraitzeko.':'Vocabulario: OsaHitz. Ilustraciones para aprender vocabulario, no para realizar diagnósticos ni seguir procedimientos clínicos.'}</p>
 </div>;
}
function Dictionary({cards,start,variants,eu,initialQuery='',onOpenDictionaryTerm,onReset,links}:{links:Map<string,string>;cards:VisualCard[];start:(cards:VisualCard[],mode:'identify'|'pairs'|'sheets')=>void;variants:VisualCard[];eu:boolean;initialQuery?:string;onOpenDictionaryTerm?:(code:string)=>void;onReset:()=>void}){
 const canEdit=useStudio();
 const [query,setQuery]=useState(initialQuery),[page,setPage]=useState(0),[detail,setDetail]=useState<string|null|false>(null);
 const [only,setOnly]=useState(false);
 const filtered=useMemo(()=>searchVisualCards(only?practiceVisualCards(cards):cards,query,'all').sort((a,b)=>a.eu.localeCompare(b.eu,'eu')),[cards,query,only]);
 const pages=Math.max(1,Math.ceil(filtered.length/18)),current=Math.min(page,pages-1),active=detail===false?undefined:(filtered.find(c=>c.id===detail)||(initialQuery&&query===initialQuery&&(filtered.length===1||initialQuery.startsWith('"'))?(filtered.find(c=>c.code)||filtered[0]):undefined));
 const batch=filtered.slice(current*18,current*18+18);
 const playable=filtered.filter(c=>c.practice&&c.id.startsWith(remotePrefix));
 const paths=[...new Set([...batch,...playable,...(active?[active]:[])].filter(c=>c.id.startsWith(remotePrefix)).map(c=>c.id.slice(remotePrefix.length)))];
 const {urls,error,again}=useSignedImages(paths);
 const signed=(c:VisualCard)=>c.src?c:{...c,src:urls[c.id]||''};
 const picks=new Map<string,VisualCard[]>();
 for(const c of playable)if(urls[c.id])picks.set(c.code,[...(picks.get(c.code)||[]),signed(c)]);
 const linkedCode=active?.code&&links.get(active.code);
 const alternate=active?variants.find(c=>c.code===active.code&&c.id!==active.id):undefined;
 return <section className="no-print space-y-3" data-testid="visual-dictionary">
  <div className="flex gap-2 items-center"><div className="relative min-w-0 flex-1"><label htmlFor="visual-search" className="sr-only">{eu?'Bilatu hitza':'Buscar palabra'}</label><Search className="absolute left-3 top-3.5 w-4 h-4 text-[#51646F]" aria-hidden="true"/><input id="visual-search" type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);setDetail(null);}} placeholder={eu?'Bilatu (EU / ES)':'Buscar (EU / ES)'} className="studio-input min-h-11 w-full pl-9 pr-3 text-base" /></div><span className="text-xs tabular-nums text-[#51646F] shrink-0">{filtered.length} {eu?'irudi':'imágenes'}</span></div>
  <div className="flex flex-wrap gap-2 items-center">
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={e=>{setOnly(e.target.checked);setPage(0);setDetail(null)}}/>{eu?'Praktikatzeko irudiak soilik':'Solo imágenes para practicar'}</label>
   {error&&<button className={secondary} onClick={again}>{eu?'Saiatu berriro':'Reintentar carga'}</button>}
   {picks.size>=2&&<><span className="text-sm">Servier · {picks.size} {eu?'hitz':'términos'}</span>{(['identify','sheets'] as const).filter(m=>canEdit||m!=='sheets').map(m=><button key={m} className={primary} onClick={()=>start(Array.from(picks.values(),a=>a[Math.floor(Math.random()*a.length)]),m)}>{MODES.find(x=>x.id===m)?.[eu?'eu':'es']}</button>)}</>}
  </div>
  {active&&<article className={panel+' relative flex flex-col sm:flex-row gap-4 items-center'} data-testid="visual-detail"><button aria-label={eu?'Itxi':'Cerrar'} onClick={()=>setDetail(false)} className="absolute right-2 top-2 min-w-11 min-h-11 flex justify-center items-center cursor-pointer"><X className="w-5 h-5"/></button><div className="flex flex-wrap justify-center gap-3 shrink-0"><div className="text-center"><Picture key={active.id} card={signed(active)} eu={eu} showName eager className="w-28 h-28"/><span className="text-[10px] text-[#51646F]">{isServier(active)?'Servier Medical Art':'Health Icons'}</span></div>{alternate&&<div className="text-center"><Picture key={alternate.id} card={alternate} eu={eu} showName eager className="w-28 h-28"/><span className="text-[10px] text-[#51646F]">{isServier(alternate)?'Servier Medical Art':'Health Icons'}</span></div>}</div><div className="min-w-0 flex-1 pr-5"><h2 className="font-display text-xl font-extrabold break-words" lang="eu">{active.eu}</h2>
   <p className="text-sm text-[#51646F]" lang="es">{active.es}</p>
   {active.definitionEu && <p className="my-2 text-sm text-[#1B2A32]" lang="eu">{active.definitionEu}</p>}
   <div className="flex flex-wrap items-center gap-3 mt-2">
     {linkedCode&&onOpenDictionaryTerm&&<button type="button" data-testid="visual-open-dictionary" onClick={()=>onOpenDictionaryTerm(linkedCode)} className="inline-flex items-center gap-1 text-xs font-bold text-[#0D7A82] hover:underline cursor-pointer"><BookOpen className="w-3.5 h-3.5" aria-hidden="true"/>{eu?'Ikusi hiztegian →':'Ver en el diccionario →'}</button>}
     {(active.sourcePage||alternate?.sourcePage)&&<a className="text-xs text-[#0D7A82] underline" href={active.sourcePage||alternate?.sourcePage} target="_blank" rel="noreferrer">{eu?'Servier-en iturria':'Fuente de Servier'} · CC BY 4.0</a>}
   </div>{!active.practice&&<p className="text-xs text-[#51646F] mt-2">{eu?'Testuinguruko irudia: ez da erantzun bakarreko jokoetarako erabiltzen.':'Ilustración contextual: no se utiliza en preguntas con una única respuesta.'}</p>}<p className="text-xs text-[#51646F] mt-2">{eu?'Beste erantzun onartuak':'Otras formas admitidas'}: {active.accepted.filter(a=>a!==active.eu).join(' · ')||'—'}</p></div></article>}
  {filtered.length===0?<div className={panel+' text-center'}><p>{eu?'Ez da emaitzarik aurkitu.':'No se han encontrado resultados.'}</p><button className={secondary+' mt-3'} onClick={()=>{setQuery('');setPage(0);onReset();}}>{eu?'Garbitu bilaketa':'Limpiar búsqueda'}</button></div>:<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">{batch.map((c,idx)=><button data-testid="visual-card" key={c.id} onClick={()=>setDetail(detail===c.id?null:c.id)} aria-pressed={detail===c.id} className={'osahitz-game-card min-w-0 rounded-2xl border bg-white p-3 text-center flex flex-col items-center gap-1 cursor-pointer hover:border-[#0D7A82] '+(detail===c.id?'border-[#0D7A82] ring-1 ring-[#0D7A82]':'border-[#D6DDE0]')}><Picture card={signed(c)} eu={eu} showName eager={idx < 6} className="w-16 h-16 sm:w-24 sm:h-24"/><strong lang="eu" className="text-sm leading-snug break-words max-w-full">{c.eu}</strong><span lang="es" className="text-xs text-[#51646F] break-words max-w-full">{c.es}</span></button>)}</div>}
  {pages>1&&<div className="flex justify-center gap-3 items-center"><button aria-label={eu?'Aurrekoa':'Anterior'} className={secondary} disabled={current===0} onClick={()=>{setPage(current-1);setDetail(null);}}><ChevronLeft className="w-4 h-4"/></button><span className="text-sm tabular-nums">{current+1} / {pages}</span><button aria-label={eu?'Hurrengoa':'Siguiente'} className={secondary} disabled={current+1===pages} onClick={()=>{setPage(current+1);setDetail(null);}}><ChevronRight className="w-4 h-4"/></button></div>}
 </section>;
}
function Identify({settings,cards,seed,eu,restart,method}:{settings:VisualSettings;cards:VisualCard[];seed:string;eu:boolean;restart:()=>void;method:IdentifyMethod}){
 const [last]=useState(()=>visualSave<IdentifyState>('identify',seed));
 const [reviewCodes,setReviewCodes]=useState<string[]|null>(last?.reviewCodes??null);
 const round=useMemo(()=>{
   if(last&&reviewCodes===last.reviewCodes)return last.round;
   return reviewCodes?sampleVisual(cards.filter(c=>reviewCodes.includes(c.code)),reviewCodes.length,seed+':review'):sampleVisual(cards,8,seed);
 },[last,cards,seed,reviewCodes]);
 const [index,setIndex]=useState(last?.index??0),[input,setInput]=useState(last?.input??'');
 const [feedback,setFeedback]=useState<IdentifyState['feedback']>(last?.feedback??null),[score,setScore]=useState(last?.score??0);
 const [hint,setHint]=useState(last?.hint??false),[usedHint,setUsedHint]=useState(last?.usedHint??false);
 const [attempts,setAttempts]=useState(last?.attempts??0),[mistakes,setMistakes]=useState<string[]>(last?.mistakes??[]);
 const [mistakeCodes,setMistakeCodes]=useState<string[]>(last?.mistakeCodes??[]);
 const [imageStatus,setImageStatus]=useState<ImageStatus>('loading'),[unavailable,setUnavailable]=useState(last?.unavailable??0);
 const card=round[index],done=index>=round.length;
 useEffect(()=>{
   savePoint('identify',done?null:{...settings,round,reviewCodes,index,input,feedback,score,hint,usedHint,attempts,mistakes,mistakeCodes,unavailable});
 },[settings,round,reviewCodes,index,input,feedback,score,hint,usedHint,attempts,mistakes,mistakeCodes,unavailable,done]);
 const choices=useMemo(()=>card?visualChoices(cards,card,seed+':choices:'+index):[],[cards,card,seed,index]);
 const pictures=usePictures(card?[card.src]:[]);
 if(card&&!pictures.ready)return <PictureStatus pictures={pictures} eu={eu} alternate={()=>{setUnavailable(n=>n+1);next();}}/>;
 const choose=method==='choose'&&choices.length>=2;
 function answer(value:string){if(!card||feedback||!value.trim()||imageStatus!=='ready')return;const ok=acceptsVisualAnswer(card,value);setFeedback(ok?'right':'wrong');if(ok&&attempts===0&&!usedHint)setScore(s=>s+1);if(!ok){setAttempts(n=>n+1);setMistakes(old=>old.includes(card.eu)?old:[...old,card.eu]);setMistakeCodes(old=>old.includes(card.code)?old:[...old,card.code]);}}
 function submit(e:FormEvent){e.preventDefault();answer(input);}
 function next(){window.scrollTo(0,0);setIndex(i=>i+1);setInput('');setFeedback(null);setHint(false);setUsedHint(false);setAttempts(0);setImageStatus('loading');}
 function review(){window.scrollTo(0,0);setReviewCodes([...mistakeCodes]);setIndex(0);setInput('');setFeedback(null);setHint(false);setUsedHint(false);setAttempts(0);setImageStatus('loading');setUnavailable(0);setScore(0);setMistakes([]);setMistakeCodes([]);}
 return <section className={panel+' no-print max-w-xl mx-auto space-y-4'} data-testid="visual-identify"><div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-extrabold">{eu?'Irudia eta hitza':'Imagen y palabra'}</h2><span className="text-xs font-bold tabular-nums text-[#0D7A82]">{Math.min(index+1,round.length)} / {round.length}</span></div>
 {done?<div data-testid="visual-identify-result" className="text-center space-y-4 py-5"><Check className="w-12 h-12 mx-auto text-[#15805E]"/><h3 className="text-2xl font-extrabold">{score} / {round.length-unavailable}</h3><p className="text-sm text-[#51646F]">{eu?'Laguntzarik gabeko lehen saiakerak':'Aciertos al primer intento y sin pista'}</p>{unavailable>0&&<p className="text-sm text-[#51646F]">{unavailable} {eu?'irudi ez dira puntuazioan sartu':'imágenes no incluidas en la puntuación'}</p>}{mistakes.length>0&&<div className="text-sm text-[#51646F]"><strong>{eu?'Errepasatzeko':'Para repasar'}</strong><p>{mistakes.join(' · ')}</p></div>}<div className="flex flex-wrap justify-center gap-2">{mistakeCodes.length>0&&<button className={primary} onClick={review}>{eu?'Akatsak errepasatu':'Repasar errores'} · {mistakeCodes.length}</button>}<button className={secondary} onClick={restart}><RefreshCw className="w-4 h-4"/>{eu?'Beste partida bat':'Otra partida'}</button></div></div>:<>
 <p className="text-sm text-[#51646F]">{isAnnotatedVisual(card)?(choose?(eu?'Hautatu geziak adierazitako egituraren euskarazko izena.':'Elige el nombre en euskera de la estructura señalada por la flecha.'):(eu?'Idatzi geziak adierazitako egituraren izena euskaraz.':'Escribe en euskera el nombre de la estructura señalada por la flecha.')):choose?(eu?'Hautatu irudiari dagokion euskarazko hitza.':'Elige la palabra en euskera que corresponde a la imagen.'):(eu?'Idatzi irudian ageri den kontzeptua euskaraz.':'Escribe en euskera el concepto de la imagen.')}</p>
 <div className="rounded-2xl bg-[#F4F9F9] p-4"><Picture key={card.id} card={{...card,src:pictures.urls.get(card.src)!}} eu={eu} eager onState={setImageStatus} className="w-36 h-36 sm:w-52 sm:h-52 mx-auto"/></div>
 <form onSubmit={submit} className="space-y-2">
 {choose?<div data-testid="visual-choice-options" className="grid grid-cols-1 sm:grid-cols-2 gap-2">{choices.map(option=><button type="button" key={option.id} data-testid="visual-choice-option" disabled={!!feedback||imageStatus!=='ready'} className={secondary+' min-w-0 break-words'} onClick={()=>answer(option.eu)}>{option.eu}</button>)}</div>:<><label htmlFor="visual-answer" className="text-sm font-bold">{eu?'Zure erantzuna':'Tu respuesta'}</label><input id="visual-answer" enterKeyHint="go" autoComplete="off" autoCapitalize="none" spellCheck={false} value={input} disabled={!!feedback||imageStatus!=='ready'} onChange={e=>setInput(e.target.value)} className="studio-input min-h-12 w-full px-3" placeholder={eu?'Idatzi euskaraz…':'Escribe en euskera…'}/></>}
 {!feedback?<div className="flex flex-wrap gap-2">{!choose&&<button type="submit" className={primary} disabled={!input.trim()||imageStatus!=='ready'}>{eu?'Egiaztatu':'Comprobar'}</button>}<button type="button" className={secondary} disabled={imageStatus!=='ready'} onClick={()=>{setHint(v=>!v);setUsedHint(true);setMistakes(old=>old.includes(card.eu)?old:[...old,card.eu]);setMistakeCodes(old=>old.includes(card.code)?old:[...old,card.code]);}}>{eu?'Pista':'Pista'}</button><button type="button" className={secondary} disabled={imageStatus!=='ready'} onClick={()=>{setFeedback('skip');setMistakes(old=>old.includes(card.eu)?old:[...old,card.eu]);setMistakeCodes(old=>old.includes(card.code)?old:[...old,card.code]);}}>{eu?'Erantzuna ikusi':'Ver respuesta'}</button></div>:null}</form>
 {hint&&!feedback&&<p role="status" className="text-sm text-[#51646F]">{card.es}</p>}
 {feedback&&<div role="status" data-testid="visual-identify-feedback" className={'rounded-xl border p-3 space-y-1 '+(feedback==='right'?'bg-[#E7F5EB] border-[#BCDCC6]':'bg-[#FFF6E7] border-[#E8D4AF]')}><p className="font-bold text-sm">{feedback==='right'?(eu?'Ongi!':'¡Correcto!'):feedback==='wrong'?(eu?'Oraingoan ez.':'Esta vez no.'):(eu?'Erantzuna':'Respuesta')}</p>{feedback==='wrong'?<><p className="text-sm text-[#51646F]">{eu?'Saiatu berriro edo ikusi erantzuna.':'Puedes volver a intentarlo o ver la solución.'}</p><div className="flex flex-wrap gap-2"><button className={primary} onClick={()=>{
   setFeedback(null);setInput('');
   if(!choose)requestAnimationFrame(()=>document.getElementById('visual-answer')?.focus());
 }}>{eu?'Saiatu berriro':'Reintentar'}</button><button className={secondary} onClick={()=>setFeedback('skip')}>{eu?'Erantzuna ikusi':'Ver respuesta'}</button></div></>:<><p className="text-lg font-extrabold">{card.eu}</p><p className="text-sm text-[#51646F]">{card.es}</p>{card.accepted.length>1&&<p className="text-xs text-[#51646F]">{eu?'Beste formak:':'Otras formas:'} {card.accepted.filter(a=>a!==card.eu).join(' · ')}</p>}<button className={primary+' mt-2'} onClick={next}>{eu?'Hurrengoa':'Siguiente'}<ArrowRight className="w-4 h-4"/></button></>}</div>}
 </>}</section>;
}
function Pairs({settings,cards,seed,eu,restart}:{settings:VisualSettings;cards:VisualCard[];seed:string;eu:boolean;restart:()=>void}){
 const [last]=useState(()=>visualSave<PairState>('pairs',seed));
 const round=useMemo(()=>visualPairs(cards,seed),[cards,seed]);
 const [selected,setSelected]=useState<string|null>(last?.selected??null),[matched,setMatched]=useState<string[]>(last?.matched??[]);
 const [mistakes,setMistakes]=useState(last?.mistakes??0),[feedback,setFeedback]=useState<PairState['feedback']>(last?.feedback??null);
 const done=matched.length===round.images.length;
 useEffect(()=>savePoint('pairs',done?null:{...settings,selected,matched,mistakes,feedback}),[settings,selected,matched,mistakes,feedback,done]);
 const pictures=usePictures(round.images.map(c=>c.src));
 if(!pictures.ready)return <PictureStatus pictures={pictures} eu={eu} alternate={restart}/>;
 if(round.images.length<2)return <div role="status" className={panel}>{eu?'Ez dago elkarren artean bereiz daitezkeen bi kontzeptu.':'No hay dos conceptos suficientemente distintos para formar parejas.'}</div>;
 function chooseWord(id:string){if(!selected||matched.includes(id))return;if(id===selected){setMatched(old=>[...old,id]);setSelected(null);setFeedback('right');}else{setMistakes(n=>n+1);setFeedback('wrong');}}
 return <section className={panel+' no-print space-y-4'} data-testid="visual-pairs"><div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-extrabold">{eu?'Irudi-bikoteak':'Parejas visuales'}</h2><span className="text-xs font-bold text-[#0D7A82] tabular-nums">{matched.length}/{round.images.length}</span></div>
 <p className="text-sm text-[#51646F]">{eu?'Hautatu irudia eta ondoren dagokion euskarazko hitza. Gezirik badago, adierazitako egitura identifikatu.':'Selecciona una imagen y después su palabra en euskera. Si hay una flecha, identifica la estructura señalada.'}</p>
 <div className="grid grid-cols-2 gap-3 sm:gap-5 items-start"><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{round.images.map(c=><button data-testid="visual-pair-image" aria-label={eu?'Irudia '+(round.images.indexOf(c)+1):'Imagen '+(round.images.indexOf(c)+1)} aria-pressed={selected===c.id} disabled={matched.includes(c.id)} key={c.id} onClick={()=>{setSelected(c.id);setFeedback(null);}} className={'rounded-xl border p-1.5 sm:p-3 min-w-0 min-h-16 sm:min-h-24 flex items-center justify-center relative cursor-pointer '+(matched.includes(c.id)?'bg-[#E7F5EB] border-[#9BC4A7]':selected===c.id?'bg-[#E6F5F6] border-2 border-[#0D7A82]':'border-[#D6DDE0] bg-[#F4F9F9]')}><Picture card={{...c,src:pictures.urls.get(c.src)!}} eu={eu} eager className={isAnnotatedVisual(c)?"w-12 h-20 sm:w-20 sm:h-24":"w-12 h-12 sm:w-20 sm:h-20"}/>{matched.includes(c.id)&&<Check className="absolute right-1 top-1 w-4 h-4 text-[#15805E]"/>}</button>)}</div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{round.words.map(c=><button data-testid="visual-pair-word" key={c.id} disabled={!selected||matched.includes(c.id)} onClick={()=>chooseWord(c.id)} className={'min-h-12 min-w-0 break-words text-xs sm:text-sm font-bold text-left rounded-xl border px-2.5 py-2 cursor-pointer disabled:cursor-default '+(matched.includes(c.id)?'bg-[#E7F5EB] border-[#9BC4A7] text-[#15805E]':'bg-white border-[#D6DDE0] text-[#1B2A32] hover:border-[#0D7A82] disabled:opacity-75')}>{c.eu}{matched.includes(c.id)&&' ✓'}</button>)}</div></div>
 <p role="status" data-testid="visual-pair-feedback" className="min-h-6 text-sm font-semibold text-[#51646F]">{done?(eu?'Bikote guztiak osatu dituzu.':'Has completado todas las parejas.'):feedback==='right'?(eu?'Ongi!':'¡Correcto!'):feedback==='wrong'?(eu?'Saiatu berriro.':'Prueba otra palabra.'):(eu?'Hautatu irudi bat.':'Selecciona una imagen.')}</p>
 {done&&<div className="space-y-2"><p className="text-sm">{eu?'Okerreko saiakerak':'Intentos incorrectos'}: {mistakes}</p><button className={primary} onClick={restart}>{eu?'Beste partida bat':'Otra partida'}<RefreshCw className="w-4 h-4"/></button></div>}
 </section>;
}
export function CrosswordGrid({board,answers={},solution=false,print=false}:{board:VisualCrossword;answers?:Record<string,string>;solution?:boolean;print?:boolean}){
 const cells=crosswordCells(board,answers,solution);
 return <div className={print?'visual-print-grid':'board-scroll-region overflow-x-auto max-w-full'}><div className={'grid gap-px mx-auto w-fit '+(print?'visual-grid-paper':'')} style={{gridTemplateColumns:'repeat('+board.cols+', minmax(0, '+(print?'6.5mm':'28px')+'))'}}>{Array.from({length:board.rows*board.cols},(_,i)=>{const r=Math.floor(i/board.cols),c=i%board.cols,cell=cells.get(r+','+c);return <div key={i} className={'relative aspect-square flex items-center justify-center text-xs sm:text-sm font-bold '+(cell?'border border-[#51646F] '+(cell.conflict?'bg-[#FFF0ED]':'bg-white'):'bg-transparent')} aria-hidden={!cell}>{cell&&<>{cell.number&&<span className="absolute top-0 left-0.5 text-[8px] leading-none font-normal">{cell.number}</span>}<span>{cell.conflict?'!':cell.letter}</span></>}</div>})}</div></div>;
}
function Crossword({settings,cards,seed,eu,restart,reset,size}:{settings:VisualSettings;size:number;cards:VisualCard[];seed:string;eu:boolean;restart:()=>void;reset:()=>void}){
 const phone=usePhoneLayout();
 const [last]=useState(()=>visualSave<GridState>('crossword',seed));
 const [activeClue,setActiveClue]=useState(last?.activeClue??'');
 const key='osahitz_crossword_recent_v1';
 const [recent]=useState<string[]>(()=>{
   try{const data=JSON.parse(personal().getItem(key)||'[]');
     return Array.isArray(data)?data.filter(w=>typeof w==='string').slice(0,20):[];}catch{return [];}
 });
 const board=useMemo(()=>last?.board??freshCrossword(cards,seed,recent,size),[last,cards,seed,recent,size]);
 useEffect(()=>{
   if(!board)return;
   try{personal().setItem(key,JSON.stringify([...new Set([...board.entries.map(e=>e.word),...recent])].slice(0,20)));}catch{/* optional history */}
 },[board,recent]);
 const editor=useStudio(),printer=useCrosswordPrint();
 const canPrint=editor||printer;
 const [answers,setAnswers]=useState<Record<string,string>>(last?.answers??{}),[checked,setChecked]=useState(last?.checked??false),[printSolution,setPrintSolution]=useState(false);
 useEffect(()=>{
   if(!board)return;
   const complete=checked&&board.entries.every(e=>answers[e.card.id]?.toLocaleUpperCase('eu')===e.word);
   savePoint('crossword',complete?null:{...settings,board,answers,checked,activeClue});
 },[settings,board,answers,checked,activeClue]);
 const pictures=usePictures(board?.entries.map(e=>e.card.src)??[]);
 if(!pictures.ready)return <PictureStatus pictures={pictures} eu={eu} alternate={restart}/>;
 if(!board)return <Empty eu={eu} onReset={reset}/>;
 function advance(id:string){
   const current=board!.entries.findIndex(e=>e.card.id===id);
   if(current===board!.entries.length-1){check();return;}
   setActiveClue(board!.entries[current+1].card.id);
   requestAnimationFrame(()=>document.querySelectorAll<HTMLInputElement>('[data-testid=visual-crossword-answer]')[current+1]?.focus());
 }
 const score=board.entries.filter(e=>answers[e.card.id]?.toLocaleUpperCase('eu')===e.word).length;
 const check=()=>{setAnswers(old=>Object.fromEntries(board.entries.map(e=>[e.card.id,acceptsVisualAnswer(e.card,old[e.card.id]||'')?e.word:old[e.card.id]||''])));setChecked(true);};
 return <section className="space-y-3" data-testid="visual-crossword"><div className={panel+' no-print space-y-4'}><div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-extrabold">{eu?'Irudi-gurutzegrama':'Crucigrama visual'}</h2><button className={secondary} onClick={restart}><RefreshCw className="w-4 h-4"/>{eu?'Berria':'Nuevo'}</button></div>
 <p className="text-sm text-[#51646F]">{eu?'Idatzi hitzak irudien ondoan. Taula automatikoki beteko da. Erabili hiztegiko forma laburra. Gezirik badago, adierazitako egitura identifikatu.':'Escribe las palabras junto a las imágenes. El tablero se completa automáticamente. Usa la forma del diccionario indicada por la longitud. Las variantes válidas se adaptan al comprobar. Si hay una flecha, identifica la estructura señalada.'}</p><CrosswordGrid board={board} answers={answers}/>
 <ActivityPager ids={board.entries.map(e=>e.card.id)} active={activeClue||board.entries[0].card.id} onChange={setActiveClue} lang={eu?'eu':'es'}/><div className="visual-crossword-clues grid grid-cols-1 sm:grid-cols-2 gap-2">{board.entries.map(e=><div key={e.card.id} hidden={phone&&e.card.id!==(activeClue||board.entries[0].card.id)} className={'rounded-xl border p-2 flex gap-2 items-center min-w-0 '+(checked?(answers[e.card.id]?.toLocaleUpperCase('eu')===e.word?'border-[#15805E] bg-[#E7F5EB]':'border-[#E0AA45] bg-[#FFF6E7]'):'border-[#D6DDE0]')}><PuzzlePicture compact eu={eu} resolved={pictures.urls.get(e.card.src)} src={e.card.src} alt={e.card.es}/><span className="min-w-0 flex-1 space-y-1"><span className="block text-xs font-semibold text-[#51646F]">{e.number} {e.dir==='H'?'→':'↓'} · {e.word.length} {eu?'letra':'letras'}</span><input data-testid="visual-crossword-answer"
 enterKeyHint={e===board.entries.at(-1)?'done':'next'}
 onKeyDown={event=>{if(event.key==='Enter'&&!event.nativeEvent.isComposing){event.preventDefault();advance(e.card.id);}}}
 aria-label={(eu?'Pista ':'Pista ')+e.number+(e.dir==='H'?(eu?' horizontala':' horizontal'):(eu?' bertikala':' vertical'))} value={answers[e.card.id]||''} maxLength={Math.max(e.word.length,...e.card.accepted.map(a=>a.length))} spellCheck={false} autoComplete="off" onChange={v=>{setAnswers(old=>({...old,[e.card.id]:v.target.value}));setChecked(false);}} className="studio-input w-full min-w-0 min-h-11 px-2" /></span></div>)}</div>
 <div className="visual-crossword-controls flex flex-wrap items-center gap-2"><button className={primary} onClick={check}>{eu?'Egiaztatu':'Comprobar'}</button><button className={secondary} disabled={!Object.values(answers).some(v=>v.trim())} onClick={()=>{
   if(window.confirm(eu?'Erantzun guztiak ezabatu?':'¿Borrar todas las respuestas?')){setAnswers({});setChecked(false);setActiveClue('');}
 }}>{eu?'Garbitu':'Borrar'}</button>{canPrint&&<button className={secondary} onClick={()=>window.print()}><Printer className="w-4 h-4"/>{eu?'Inprimatu gurutzegrama':'Imprimir crucigrama'}</button>}</div>
 {checked&&<div role="status" data-testid="visual-crossword-feedback" className="text-sm font-bold text-[#31545B]">{score}/{board.entries.length} {eu?'zuzen':'correctas'}</div>}
 {canPrint&&<label className="text-sm flex items-center gap-2"><input type="checkbox" checked={printSolution} onChange={e=>setPrintSolution(e.target.checked)}/>{eu?'Inprimatu erantzunekin':'Imprimir con soluciones'}</label>}
 </div>
 {canPrint&&<CrosswordPaper eu={eu} board={board} printSolution={printSolution}/>}
 </section>;
}
import { getStoredOposikConfig } from '../data/oposikAdapter';
type GalleryRow={web_path:string;title_es:string;category:string};
const practicePaths:Record<string,string>={
  "servier/medical-equipment/web/medical-equipment-s09-id24581.webp": "servier:drive-perfusion",
  "servier/medical-equipment/web/medical-equipment-s22-id37891.webp": "servier:drive-crutch",
  "servier/medical-equipment/web/medical-equipment-s23-id38916.webp": "servier:drive-wheelchair",
  "servier/bones/web/bones-s07-id36867.webp": "servier:drive-skull",
  "servier/bones/web/bones-s08-id37892.webp": "servier:drive-spine",
  "servier/medical-equipment/web/medical-equipment-s21-id36867.webp": "servier:drive-compression-stocking",
  "servier/medical-equipment/web/medical-equipment-s23-id38915.webp": "servier:drive-walker",
  "servier/bones/web/bones-s10-id39941.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s11-id40963.webp": "servier:drive-pelvis",
  "servier/bones/web/bones-s14-id44035.webp": "servier:drive-femur",
  "servier/bones/web/bones-s15-id45058.webp": "servier:drive-knee",
  "servier/bones/web/bones-s17-id47106.webp": "servier:drive-elbow",
  "servier/muscles/web/muscles-s04-id10243.webp": "servier:drive-muscle",
  "servier/muscles/web/muscles-s08-id17411.webp": "servier:drive-smooth-muscle",
  "servier/bone-structure/web/bone-structure-s12-id43010.webp": "servier:drive-trabecular-bone",
  "servier/heart-physiology/web/heart.webp": "servier:heart",
  "servier/medical-equipment/web/syringe.webp": "servier:syringe",
  "servier/medical-equipment/web/tensiometer.webp": "servier:drive-tensiometer",
  "servier/medical-equipment/web/thermometer.webp": "servier:drive-thermometer",
  "servier/respiratory-system/web/lungs.webp": "servier:lungs",
  "servier/urinary-system/web/bladder.webp": "servier:bladder",
  "servier/urinary-system/web/kidney.webp": "servier:kidney",
  "servier/medical-equipment/web/medical-equipment-s13-id28675.webp": "servier:drive-glucometer",
  "servier/medical-equipment/web/medical-equipment-s04-id19459.webp": "servier:syringe",
  "servier/medical-equipment/web/medical-equipment-s04-id19461.webp": "servier:syringe",
  "servier/medical-equipment/web/medical-equipment-s04-id19463.webp": "servier:syringe",
  "servier/medical-equipment/web/medical-equipment-s04-id19464.webp": "servier:syringe",
  "servier/medical-equipment/web/medical-equipment-s04-id19465.webp": "servier:syringe",
  "servier/medical-equipment/web/medical-equipment-s10-id25603.webp": "servier:drive-tensiometer",
  "servier/medical-equipment/web/medical-equipment-s10-id25605.webp": "servier:drive-tensiometer",
  "servier/paraclinical-exams/web/paraclinical-exams-s14-id25603.webp": "healthicons:devices/ultrasound-scanner",
  "servier/lab-apparatus/web/lab-apparatus-s03-id12290.webp": "healthicons:devices/microscope",
  "servier/drugs/web/drugs-s14-id22531.webp": "servier:syringe",
  "servier/drugs/web/drugs-s15-id23555.webp": "servier:syringe",
  "servier/bones/web/bones-s07-id36866.webp": "servier:drive-skull",
  "servier/bones/web/bones-s07-id36868.webp": "servier:drive-skull",
  "servier/bones/web/bones-s08-id37890.webp": "servier:drive-spine",
  "servier/bones/web/bones-s08-id37891.webp": "servier:drive-spine",
  "servier/bones/web/bones-s10-id39938.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s10-id39939.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s10-id39940.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s10-id39942.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s10-id39943.webp": "servier:drive-vertebra",
  "servier/bones/web/bones-s11-id40962.webp": "servier:drive-pelvis",
  "servier/bones/web/bones-s14-id44034.webp": "servier:drive-femur",
  "servier/digestive-system/web/digestive-system-s05-id14351.webp": "servier:stomach",
  "servier/digestive-system/web/digestive-system-s13-id22531.webp": "servier:stomach",
  "servier/digestive-system/web/digestive-system-s13-id22546.webp": "servier:stomach",
  "servier/digestive-system/web/digestive-system-s17-id26626.webp": "servier:liver",
  "servier/digestive-system/web/digestive-system-s17-id26627.webp": "servier:liver",
  "servier/digestive-system/web/digestive-system-s20-id3.webp": "servier:pancreas",
  "servier/digestive-system/web/digestive-system-s20-id30722.webp": "servier:pancreas",
  "servier/digestive-system/web/digestive-system-s20-id30725.webp": "servier:pancreas",
  "servier/digestive-system/web/digestive-system-s22-id17.webp": "servier:pancreas",
  "servier/urinary-system/web/urinary-system-s05-id32770.webp": "servier:kidney",
  "servier/urinary-system/web/urinary-system-s05-id32771.webp": "servier:kidney",
  "servier/heart-physiology/web/heart-physiology-s05-id28675.webp": "servier:heart",
  "servier/heart-physiology/web/heart-physiology-s08-id31748.webp": "servier:heart"
};
async function galleryClient(){
 const config=getStoredOposikConfig();
 if(!config)throw Error('offline');
 const {createClient}=await import('@supabase/supabase-js');
 return createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}

const remotePrefix='servier:drive-storage/';
function dictionarySource(cards:VisualCard[],source:VisualSource){
 return source==='mixed'?cards:cards.filter(c=>c.id.startsWith('musai:')?source==='musai':source!=='musai'&&isServier(c)===(source==='servier'));
}
function galleryCards(rows:GalleryRow[],cards:VisualCard[]):VisualCard[]{
 const byId=new Map(cards.map(c=>[c.id,c]));
 const groups:Record<string,VisualGroup>={'drugs':'medication','emergency-equipment':'equipment','lab-apparatus':'equipment','medical-equipment':'equipment','medical-acts':'care','paraclinical-exams':'diagnosis','heart-pathophysiology':'symptoms','bone-fractures':'symptoms'};
 return rows.flatMap<VisualCard>(r=>{
   const linked=byId.get(practicePaths[r.web_path]);
   const pair=galleryTopics[r.title_es];
   const base=linked?.practice?linked:undefined;
   if(!base&&!pair)return [];
   return [{...(base??{group:groups[r.category]??'anatomy',code:'',eu:pair[0],es:pair[1],sha:'',answers:[],alternatives:[],practice:false,accepted:[]}),
    id:remotePrefix+r.web_path,src:'',sourceTitle:r.title_es,sourcePage:'https://smart.servier.com/image-kits-by-category/'}];
 });
}
function useSignedImages(paths:string[]){
 const key=JSON.stringify(paths);
 const [urls,setUrls]=useState<Record<string,string>>({});
 const [error,setError]=useState(false),[retry,reload]=useState(0);
 useEffect(()=>{
   let live=true;
   const names:string[]=JSON.parse(key);
   setError(false);
   if(!names.length)return;
   const refresh=()=>galleryClient().then(async db=>{
     const {data,error}=await db.storage.from('osahitz-iruditegia').createSignedUrls(names,7200);
     if(error||!data)throw Error();
     if(!live)return;
     const valid=data.flatMap(x=>x.path&&x.signedUrl?[{path:x.path,signedUrl:x.signedUrl}]:[]);
     setUrls(Object.fromEntries(valid.map(x=>[remotePrefix+x.path,x.signedUrl])));
     setError(valid.length!==names.length);
   }).catch(()=>{if(live)setError(true)});
   void refresh();
   const timer=setInterval(refresh,6000000);
   return ()=>{live=false;clearInterval(timer)};
 },[key,retry]);
 return {urls,error,again:()=>reload(retry+1)};
}
