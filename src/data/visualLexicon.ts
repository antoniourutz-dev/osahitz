import type { CorpusSnapshot } from '../types/osasun';
import { createSeededRng, shuffleDeterministic } from '../engines/prng';
import { matchesLexikoPattern } from './lexikoCore';
import { VISUAL_PILOT, type VisualGroup, type VisualRecord } from './visualPilot';

export const VISUAL_GROUPS: {id: VisualGroup; eu:string; es:string}[] = [
  {id:'anatomy',eu:'Gorputza',es:'Anatomía'},
  {id:'equipment',eu:'Tresneria',es:'Instrumental'},
  {id:'care',eu:'Zainketak',es:'Cuidados y protección'},
  {id:'people',eu:'Pertsonak eta lekuak',es:'Personas y lugares'},
  {id:'pediatrics',eu:'Pediatria eta emagintza',es:'Pediatría y obstetricia'},
  {id:'symptoms',eu:'Sintomak eta gaixotasunak',es:'Síntomas y enfermedades'},
  {id:'services',eu:'Zerbitzuak',es:'Servicios y especialidades'},
  {id:'medication',eu:'Sendagaiak eta elikadura',es:'Medicamentos y nutrición'},
  {id:'diagnosis',eu:'Probak eta diagnostikoa',es:'Pruebas y diagnóstico'},
];
export interface VisualCard extends VisualRecord { accepted: string[]; }
export const visualNormalize = (s:string) => s.normalize('NFC').trim().toLocaleLowerCase('eu').replace(/[‐‑‒–—]/g,'-').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ');
// If connected, use only unchanged published, unblocked lexical records. Demo mode is a labelled frozen pilot.
export function visualCards(corpus: CorpusSnapshot): VisualCard[] {
  const live = corpus.sourceMode === 'oposik';
  const byCode = new Map(corpus.entries.filter(e=>e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state)).map(e=>[e.code,e]));
  return VISUAL_PILOT.flatMap(r=>{
    const current=byCode.get(r.code);
    if(live&&(!current||visualNormalize(current.lemma_eu)!==visualNormalize(r.eu)||visualNormalize(current.meaning_es)!==visualNormalize(r.es)))return [];
    const alternatives=r.alternatives.filter(a=>!live||Boolean(byCode.get(a.code)&&a.answers.some(f=>visualNormalize(f)===visualNormalize(byCode.get(a.code)!.lemma_eu))));
    return [{...r,alternatives,accepted:[...new Set([r.eu,...r.answers,...alternatives.flatMap(a=>a.answers)])]}];
  });
}
export function acceptsVisualAnswer(card:VisualCard, answer:string):boolean{
  const v=visualNormalize(answer);
  return Boolean(v)&&card.accepted.some(a=>visualNormalize(a)===v);
}
export function searchVisualCards(cards:readonly VisualCard[],query:string,group:VisualGroup|'all'):VisualCard[]{
  const norm=(s:string)=>visualNormalize(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const q=norm(query),exact=q.length>1&&q.startsWith('"')&&q.endsWith('"');
  return cards.filter(c=>(group==='all'||c.group===group)&&(!q||[c.eu,c.es,...c.accepted].some(s=>exact?norm(s)===q.slice(1,-1):/[*?]/.test(q)?matchesLexikoPattern(s,q):norm(s).includes(q))));
}
export function practiceVisualCards(cards:readonly VisualCard[]):VisualCard[]{return cards.filter(c=>c.practice);}
export function visualCardsConflict(a:VisualCard,b:VisualCard):boolean{
  return a.code===b.code||Boolean(a.family&&a.family===b.family)||a.accepted.some(x=>b.accepted.some(y=>visualNormalize(x)===visualNormalize(y)));
}
export function sampleVisual(cards:readonly VisualCard[],count:number,seed:string):VisualCard[]{
  const result:VisualCard[]=[];
  for(const card of shuffleDeterministic(practiceVisualCards(cards),createSeededRng(seed))){
    if(result.length>=count)break;
    if(!result.some(other=>visualCardsConflict(other,card)))result.push(card);
  }
  return result;
}
export interface VisualPairRound { images:VisualCard[]; words:VisualCard[]; }
export function visualPairs(cards:readonly VisualCard[],seed:string,count=6):VisualPairRound{
  const images=sampleVisual(cards,count,seed);
  return {images,words:shuffleDeterministic(images,createSeededRng(seed+':words'))};
}
export function visualGridWord(value:string):string{
  return /^[\p{L}]+$/u.test(value)?value.normalize('NFC').toLocaleUpperCase('eu'):'';
}
export interface VisualCrosswordEntry {card:VisualCard;word:string;row:number;col:number;dir:'H'|'V';number:number}
export interface VisualCrossword {rows:number;cols:number;entries:VisualCrosswordEntry[]}
type Place=Omit<VisualCrosswordEntry,'number'>;
type Cell={letter:string;dirs:Set<'H'|'V'>};
const key=(r:number,c:number)=>r+','+c;
function at(p:Place,i:number){return {r:p.row+(p.dir==='V'?i:0),c:p.col+(p.dir==='H'?i:0)};}
function construct(cards:VisualCard[],seed:string,target:number):Place[]{
  const rng=createSeededRng(seed), candidates=sampleVisual(cards,cards.length,seed).map(card=>({card,word:visualGridWord(card.eu)})).filter(x=>x.word.length>=4&&x.word.length<=12);
  const seen=new Set<string>(), unique=candidates.filter(x=>!seen.has(x.word)&&Boolean(seen.add(x.word)));
  if(!unique.length)return [];
  const first=unique[0], placed:Place[]=[{...first,row:0,col:0,dir:'H'}],cells=new Map<string,Cell>();
  function add(p:Place){for(let i=0;i<p.word.length;i++){const {r,c}=at(p,i),k=key(r,c),old=cells.get(k);if(old)old.dirs.add(p.dir);else cells.set(k,{letter:p.word[i],dirs:new Set([p.dir])});}}
  add(placed[0]);
  const remaining=unique.slice(1);
  while(placed.length<target){
    let best:Place|null=null,bestScore=-Infinity;
    for(const x of remaining){
      for(const [k,cell] of cells){
        const [r,c]=k.split(',').map(Number);
        for(let i=0;i<x.word.length;i++){
          if(x.word[i]!==cell.letter)continue;
          for(const dir of ['H','V'] as const){
            if(cell.dirs.has(dir))continue;
            const p:Place={...x,row:r-(dir==='V'?i:0),col:c-(dir==='H'?i:0),dir};
            const before=at(p,-1),after=at(p,p.word.length);
            if(cells.has(key(before.r,before.c))||cells.has(key(after.r,after.c)))continue;
            let good=true,cross=0;
            const coords=[...cells.keys()].map(k=>k.split(',').map(Number));
            for(let j=0;j<p.word.length;j++){
              const {r:rr,c:cc}=at(p,j),hit=cells.get(key(rr,cc));coords.push([rr,cc]);
              if(hit){if(hit.letter!==p.word[j]||hit.dirs.has(dir)){good=false;break;}cross++;}
              else if(dir==='H'?(cells.has(key(rr-1,cc))||cells.has(key(rr+1,cc))):(cells.has(key(rr,cc-1))||cells.has(key(rr,cc+1)))){good=false;break;}
            }
            if(!good||!cross)continue;
            const rows=coords.map(a=>a[0]),cols=coords.map(a=>a[1]),h=Math.max(...rows)-Math.min(...rows)+1,w=Math.max(...cols)-Math.min(...cols)+1;
            if(h>15||w>15)continue;
            const score=cross*10-(w*h)*0.07+rng()*0.5;
            if(score>bestScore){best=p;bestScore=score;}
          }
        }
      }
    }
    if(!best)break;
    placed.push(best);add(best);
    remaining.splice(remaining.findIndex(x=>x.card.id===best!.card.id),1);
  }
  return placed;
}
export function buildVisualCrossword(cards:readonly VisualCard[],seed:string,target=5):VisualCrossword|null{
  let best:Place[]=[];
  for(let n=0;n<16;n++){const result=construct([...cards],seed+':'+n,target);if(result.length>best.length)best=result;if(best.length>=target)break;}
  if(best.length<4)return null;
  const minR=Math.min(...best.map(p=>p.row)),minC=Math.min(...best.map(p=>p.col));
  const entries=best.map(p=>({...p,row:p.row-minR,col:p.col-minC,number:0})).sort((a,b)=>a.row-b.row||a.col-b.col);
  let num=0,last='';for(const e of entries){const k=key(e.row,e.col);if(k!==last){num++;last=k;}e.number=num;}
  const rows=Math.max(...entries.map(p=>p.row+(p.dir==='V'?p.word.length:1))),cols=Math.max(...entries.map(p=>p.col+(p.dir==='H'?p.word.length:1)));
  return {rows,cols,entries};
}
export function crosswordCells(board:VisualCrossword,answers:Record<string,string>,solution=false){
  const cells=new Map<string,{letter:string;number?:number;conflict:boolean;answer:string}>();
  for(const p of board.entries){
    const value=solution?p.word:answers[p.card.id]?.toLocaleUpperCase('eu')||'';
    for(let i=0;i<p.word.length;i++){
      const {r,c}=at(p,i),k=key(r,c),old=cells.get(k),letter=value[i]||'';
      const conflict=Boolean(old?.conflict||(old?.letter&&letter&&old.letter!==letter));
      cells.set(k,{letter:old?.letter||letter,number:i===0?p.number:old?.number,conflict,answer:p.word[i]});
    }
  }
  return cells;
}
export const newVisualSeed=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
