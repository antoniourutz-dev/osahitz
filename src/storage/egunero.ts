import {personal} from '../storage/account';
import { madridDate } from '../data/activityRecords';

export const EGUNERO_KEY = 'osahitz_egunero_v1:';
export const EGUNERO_ATTEMPTS = 5;
export const EGUNERO_ROUNDS = 5;
export const EGUNERO_POINTS = 20;
export const roundLabels=(session?:Pick<EguneroSession,'version'>|null)=>session?.version===1?
  ['Hitza','Gurutzea','Kontsulta','Bikoteak']:['Hitza','Gurutzea','Hieroglifoa','Bikoteak','Letra-zopa'];
export const roundLimit=(session?:Pick<EguneroSession,'version'>|null)=>session?.version===1?25:EGUNERO_POINTS;
export function isFinished(s?:EguneroSession|null):s is EguneroSession & {scores:number[] & {length:4|5}}{
  return !!s && s.scores.length===(s.version===1?4:EGUNERO_ROUNDS);
}
export interface EguneroSession {
  date: string;
  challengeId: string;
  scores: number[];
  startedAt?:number; // Offline demo only. Online clocks belong to the server.
  testRevision?:number;
  pauseMs?:number;
  elapsedSeconds?:number;
  finalScore?:number;
  skipped?:number[];
  reviewing: boolean;
  recap?: {corrections?:{round:number;answer:string;attempt:string;clue:string}[];missed?:string[]; prompt:string; answer:string; terms:{code:string; eu:string; es?:string}[]};
  draft?:string;
  guesses: string[];
  hint: boolean;
  crossword: Record<string,string>;
  version: 1|2;
  question: string | null; // Only used to resubmit a saved, pre-upgrade score.
  rebus: string[];
  rebusHint:boolean;
  soup: Record<string,string>;
  rebusDraft?:string;
  pairs: Record<string,string>;
}
export const newEguneroSession = (date: string, challengeId: string): EguneroSession => ({
  date, challengeId, version:2, rebus:[], rebusHint:false, soup:{}, scores: [], reviewing: false, guesses: [], hint: false, crossword: {}, question: null, pairs: {},
});
const isScore = (n: unknown): n is number => Number.isInteger(n) && Number(n)>=0 && Number(n)<=25;
const strMap = (value:unknown): Record<string,string> => {
  if (!value || typeof value!=='object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([k,v])=>k.length<200&&typeof v==='string'&&v.length<200).slice(0,12));
};
export function parseEguneroSession(raw: unknown, date: string): EguneroSession | null {
  if (!raw || typeof raw!=='object') return null;
  const r=raw as Partial<EguneroSession>;
  if(r.version!==undefined&&r.version!==1&&r.version!==2)return null;
  const version=r.version??1;
  const count=version===1?4:EGUNERO_ROUNDS;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||r.date!==date||typeof r.challengeId!=='string'||!r.challengeId||r.challengeId.length>64||!Array.isArray(r.scores)||r.scores.length>count||!r.scores.every(x=>isScore(x)&&x<=roundLimit({version})))return null;
  const recap=r.scores.length===count && typeof r.recap?.prompt==='string' && typeof r.recap.answer==='string' && Array.isArray(r.recap.terms)
    ? {...(Array.isArray(r.recap.corrections)?{corrections:r.recap.corrections.filter(x=>x&&Number.isInteger(x.round)&&x.round>=0&&x.round<count&&[x.answer,x.attempt,x.clue].every(v=>typeof v==='string'&&v.length<=2000)).slice(0,10)}:{}),
       ...(Array.isArray(r.recap.missed)?{missed:r.recap.missed.filter(k=>typeof k==="string").slice(0,9)}:{}),prompt:r.recap.prompt.slice(0,2000),answer:r.recap.answer.slice(0,4000),
       terms:r.recap.terms.filter(t=>typeof t?.code==='string'&&typeof t.eu==='string').slice(0,9).map(t=>({code:t.code,eu:t.eu,...(typeof t.es==='string'?{es:t.es.slice(0,500)}:{})}))}
    : undefined;
  return {
    ...(!r.scores.length&&typeof r.draft==='string'&&/^[A-Z]{1,5}$/.test(r.draft)?{draft:r.draft}:{}),
    ...(Array.isArray(r.skipped)?{skipped:r.skipped.filter(n=>Number.isInteger(n)&&n>=0&&n<count)}:{}),
    ...(recap?{recap}:{}),
    ...(Number.isSafeInteger(r.pauseMs)&&Number(r.pauseMs)>0&&r.scores.length>0&&r.scores.length<count?{pauseMs:r.pauseMs}:{}),
    ...(Number.isSafeInteger(r.testRevision)&&Number(r.testRevision)>=0?{testRevision:r.testRevision}:{}),
    ...(version===2&&r.scores.length<count&&Number.isSafeInteger(r.startedAt)&&Number(r.startedAt)>0?{startedAt:r.startedAt}:{}),
    ...(version===2&&r.scores.length===count&&Number.isSafeInteger(r.elapsedSeconds)&&Number(r.elapsedSeconds)>=0&&Number(r.elapsedSeconds)<=90000?
      {elapsedSeconds:r.elapsedSeconds,...(r.finalScore===timedScore(r.scores,Number(r.elapsedSeconds)).total?{finalScore:r.finalScore}:{})}:{}),
    version, rebusHint:r.rebusHint===true,soup:strMap(r.soup),
    rebus:Array.isArray(r.rebus)?r.rebus.filter(w=>typeof w==='string'&&w.trim()&&w.length<=80).slice(0,3):[],
    ...(r.scores.length===2&&typeof r.rebusDraft==='string'?{rebusDraft:r.rebusDraft.slice(0,80)}:{}),
    date,challengeId:r.challengeId,scores:r.scores,reviewing:r.reviewing===true&&r.scores.length>0,
    guesses:Array.isArray(r.guesses)?r.guesses.filter(g=>typeof g==='string'&&/^[A-Z]{5}$/.test(g)).slice(0,EGUNERO_ATTEMPTS):[],
    hint:r.hint===true,crossword:strMap(r.crossword),question:typeof r.question==='string'&&r.question.length<4000?r.question:null,pairs:strMap(r.pairs),
  };
}
export function loadEguneroSession(date = madridDate()): EguneroSession | null {
  try{return parseEguneroSession(JSON.parse(personal().getItem(EGUNERO_KEY+date)||'null'),date);}catch{return null;}
}
export function saveEguneroSession(session:EguneroSession): boolean {
  try{personal().setItem(EGUNERO_KEY+session.date,JSON.stringify(session));return true;}catch{return false;}
}
// Match daily_time.sql. Score the answers first, then weight speed by accuracy.
export function timedScore(scores:number[],seconds?:number){
  const raw=scores.reduce((n,v)=>n+v,0);
  if(seconds===undefined)return {accuracy:raw,speed:0,total:raw};
  const accuracy=Math.round(raw*9/10);
  const speed=Math.round((raw-accuracy)*Math.min(480,Math.max(0,600-seconds))/480);
  return {accuracy,speed,total:accuracy+speed};
}
export function timeLabel(seconds:number){
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export const totalEguneroScore = (s:EguneroSession) => s.finalScore??timedScore(s.scores,s.elapsedSeconds).total;
export function getEguneroStats(date = madridDate()): {streak:number;best:number;completed:number;dates:string[]} {
  try{
    const finished = Object.keys(personal()).filter(k=>k.startsWith(EGUNERO_KEY))
      .map(k=>loadEguneroSession(k.slice(EGUNERO_KEY.length)))
      .filter((s):s is EguneroSession=>Boolean(s&&s.date<=date&&isFinished(s)));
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
  return index<0?0:Math.max(0,EGUNERO_POINTS-index*3-(hint ? 3 : 0));
}
export function scoreEguneroPartial(correct: number, total: number): number {
  return total>0?Math.round(EGUNERO_POINTS*Math.min(total,Math.max(0,correct))/total):0;
}

export function readEguneroHistory(date=madridDate()){
  const current=loadEguneroSession(date);
  const history=Array.from({length:7},(_,i)=>{
    const day=new Date(Date.parse(date+'T12:00:00Z')-(6-i)*86400000).toISOString().slice(0,10);
    const saved=day===date?current:loadEguneroSession(day);
    return {day,score:isFinished(saved)?totalEguneroScore(saved):null};
  });
  return {date,current,history,yesterday:loadEguneroSession(history[5].day),...getEguneroStats(date)};
}

export function practiceDates(played:string[], daily:string[]){
  return [...new Set([...played,...daily])].sort();
}

export function scoreRebus(attempts:number,hint:boolean){
  return attempts>0&&attempts<=3?EGUNERO_POINTS-4*(attempts-1)-(hint?3:0):0;
}
