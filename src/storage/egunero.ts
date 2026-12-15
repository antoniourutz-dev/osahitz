import { madridDate } from '../data/activityRecords';

export const EGUNERO_KEY = 'osahitz_egunero_v1:';
export const EGUNERO_ATTEMPTS = 5;
export const EGUNERO_ROUNDS = 4;
export interface EguneroSession {
  date: string;
  challengeId: string;
  scores: number[];
  skipped?:number[];
  reviewing: boolean;
  recap?: {missed?:string[]; prompt:string; answer:string; terms:{code:string; eu:string; es?:string}[]};
  draft?:string;
  guesses: string[];
  hint: boolean;
  crossword: Record<string,string>;
  question: string | null;
  pairs: Record<string,string>;
}
export const newEguneroSession = (date: string, challengeId: string): EguneroSession => ({
  date, challengeId, scores: [], reviewing: false, guesses: [], hint: false, crossword: {}, question: null, pairs: {},
});
const isScore = (n: unknown): n is number => Number.isInteger(n) && Number(n)>=0 && Number(n)<=25;
const strMap = (value:unknown): Record<string,string> => {
  if (!value || typeof value!=='object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([k,v])=>k.length<200&&typeof v==='string'&&v.length<200).slice(0,12));
};
export function parseEguneroSession(raw: unknown, date: string): EguneroSession | null {
  if (!raw || typeof raw!=='object') return null;
  const r=raw as Partial<EguneroSession>;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||r.date!==date||typeof r.challengeId!=='string'||!r.challengeId||r.challengeId.length>64||!Array.isArray(r.scores)||r.scores.length>EGUNERO_ROUNDS||!r.scores.every(isScore))return null;
  const recap=r.scores.length===4 && typeof r.recap?.prompt==='string' && typeof r.recap.answer==='string' && Array.isArray(r.recap.terms)
    ? {...(Array.isArray(r.recap.missed)?{missed:r.recap.missed.filter(k=>typeof k==="string").slice(0,6)}:{}),prompt:r.recap.prompt.slice(0,2000),answer:r.recap.answer.slice(0,4000),
       terms:r.recap.terms.filter(t=>typeof t?.code==='string'&&typeof t.eu==='string').slice(0,6).map(t=>({code:t.code,eu:t.eu,...(typeof t.es==='string'?{es:t.es.slice(0,500)}:{})}))}
    : undefined;
  return {
    ...(!r.scores.length&&typeof r.draft==='string'&&/^[A-Z]{1,5}$/.test(r.draft)?{draft:r.draft}:{}),
    ...(Array.isArray(r.skipped)?{skipped:r.skipped.filter(n=>Number.isInteger(n)&&n>=0&&n<4)}:{}),
    ...(recap?{recap}:{}),
    date,challengeId:r.challengeId,scores:r.scores,reviewing:r.reviewing===true&&r.scores.length>0,
    guesses:Array.isArray(r.guesses)?r.guesses.filter(g=>typeof g==='string'&&/^[A-Z]{5}$/.test(g)).slice(0,EGUNERO_ATTEMPTS):[],
    hint:r.hint===true,crossword:strMap(r.crossword),question:typeof r.question==='string'&&r.question.length<4000?r.question:null,pairs:strMap(r.pairs),
  };
}
export function loadEguneroSession(date = madridDate()): EguneroSession | null {
  try{return parseEguneroSession(JSON.parse(localStorage.getItem(EGUNERO_KEY+date)||'null'),date);}catch{return null;}
}
export function saveEguneroSession(session:EguneroSession): boolean {
  try{localStorage.setItem(EGUNERO_KEY+session.date,JSON.stringify(session));return true;}catch{return false;}
}
export const totalEguneroScore = (s:EguneroSession) => s.scores.reduce((n,score)=>n+score,0);
export function getEguneroStats(date = madridDate()): {streak:number;best:number;completed:number;dates:string[]} {
  try{
    const finished = Object.keys(localStorage).filter(k=>k.startsWith(EGUNERO_KEY))
      .map(k=>loadEguneroSession(k.slice(EGUNERO_KEY.length)))
      .filter((s):s is EguneroSession=>Boolean(s&&s.date<=date&&s.scores.length===EGUNERO_ROUNDS));
    const days=new Set(finished.map(s=>s.date));
    const cursor=new Date(date+'T12:00:00Z');
    if(!days.has(date))cursor.setUTCDate(cursor.getUTCDate()-1);
    let streak=0;
    while(days.has(cursor.toISOString().slice(0,10))){streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}
    return {dates:[...days],streak,best:Math.max(0,...finished.map(totalEguneroScore)),completed:finished.length};
  }catch{return {dates:[],streak:0,best:0,completed:0};}
}
export function scoreEguneroWordle(guesses: string[], word: string, hint: boolean): number {
  const index=guesses.indexOf(word);
  return index<0?0:Math.max(0,25-index*4-(hint ? 3 : 0));
}
export function scoreEguneroPartial(correct: number, total: number): number {
  return total>0?Math.round(25*Math.min(total,Math.max(0,correct))/total):0;
}

export function readEguneroHistory(date=madridDate()){
  const current=loadEguneroSession(date);
  const history=Array.from({length:7},(_,i)=>{
    const day=new Date(Date.parse(date+'T12:00:00Z')-(6-i)*86400000).toISOString().slice(0,10);
    const saved=day===date?current:loadEguneroSession(day);
    return {day,score:saved?.scores.length===EGUNERO_ROUNDS?totalEguneroScore(saved):null};
  });
  return {date,current,history,yesterday:loadEguneroSession(history[5].day),...getEguneroStats(date)};
}

export function practiceDates(played:string[], daily:string[]){
  return [...new Set([...played,...daily])].sort();
}
