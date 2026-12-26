import {studyOptions} from './lexicon/origin';
import {personal} from '../storage/account';
import {filterEligibleEntries} from './oposikAdapter';
import type {CorpusSnapshot,OsasunEntry} from '../types/osasun';
import {addDaysIso} from '../storage/spacedRepetition';
import type {EguneroSession} from '../storage/egunero';
import type {EguneroChallenge} from './egunero';

export const paths=[
  {id:'general',eu:'Orokorra',es:'General',groups:[]},
  {id:'care',eu:'Erizaintza',es:'Enfermería',groups:['cuidados','prevencion']},
  {id:'medicine',eu:'Medikuntza',es:'Medicina',groups:['diagnostico','circulacion']},
  {id:'desk',eu:'Harrera',es:'Recepción',groups:['atencion']},
  {id:'urgent',eu:'Larrialdiak',es:'Urgencias',groups:['respiracion']},
  {id:'pharmacy',eu:'Farmazia',es:'Farmacia',groups:['farmacia']},
  {id:'physical',eu:'Fisioterapia',es:'Fisioterapia',groups:['cuerpo','cuidados']},
];
const key='osahitz_practice_v1';
export type Training={path:string;items:Record<string,{level:number;due:string;errors:number;last:string}>};
export function loadTraining():Training{
  const fallback:Training={path:'general',items:{}};
  try{
    const raw=JSON.parse(personal().getItem(key)||'null');
    if(!raw?.items||typeof raw.items!=='object')return fallback;
    if(paths.some(p=>p.id===raw.path))fallback.path=raw.path;
    for(const [code,item] of Object.entries(raw.items) as [string,Training['items'][string]][]){
      if(item&&[0,1,2,3].includes(item.level)&&Number.isInteger(item.errors)&&typeof item.due==='string'&&typeof item.last==='string')
        fallback.items[code]=item;
    }
  }catch{ /* Local practice can also run without storage. */ }
  return fallback;
}
export function saveTraining(plan:Training){
  try{personal().setItem(key,JSON.stringify(plan));return true;}catch{return false;}
}
export function missedTerms(c:EguneroChallenge,s:EguneroSession){
  const codes:string[]=[];
  if(s.scores[0]===0||s.hint)codes.push(c.wordle.clue.sourceCode);
  for(const entry of c.crossword.entries){
    if(s.scores[1]===0||s.crossword[entry.card.id]!==entry.word)codes.push(entry.card.code);
  }
  for(const img of c.pairs.images){
    if(s.scores[3]===0||s.pairs[img.id]!==img.id)codes.push(img.code);
  }
  for(const term of c.soup.terms){
    if(!s.scores[4]||!s.soup[term.eu.toUpperCase()])codes.push(term.code);
  }
  return [...new Set(codes)];
}
export function reviewItem(plan:Training,code:string,ok:boolean,today:string):Training{
  const prev=plan.items[code];
  // Immediate correction is useful practice. Only independent practice on another day advances.
  const level=ok?Math.min(3,(prev?.level??0)+Number(prev?.last!==today)):0;
  const item={level,errors:(prev?.errors??0)+Number(!ok),last:today,due:addDaysIso(today,[1,1,3,7][level])};
  return {...plan,items:{...plan.items,[code]:item}};
}
export function practiceEligible(e:OsasunEntry){
  return !e.metadata?.referenceOnly&&!!e.lemma_eu.trim()&&!!e.definition_eu.trim()&&!!e.meaning_es.trim()&&!['blocked','archived','draft','rejected'].includes(e.editorial_state);
}
export function buildPractice(corpus:CorpusSnapshot,plan:Training,today:string,misses:string[]=[],exclude:string[]=[]){
  const path=paths.find(p=>p.id===plan.path)??paths[0];
  const options={...studyOptions(corpus),excludedCodes:exclude};
  const all=filterEligibleEntries(corpus,options).entries.filter(practiceEligible);
  const selected=path.groups.length?filterEligibleEntries(corpus,{...options,selectedGroupIds:path.groups}).entries.filter(practiceEligible):all;
  const byCode=new Map(all.map(e=>[e.code,e]));
  const due=Object.entries(plan.items).filter(([,v])=>v.due<=today)
    .sort(([,a],[,b])=>a.due.localeCompare(b.due)||b.errors-a.errors).map(([code])=>code);
  const todayErrors=[...new Set(misses)].filter(k=>plan.items[k]?.last!==today&&byCode.has(k));
  const pending=[...new Set([...todayErrors,...due])].filter(code=>byCode.has(code));
  const fresh=selected.filter(e=>!plan.items[e.code]&&!pending.includes(e.code)&&!e.metadata?.contextSense);
  // Interleave terminology and use in context, even with a large supplement.
  if(studyOptions(corpus).study){
    const words=fresh.filter(e=>!e.metadata?.expression);
    const phrases=fresh.filter(e=>e.metadata?.expression);
    fresh.length=0;
    for(let i=0;i<Math.max(words.length,phrases.length);i++){
      if(words[i])fresh.push(words[i]);
      if(phrases[i])fresh.push(phrases[i]);
    }
  }
  const start=fresh.length?Math.floor(Date.parse(today+'T12:00:00Z')/86400000)%fresh.length:0;
  const codes=[...pending,...fresh.slice(start).map(e=>e.code),...fresh.slice(0,start).map(e=>e.code)].slice(0,5);
  return {todayErrors:todayErrors.map(k=>byCode.get(k)!),pending:pending.length,entries:codes.map(code=>byCode.get(code)!),path};
}
export function sameTerm(input:string,lemma:string){
  const clean=(s:string)=>s.normalize('NFC').trim().toLocaleLowerCase('eu').replace(/[‐‑–]/g,'-').replace(/\s+/g,' ');
  return clean(input)===clean(lemma);
}

export function queueMissed(codes:string[],date:string){
  const plan=loadTraining();
  for(const code of codes){
    const prev=plan.items[code];
    plan.items[code]={last:'',due:date,level:0,errors:(prev?.errors??0)+1};
  }
  return !codes.length||saveTraining(plan);
}

export type PracticeTerm = Pick<OsasunEntry,'code'|'lemma_eu'|'meaning_es'|'definition_eu'>;

// Visual rounds can use the built-in illustration set in the offline demo.
// Never let a cached answer override the current editorial rules in a live corpus.
export function dailyReviewTerms(corpus:CorpusSnapshot,recap:EguneroSession['recap'],plan:Training,
  today:string,excluded:string[],eligible:PracticeTerm[]):PracticeTerm[] {
  const available=new Map(eligible.map(term=>[term.code,term]));
  const known=new Set(corpus.entries.map(term=>term.code));
  return [...new Set(recap?.missed)].flatMap(code=>{
    if(excluded.includes(code)||plan.items[code]?.last===today)return [];
    const entry=available.get(code);
    if(entry)return [entry];
    const term=recap?.terms.find(t=>t.code===code);
    return corpus.sourceMode==='demo'&&!known.has(code)&&term?.es&&term.eu
      ?[{code,lemma_eu:term.eu,meaning_es:term.es,definition_eu:''}]:[];
  });
}

export function reviewSelection(corpus:CorpusSnapshot,codes:string[],excludedCodes:string[]) {
  if(!codes.length)return [];
  const {entries}=filterEligibleEntries(corpus,{...studyOptions(corpus),excludedCodes,
    includedCodes:codes,restrictToIncludedCodes:true});
  const byCode=new Map(entries.filter(practiceEligible).map(e=>[e.code,e]));
  return [...new Set(codes)].flatMap(code=>byCode.get(code)??[]);
}
