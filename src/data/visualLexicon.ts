import type { CorpusSnapshot } from '../types/osasun';
import { createSeededRng, shuffleDeterministic } from '../engines/prng';
import { matchesLexikoPattern } from './lexikoCore';
import { VISUAL_PILOT, type VisualGroup, type VisualRecord } from './visualPilot';
import { SERVIER_ASSETS } from './servierAssets';
import { SERVIER_DRIVE_ASSETS, SERVIER_DRIVE_STANDALONE } from './servierDriveAssets';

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
export interface VisualCard extends VisualRecord { accepted: string[]; sourcePage?:string; definitionEu?:string; }
export type VisualSource='musai'|'mixed'|'healthicons'|'servier';
export const VISUAL_SOURCES: {id:VisualSource;eu:string;es:string}[]=[
 {id:'mixed',eu:'Bi bildumak',es:'Ambas colecciones'},
 {id:'healthicons',eu:'Health Icons · piktogramak',es:'Health Icons · pictogramas'},
 {id:'servier',eu:'Servier · ilustrazioak',es:'Servier · ilustraciones'},
];
export const isServier=(c:{id:string})=>c.id.startsWith('servier:');
export const isServierDrive=(c:{id:string})=>c.id.startsWith('servier:drive-');
const annotatedIds=new Set(SERVIER_DRIVE_STANDALONE.filter(a=>a.annotation).map(a=>a.id));
export const isAnnotatedVisual=(c:{id:string})=>annotatedIds.has(c.id);
export function visualSourceOptions(cards:readonly VisualCard[]){
 return VISUAL_SOURCES.filter(s=>s.id!=='servier'||cards.some(isServier));
}
export function selectVisualSource(cards:readonly VisualCard[],source:VisualSource):VisualCard[]{
 const originals=cards.filter(c=>!isServier(c)),variants=cards.filter(isServier);
 if(source==='healthicons')return originals;
 if(source==='servier')return variants;
 const byCode=new Map(variants.map(c=>[c.code,c]));
 const represented=new Set(originals.map(c=>c.code));
 return [...originals.map(c=>byCode.get(c.code)||c),...variants.filter(c=>!represented.has(c.code))];
}
/** Rotate verified alternative representations in mixed online practice. */
export function selectVisualPracticeSource(cards:readonly VisualCard[],source:VisualSource,seed:string):VisualCard[]{
  if(source!=='mixed')return selectVisualSource(cards,source);
  const variants=new Map(cards.filter(isServier).map(c=>[c.code,c]));
  const originals=cards.filter(c=>!isServier(c)),represented=new Set(originals.map(c=>c.code));
  return [...originals.map(card=>{
    const alt=variants.get(card.code);
    return alt&&createSeededRng(seed+':image:'+card.code)()>=0.5?alt:card;
  }),...Array.from(variants.values()).filter(c=>!represented.has(c.code))];
}
export function withServierVariants(cards:readonly VisualCard[]):VisualCard[]{
 const originals=cards.filter(c=>!isServier(c)),base=new Map(originals.map(c=>[c.id,c]));
 const variants=[...SERVIER_ASSETS,...SERVIER_DRIVE_ASSETS].flatMap(a=>{const c=base.get(a.baseId);return c?[{...c,id:a.id,src:a.src,sha:a.sha,sourceTitle:a.title,sourcePage:a.page}]:[];});
 const standalone=cards.filter(c=>SERVIER_DRIVE_STANDALONE.some(a=>a.id===c.id));
 return [...originals,...variants,...standalone];
}
// Credits always describe the actual resources used, including paper/export copies.
export function visualCredits(cards:readonly {id:string}[],converted=false):string[]{
 const lines:string[]=[];
 if(cards.some(c=>!isServier(c)))lines.push('Health Icons (healthicons.org) · CC0 1.0');
 if(cards.some(isServier)){
  lines.push('Servier Medical Art (https://smart.servier.com/)');
  lines.push('CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/');
  if(cards.some(isServierDrive))lines.push('Selected figures isolated and rasterized from SMART PowerPoint; slide headings/margins omitted; resized; palette reduced on selected figures.');
  if(cards.some(isAnnotatedVisual))lines.push('Selected anatomical details cropped and marked with pointers or outlines by OsaHitz.');
  if(converted)lines.push('Image(s) resized for print; grayscale if selected.');
 }
 return lines;
}
export const visualNormalize = (s:string) => s.normalize('NFC').trim().toLocaleLowerCase('eu').replace(/[‐‑‒–—]/g,'-').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ');
// If connected, use only unchanged published, unblocked lexical records. Demo mode is a labelled frozen pilot.
export function visualCards(corpus: CorpusSnapshot,source:VisualSource|'all'='healthicons'): VisualCard[] {
  const live = corpus.sourceMode === 'oposik';
  const byCode = new Map(corpus.entries.filter(e=>e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state)).map(e=>[e.code,e]));
  const buildCard=(r:VisualRecord,sourcePage?:string):VisualCard[]=>{
    const current=byCode.get(r.code);
    const matchesEntry=current&&visualNormalize(current.lemma_eu)===visualNormalize(r.eu)&&visualNormalize(current.meaning_es)===visualNormalize(r.es);
    if(live&&!matchesEntry)return [];
    const alternatives=r.alternatives.filter(a=>!live||Boolean(byCode.get(a.code)&&a.answers.some(f=>visualNormalize(f)===visualNormalize(byCode.get(a.code)!.lemma_eu))));
    return [{...r,alternatives,sourcePage,definitionEu:matchesEntry?current.definition_eu.trim():undefined,accepted:[...new Set([r.eu,...r.answers,...alternatives.flatMap(a=>a.answers)])]}];
  };
  const originals=VISUAL_PILOT.flatMap(r=>buildCard(r));
  if(source==='healthicons')return originals;
  const standalone=SERVIER_DRIVE_STANDALONE.flatMap(r=>buildCard(r,r.page));
  const all=withServierVariants([...originals,...standalone]);return source==='all'?all:selectVisualSource(all,source);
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
// The generic bone clue must not compete with the newly illustrated specific bones.
// Restrict this guard to new codes so older saved pages remain valid.
const SPECIFIC_BONE_CODES=new Set(['OS-G14-522925A0EB4D87B340','OS-EMG26-F9C332C556F47007','OS-G14-D572166907E81EC4EA','OS-G14-580308A720F07B0661','OS-G14-1E34C70D7C5E03E96F','OS-G14-BE6EE6C2B4859B223A','OS-G14-83968745854A55C5FF','OS-G14-A02AF15CC4FC03B492']);
export function visualCardsConflict(a:VisualCard,b:VisualCard):boolean{
  const genericBoneConflict=(a.code==='OS-C083'&&SPECIFIC_BONE_CODES.has(b.code))||(b.code==='OS-C083'&&SPECIFIC_BONE_CODES.has(a.code));
  return genericBoneConflict||a.code===b.code||Boolean(a.family&&a.family===b.family)||a.accepted.some(x=>b.accepted.some(y=>visualNormalize(x)===visualNormalize(y)));
}
export function sampleVisual(cards:readonly VisualCard[],count:number,seed:string):VisualCard[]{
  const result:VisualCard[]=[];
  for(const card of shuffleDeterministic(practiceVisualCards(cards),createSeededRng(seed))){
    if(result.length>=count)break;
    if(!result.some(other=>visualCardsConflict(other,card)))result.push(card);
  }
  return result;
}
/** Prefer plausible distractors from the same category, but never aliases,
 * alternate illustrations of the same term, or contextual-only images. */
export function visualChoices(cards:readonly VisualCard[],correct:VisualCard,seed:string,count=4):VisualCard[]{
  const rng=createSeededRng(seed);
  const eligible=shuffleDeterministic(practiceVisualCards(cards),rng);
  const ordered=[...eligible.filter(c=>c.group===correct.group),...eligible.filter(c=>c.group!==correct.group)];
  const chosen=[correct];
  for(const candidate of ordered){
    if(chosen.length>=Math.max(1,count))break;
    if(!chosen.some(other=>visualCardsConflict(other,candidate)))chosen.push(candidate);
  }
  return shuffleDeterministic(chosen,rng);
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
    const horizontal=placed.filter(p=>p.dir==='H').length;
    const vertical=placed.length-horizontal;
    let best:Place|null=null,bestScore=-Infinity;
    for(const x of remaining){
      for(const [k,cell] of cells){
        const [r,c]=k.split(',').map(Number);
        for(let i=0;i<x.word.length;i++){
          if(x.word[i]!==cell.letter)continue;
          for(const dir of ['H','V'] as const){
            if(cell.dirs.has(dir))continue;
            if(target===4&&(dir==='H'?horizontal:vertical)>=2)continue;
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
export function buildVisualCrossword(cards:readonly VisualCard[],seed:string,target=4):VisualCrossword|null{
  let best:Place[]=[];
  for(let n=0;n<16;n++){const result=construct([...cards],seed+':'+n,target);if(result.length>best.length)best=result;if(best.length>=target)break;}
  if(best.length<Math.min(4,Math.max(2,target)) || (target===5&&best.length!==5))return null;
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

/** Recent words are ordered newest first. Relax the oldest exclusions only if
 * a small category cannot give us enough intersecting words. */
export function freshCrossword(cards:readonly VisualCard[],seed:string,recent:string[],target=4){
  const words=[...new Set(recent)];
  const eligible=cards.filter(c=>{const n=visualGridWord(c.eu).length;return n>=4&&n<=12;});
  let best:VisualCrossword|null=null;
  for(let n=Math.min(words.length,eligible.length);n>=0;n--){
    const avoid=new Set(words.slice(0,n));
    const pool=eligible.filter(c=>!c.accepted.some(a=>avoid.has(visualGridWord(a))));
    if(pool.length<target&&n)continue;
    const board=buildVisualCrossword(pool,seed,target);
    if(board&&(!best||board.entries.length>best.entries.length))best=board;
    if(best?.entries.length===target)break;
  }
  return best;
}
