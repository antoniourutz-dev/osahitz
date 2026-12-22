import {isFinished} from '../storage/egunero';
import {club,normalizeAlias,normalizeJoin,demo,startOfWeekEnding} from './clubApi';
export {demo} from './clubApi';
import {leagueSubmission} from './league';
import {loadEguneroSession,totalEguneroScore,type EguneroSession} from '../storage/egunero';
import {madridDate} from './activityRecords';

export type Member={testPlayer?:boolean;hasPassword?:boolean;canEdit?:boolean;canPrintCrosswords?:boolean;alias:string;centre:string;today:string;score:number|null};
export type Period='today'|'week'|'all';
export type Row={alias?:string;centre:string;position:number;local_position?:number;local?:boolean;mine:boolean;points:number;members?:number;days?:number;elapsedSeconds?:number|null};
export type Standings={people:Row[];teams:Row[];from?:string;to?:string;cheers?:{alias:string;phrase:number;sent:string}[]};
const localKey='osahitz-centres-demo-v4';
export function leaveDemo(){
  if(demo)localStorage.removeItem(localKey);
}
let current:Promise<Member|null>|undefined;
export function me():Promise<Member|null>{
  current??=readMember().finally(()=>{current=undefined;});
  return current;
}
async function readMember():Promise<Member|null>{
  if(demo){
    const who=JSON.parse(localStorage.getItem(localKey)||'null');
    const daily=loadEguneroSession();
    return who?{...who,canEdit:false,today:madridDate(),score:isFinished(daily)?totalEguneroScore(daily):null}:null;
  }
  return club<Member|null>('me');
}
export async function join(raw:string,nick:string,confirm=false,password?:FormDataEntryValue|null,initial?:string):Promise<Member>{
  const login=!raw&&!confirm&&typeof password==='string';
  const {code,alias}=login?{code:undefined,alias:normalizeAlias(nick)}:normalizeJoin(raw,nick);
  if(demo){
    if(!login&&code!=='OZA000')throw Error('code');
    // Public previews allow the sample password and its previous value. Never save a password here.
    const demoAlias=localKey+':'+alias.toLowerCase();
    const previous=localStorage.getItem(demoAlias);
    if(login&&!previous)throw Error('credentials');
    if(!login&&previous)throw Error('taken');
    if(!previous&&!confirm)throw Error('new');
    if(!password)throw Error('login');
    if(password!=='Osa123'&&password!=='Osahitz-demo')throw Error('credentials');
    localStorage.setItem(demoAlias,previous||alias);
    localStorage.setItem(localKey,JSON.stringify({alias:previous||alias,centre:'Salburua · Demo',hasPassword:true}));
  }else await club<Member>('enter',{alias,code,confirm,password,initial});
  const profile=await readMember();
  if(!profile)throw Error('cookies');
  window.dispatchEvent(new Event('osahitz-profile'));
  return profile;
}
export async function submitResult(s:EguneroSession){
  if(demo)return totalEguneroScore(s);
  // Once all rounds are scored, reviewing the last explanation is optional.
  const {answers,date,challenge}=leagueSubmission('',{...s,reviewing:false});
  const data=await club<{score:number}>('submit',{answers,date,challenge});
  if(!data||typeof data.score!=='number')throw Error('offline');
  return data.score;
}
export async function standings(who:Member,period:Period):Promise<Standings>{
  if(!demo){
    const data=await club<Standings>('board',{period});
    if(!data)throw Error('offline');
    return data;
  }
  const since=period==='all'?'':period==='today'?madridDate():startOfWeekEnding(madridDate());
  const sessions=Object.keys(localStorage).filter(k=>k.startsWith('osahitz_egunero_v1:')).map(k=>loadEguneroSession(k.split(':')[1]))
    .filter((s):s is EguneroSession=>!!s&&s.date>=since&&s.date<=madridDate()&&isFinished(s));
  if(!sessions.length)return {people:[],teams:[]};
  const row={centre:who.centre,position:1,mine:true,points:sessions.reduce((total,s)=>total+totalEguneroScore(s),0)};
  return {people:[{...row,elapsedSeconds:period==='today'?sessions[0].elapsedSeconds:undefined,alias:who.alias,local:true,local_position:1,days:sessions.length}],teams:[{...row,members:1}]};
}
