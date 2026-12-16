import {personal} from '../storage/account';
export interface KorapiloRecord { id:string; seconds:number; hints:number; score:number; }
const KEY='osahitz_korapilo_records_v1';
export function readKorapiloRecords():KorapiloRecord[]{
  try{
    if(typeof window==='undefined')return [];
    const data:unknown=JSON.parse(personal().getItem(KEY)||'[]');
    return Array.isArray(data)?data.filter((r):r is KorapiloRecord=>r&&typeof r.id==='string'&&[r.seconds,r.hints,r.score].every(n=>Number.isSafeInteger(n)&&n>=0)&&r.score===r.seconds+r.hints*30).slice(0,30):[];
  }catch{return [];}
}
export function recordKorapilo(id:string,seconds:number,hints:number):KorapiloRecord[]{
  const record={id,seconds,hints,score:seconds+hints*30};
  const old=readKorapiloRecords();const previous=old.find(r=>r.id===id);
  const rows=[...old.filter(r=>r.id!==id),previous&&previous.score<record.score?previous:record].sort((a,b)=>a.score-b.score||a.id.localeCompare(b.id)).slice(0,30);
  if(typeof window!=='undefined'){try{personal().setItem(KEY,JSON.stringify(rows));}catch{/* storage optional */}}return rows;
}
