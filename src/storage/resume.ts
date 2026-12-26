import {expiredEmpty,untouched} from './untouched';
import {club,demo} from '../data/clubApi';

export const games={
  gurutzegrama:'Gurutzegrama',hitz_loturak:'Hitz loturak',osasun_roskoa:'Osasun Erroska',
  kontsulta:'Kontsulta · Ariketak',stories:'Kontsulta',marathon:'Maratoia',word:'Hitz ezkutua',
  soup:'Letra-zopa',rebus:'Hieroglifoak',signs:'Ondo idatzita?',identify:'Irudia eta hitza',
  pairs:'Irudi-bikoteak',crossword:'Irudi-gurutzegrama',atlas:'Anatomia-atlasa',daily:'Eguneko erronka',training:'Entrenamendua',review:'Zure hitzak',lexical:'Hiztegiko praktika',recap:'Gaurko errepasoa'
} as const;
export type Slot=keyof typeof games;
const keys=Object.keys(games) as Slot[];
type RecordData={data:string|null;version:string|null;at:number};
type Local=RecordData&{base:string|null;sent?:string;dirty:boolean};
type Server={slots:Partial<Record<Slot,RecordData>>};
const records=new Map<Slot,Local>();
const conflicts=new Map<Slot,RecordData>();
let alias='',prefix='',remote=false,failed=false,storageIssue=false,expired=false;
let replacing:Slot|undefined;
let writing:Promise<void>|undefined,pulling:Promise<void>|undefined;
let timer=0,delay=1500,revision=0,needsRead=false;
const listeners=new Set<()=>void>();
export const subscribeSaves=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};};
export const saveRevision=()=>revision;
const notify=()=>{revision++;for(const f of listeners)f();};
export function saveStatus(){
  return {failed,storageIssue,remote,expired,conflict:conflicts.keys().next().value,
    pending:[...records.values()].some(e=>e.dirty)};
}
function disk(k:Slot,value:Local){
  // The account is authoritative. Only unacknowledged edits need a local outbox.
  try{
    if(!remote||value.dirty)localStorage.setItem(prefix+k,JSON.stringify(value));
    else{
      const cached=JSON.parse(localStorage.getItem(prefix+k)||'null');
      if(cached?.version===value.version)localStorage.removeItem(prefix+k);
    }
  }catch{if(value.dirty||!remote)storageIssue=true;}
}
function newVersion(){
  if(crypto.randomUUID)return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  return Array.from(bytes,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
}
function queue(ms=500){
  if(!remote||timer)return;
  timer=window.setTimeout(()=>{timer=0;void flushSaves().catch(()=>{});},ms);
}
export const savesEnabled=()=>!!alias;
export function readSave<T>(k:Slot):T|undefined{
  const row=records.get(k);
  const data=row?.data;
  if(!row||!data||expiredEmpty(k,data,row.at))return;
  try{return JSON.parse(data) as T;}catch{return;}
}
export function listedSaves(){
  return keys.filter(k=>{const row=records.get(k);return row?.data&&!expiredEmpty(k,row.data,row.at);}).sort((a,b)=>records.get(b)!.at-records.get(a)!.at);
}
export function savePoint(k:Slot,value:object|null){
  if(!alias||replacing===k)return;
  const old=records.get(k);
  if(value&&untouched(k,value)){
    // Opening a board and clock ticks alone must not create checkpoints,
    // refresh their age or overwrite a different round on another device.
    if(!old?.data)return;
    try{
      const prior=JSON.parse(old.data);
      if(untouched(k,prior))return;
      if(prior.draft?.gameId&&prior.draft.gameId!==(value as {draft?:{gameId?:string}}).draft?.gameId)return;
      // Preserve the fact that play started if an input was cleared.
      value={...value,played:true};
    }catch{return;}
  }
  const data=value===null?null:JSON.stringify(value);
  if(data===(old?.data??null))return;
  const row:Local={data,version:newVersion(),base:old?.dirty?old.base:old?.version??null,
    sent:old?.sent,dirty:remote,at:Date.now()};
  records.set(k,row);
  disk(k,row);
  notify();
  queue();
}
const clean=(value:RecordData):Local=>({...value,dirty:false,base:value.version});
async function push(){
  for(const [k,row] of [...records]){
    if(!row.dirty||conflicts.has(k)||records.get(k)!==row)continue;
    // Retain the attempted version until an acknowledgement or a subsequent read.
    row.sent=row.version!;
    disk(k,row);
    const response=await club<RecordData&{saved:boolean}>('resume',{
      alias,slot:k,data:row.data,base:row.base,version:row.version
    });
    const latest=records.get(k)!;
    if(response.saved){
      const updated=latest===row?clean({version:row.version,data:row.data,at:response.at}):
        {...latest,base:row.version,sent:undefined};
      records.set(k,updated);
      disk(k,updated);
    }else if(response.saved===false){
      conflicts.set(k,response);
    }else throw Error('offline');
    notify();
  }
}
function retry(error:unknown){
  failed=true;needsRead=true;
  expired=error instanceof Error&&error.message==='session';
  notify();
  if(expired)return;
  queue(delay);delay=Math.min(30000,delay*2);
}
export async function flushSaves(){
  if(!remote)return;
  clearTimeout(timer);timer=0;
  if(writing)await writing;
  if(pulling)await pulling;
  // A response can be lost even after the database commits. Reconcile before retry.
  if(needsRead)await refreshSaves();
  if(pulling)await pulling;
  if(writing)return writing;
  if(needsRead)return;
  if(![...records].some(([k,r])=>r.dirty&&!conflicts.has(k))){
    return;
  }
  writing=push().then(()=>{expired=failed=false;delay=1500;}).catch(error=>{retry(error);throw error;})
    .finally(()=>{writing=undefined;notify();if(!failed&&[...records].some(([k,r])=>r.dirty&&!conflicts.has(k)))queue();});
  return writing;
}
let first=true;
export async function refreshSaves(){
  if(!remote||writing||pulling)return;
  pulling=club<Server>('resume',{alias}).then(({slots})=>{
    if(!slots)throw Error('offline');
    for(const k of keys){
      const cloud=slots[k]??{version:null,data:null,at:0};
      const local=records.get(k);
      if(local?.dirty){
        if(local.version===cloud.version){
          conflicts.delete(k);records.set(k,clean(cloud));disk(k,clean(cloud));
        }else if(local.sent===cloud.version){
          local.base=cloud.version;delete local.sent;disk(k,local);
        }else if(local.base!==cloud.version)conflicts.set(k,cloud);
      }else if(cloud.version!==local?.version&&cloud.version){
        // Never replace a mounted board with another device's moves mid-turn.
        if(first||!isPlaying(k)){
          conflicts.delete(k);records.set(k,clean(cloud));
        }
        else conflicts.set(k,cloud);
      }
    }
    needsRead=false;expired=failed=false;delay=1500;notify();
  }).catch(retry).finally(()=>{pulling=undefined;});
  await pulling;
}
function isPlaying(k:Slot){
  const page=document.getElementById('main-content')?.dataset.page;
  const query=new URLSearchParams(location.search);
  if(k==='lexical'||k==='review')return !!document.querySelector('.review-modal[open],.lex-practice[open]');
  if(page==='play')return query.get('run')==='marathon'?k==='marathon':k===query.get('game');
  if(page==='visual')return k===query.get('mode');
  if(page==='daily')return k==='daily'||k==='recap';
  if(page==='kontsulta')return k==='stories';
  if(page==='progress')return k==='training';
  return page===k;
}
export function resolveSave(k:Slot,keepLocal:boolean){
  const cloud=conflicts.get(k);
  if(!cloud)return;
  const local=records.get(k);
  conflicts.delete(k);
  if(!keepLocal||!local?.dirty){
    // The pagehide handler must not put the discarded edit back on disk.
    replacing=k;records.set(k,clean(cloud));
    try{
      const cached=JSON.parse(localStorage.getItem(prefix+k)||'null');
      if(cached?.version===local?.version)localStorage.removeItem(prefix+k);
    }catch{/* storage unavailable */}
    location.reload();
    return;
  }
  local.base=cloud.version;delete local.sent;
  disk(k,local);notify();queue(0);
}
export const hasLocalEdit=(k:Slot)=>Boolean(records.get(k)?.dirty);
export async function openSaves(member:string,sync=!demo){
  alias=member;remote=sync;
  prefix='osahitz:saves:1:'+(remote?'account:':'demo:')+encodeURIComponent(alias)+':';
  for(const k of keys){
    try{
      const v=JSON.parse(localStorage.getItem(prefix+k)||'null') as Local|null;
      if(v&&typeof v.version==='string'&&(v.data===null||typeof v.data==='string'&&JSON.parse(v.data)))records.set(k,v);
    }catch{/* Ignore a damaged entry, retrieve its server copy. */}
  }
  await refreshSaves();first=false;
  if(!remote)return;
  if(saveStatus().pending)queue(0);
  const reconnect=()=>{
    if(saveStatus().pending){needsRead=true;void flushSaves().catch(()=>{});}
    else void refreshSaves();
  };
  const hide=()=>{if(saveStatus().pending)void flushSaves().catch(()=>{});};
  window.addEventListener('online',reconnect);
  window.addEventListener('pageshow',e=>{if(e.persisted)reconnect();});
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange',()=>document.hidden?hide():reconnect());
}
