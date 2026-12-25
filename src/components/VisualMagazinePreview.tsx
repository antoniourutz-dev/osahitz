import {Thumbnail} from './Pictures';
import type { UILang, VisualMagazinePage, PrintSettings } from '../types/osasun';
import { resolveVisualMagazinePage, visualPageTitle } from '../data/visualMagazine';
import { crosswordCells, visualCredits, type VisualCard } from '../data/visualLexicon';
export function VisualMagazinePreview({page,lang,teacher,settings,available}:{page:VisualMagazinePage;lang:UILang;teacher:boolean;settings:PrintSettings;available?:readonly VisualCard[]}){
 const eu=lang==='eu';let resolved:ReturnType<typeof resolveVisualMagazinePage>;
 try{resolved=resolveVisualMagazinePage(page,available);}catch{return <p role="alert">{eu?'Irudi-orria berriro sortu behar da.':'Es necesario regenerar esta página visual.'}</p>;}
 const {cards,board}=resolved,cells=board?crosswordCells(board,{},teacher):null;
 const items=board?board.entries.map(e=>({card:e.card,label:e.number+' '+(e.dir==='H'?'→':'↓')})):cards.map((card,i)=>({card,label:String(i+1)}));
 return <article data-testid="visual-magazine-preview" className={'print-sheet bg-white border border-[#D6DDE0] mx-auto p-3 sm:p-6 space-y-3 '+(settings.format==='A5'?'max-w-[560px]':'max-w-[780px]')}>
  <header className={'rounded-lg p-3 text-white '+(settings.colorMode==='bw'?'bg-black':'bg-[#0D7A82]')}><p className="text-xs font-bold">{settings.collectionName} · {eu?'Laneko zirriborroa':'Borrador didáctico'}</p><h2 className="font-display font-extrabold text-lg">{visualPageTitle(page,lang)}</h2><p className="text-xs">{teacher?(eu?'Erantzunak':'Soluciones'):(eu?'Idatzi hitzak euskaraz':'Escribe las palabras en euskera')}</p></header>
  {board&&cells&&<div className="overflow-x-auto board-scroll-region"><div className="grid gap-px w-fit mx-auto" style={{gridTemplateColumns:'repeat('+board.cols+', 20px)'}}>{Array.from({length:board.rows*board.cols},(_,i)=>{const c=cells.get(Math.floor(i/board.cols)+','+(i%board.cols));return <div key={i} className={'relative aspect-square flex items-center justify-center text-[10px] '+(c?'border border-black':'')}>{c&&<>{c.number&&<span className="absolute left-px top-0 text-[6px]">{c.number}</span>}{c.letter}</>}</div>})}</div></div>}
  <div className="grid grid-cols-2 gap-2">{items.map(({card,label})=><div key={card.id} className="relative min-w-0 border border-[#D6DDE0] rounded-lg p-2 text-center break-words"><span className="absolute left-1.5 top-1 text-[10px]">{label}</span><Thumbnail src={card.src} alt={teacher?card.eu:(eu?'Pista '+label:'Pista '+label)} className={'mx-auto object-contain '+(settings.colorMode==='bw'?'grayscale ':'')+(board?'w-12 h-12':'w-16 h-16 sm:w-20 sm:h-20')}/>{teacher?<><strong className="block text-xs">{card.eu}</strong><small className="text-[10px] text-[#51646F]">{card.es}</small></>:<div className="mt-2 mx-2 h-4 border-b border-[#51646F]"/>}</div>)}</div>
  <p className="text-[10px] text-center text-[#51646F] break-all">{visualCredits(cards,settings.colorMode==='bw').map(line=><span key={line} className="block">{line}</span>)}</p>
 </article>;
}
