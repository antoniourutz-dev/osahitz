import type { VisualMagazinePage, UILang } from '../types/osasun';
import { VISUAL_PILOT } from './visualPilot';
import { SERVIER_PATHOLOGY_ASSETS } from './servierPathologyAssets';
import { SERVIER_DRIVE_STANDALONE } from './servierDriveAssets';
import { buildVisualCrossword, sampleVisual, visualCardsConflict, visualGridWord, withServierVariants, type VisualCard, type VisualCrossword } from './visualLexicon';

const staticCards:VisualCard[]=withServierVariants([...VISUAL_PILOT,...SERVIER_DRIVE_STANDALONE,...SERVIER_PATHOLOGY_ASSETS].map(r=>({...r,sourcePage:'page' in r&&typeof r.page==='string'?r.page:undefined,accepted:[...new Set([r.eu,...r.answers,...r.alternatives.flatMap(a=>a.answers)])]})));
const snapshot=(c:VisualCard)=>({id:c.id,code:c.code,eu:c.eu,es:c.es,sha:c.sha});
export function visualPageTitle(page:VisualMagazinePage,lang:UILang):string{
 return page.kind==='sheet'?(lang==='eu'?'Irudi-fitxa':'Ficha visual'):(lang==='eu'?'Irudi-gurutzegrama':'Crucigrama visual');
}
export function createVisualMagazinePage(cards:readonly VisualCard[],kind:VisualMagazinePage['kind'],seed:string):VisualMagazinePage{
 let chosen:VisualCard[],grid:VisualMagazinePage['grid'];
 if(kind==='crossword'){
  const board=buildVisualCrossword(cards,seed);
  if(!board)throw Error('Ez dago gurutzegramarako nahikoa hitz / No hay suficientes palabras para un crucigrama.');
  chosen=board.entries.map(e=>e.card);grid={rows:board.rows,cols:board.cols,placements:board.entries.map(e=>({id:e.card.id,row:e.row,col:e.col,dir:e.dir,number:e.number}))};
 }else{chosen=sampleVisual(cards,8,seed);if(!chosen.length)throw Error('Ez dago irudi erabilgarririk / No hay imágenes disponibles.');}
 const page:VisualMagazinePage={id:'VIS-'+seed,version:1,kind,terms:chosen.map(snapshot),...(grid?{grid}:{})};
 resolveVisualMagazinePage(page,cards);return page;
}
export function resolveVisualMagazinePage(page:VisualMagazinePage,available:readonly VisualCard[]=staticCards):{cards:VisualCard[];board:VisualCrossword|null}{
 const fail=()=>{throw Error('Irudi-orria ez da baliozkoa edo aldatu egin da / La página visual no es válida o ha cambiado.');};
 if(!page||page.version!==1||typeof page.id!=='string'||!page.id||!['sheet','crossword'].includes(page.kind)||!Array.isArray(page.terms)||page.terms.length<1||page.terms.length>8)fail();
 const source=new Map(available.map(c=>[c.id,c]));
 const cards:VisualCard[]=page.terms.map(t=>{
  const c=source.get(t?.id);if(!c||!c.practice||c.code!==t.code||c.eu!==t.eu||c.es!==t.es||c.sha!==t.sha)throw Error('Irudiaren fitxa aldatu da / La ficha visual ha cambiado o ya no está disponible.');return c;
 });
 for(const [i,c] of cards.entries())if(cards.slice(i+1).some(other=>visualCardsConflict(c,other)))fail();
 if(page.kind==='sheet'){if(page.grid!==undefined)fail();return {cards,board:null};}
 const g=page.grid;if(!g||!Number.isInteger(g.rows)||!Number.isInteger(g.cols)||g.rows<1||g.cols<1||g.rows>15||g.cols>15||!Array.isArray(g.placements)||g.placements.length!==cards.length||cards.length<4||cards.length>5)throw Error('Gurutzegrama baliogabea / Crucigrama visual no válido.');
 const byId=new Map(cards.map(c=>[c.id,c])),seen=new Set<string>();
 const entries=g.placements.map(p=>{
  const card=byId.get(p.id);if(!card||seen.has(p.id)||!Number.isInteger(p.row)||!Number.isInteger(p.col)||p.row<0||p.col<0||!['H','V'].includes(p.dir)||!Number.isInteger(p.number)||p.number<1)throw Error('Kokapen baliogabea / Posición no válida.');
  seen.add(p.id);const word=visualGridWord(card.eu);if(word.length<4||word.length>12)fail();
  if(p.row+(p.dir==='V'?word.length:1)>g.rows||p.col+(p.dir==='H'?word.length:1)>g.cols)fail();
  return {card,word,row:p.row,col:p.col,dir:p.dir,number:p.number};
 });
 const cells=new Map<string,{letter:string;dir:string;ids:string[]}>();
 const edges=new Map(cards.map(c=>[c.id,new Set<string>()]));
 for(const p of entries)for(let i=0;i<p.word.length;i++){
  const k=(p.row+(p.dir==='V'?i:0))+','+(p.col+(p.dir==='H'?i:0)),old=cells.get(k);
  if(old){if(old.dir.includes(p.dir)||old.letter!==p.word[i])fail();for(const id of old.ids){edges.get(id)!.add(p.card.id);edges.get(p.card.id)!.add(id);}old.dir+=p.dir;old.ids.push(p.card.id);}
  else cells.set(k,{letter:p.word[i],dir:p.dir,ids:[p.card.id]});
 }
 const reached=new Set<string>(),stack=[cards[0].id];while(stack.length){const id=stack.pop()!;if(reached.has(id))continue;reached.add(id);stack.push(...edges.get(id)!);}
 if(reached.size!==cards.length)fail();
 return {cards,board:{rows:g.rows,cols:g.cols,entries}};
}
export function validateVisualMagazinePages(pages:VisualMagazinePage[]|undefined,available?:readonly VisualCard[]):void{
 if(pages===undefined)return;
 if(!Array.isArray(pages)||pages.length>24||new Set(pages.map(p=>p?.id)).size!==pages.length)throw Error('Lista de páginas visuales no válida.');
 for(const page of pages)resolveVisualMagazinePage(page,available);
}
