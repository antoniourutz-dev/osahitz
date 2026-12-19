import {club,demo} from '../data/clubApi';

const online=!demo&&Boolean(import.meta.env?.VITE_OPOSIK_SUPABASE_URL);
const fields=new Set(['osasun_jokoak_player_progress_v1','osasun_jokoak_discovered_words_v1',
  'osahitz_srs_v1','osahitz_practice_v1','osahitz_weekly_goal_v1','osahitz_lexiko_saved_v1',
  'osahitz_korapilo_records_v1','osahitz_crossword_words_v1','osahitz_crossword_recent_v1']);
const studio=['osasun_jokoak_library_games_v1','osasun_jokoak_library_magazines_v1','osasun_jokoak_print_settings_v1','osasun_jokoak_library_v2'];
const daily='osahitz_egunero_v1:';
let alias='';
let pending:Record<string,string>={};
let writing:Promise<void>|undefined;
let timer:number;
const memory=Object.create(null) as Storage;
Object.defineProperties(memory,{
  getItem:{value:(k:string)=>memory[k]??null},
  setItem:{value:(k:string,v:string)=>{
    if(memory[k]===v)return;
    memory[k]=v;
    if(!alias)return;
    if(k.startsWith(daily)){
      const session=JSON.parse(v);
      if(!session.recap)return;
      pending['review:'+k]=JSON.stringify(session.recap);
    }else if(fields.has(k))pending[k]=v;
    else return;
    clearTimeout(timer);
    timer=window.setTimeout(()=>void flush().catch(warn),300);
  }},
  removeItem:{value:(k:string)=>{delete memory[k];}}
});
export function personal():Storage{return online?memory:typeof window==='undefined'?localStorage:window.localStorage;}
function warn(){
  const alert=document.getElementById('account-warning');
  if(alert)alert.hidden=false;
}
export async function flush():Promise<void>{
  if(writing)await writing;
  if(!Object.keys(pending).length)return;
  const data=pending;pending={};
  writing=club<{saved:boolean}>('sync',{alias,data}).then(result=>{
    if(!result?.saved)throw Error('offline');
    const alert=document.getElementById('account-warning');
    if(alert)alert.hidden=true;
  }).catch(e=>{pending={...data,...pending};throw e;}).finally(()=>{writing=undefined;});
  await writing;
}
type Profile={alias:string;legacy:boolean;data:Record<string,string>;history:Record<string,unknown>};
function storageAvailable(){
  try{return typeof localStorage!=='undefined';}catch{return false;}
}
export async function hydrate(member:{alias:string;canEdit?:boolean}){
  if(!online)return;
  const p=await club<Profile|null>('profile');
  if(!p||member.alias!==p.alias)throw Error('session');
  alias=p.alias;
  if(member.canEdit)studio.forEach(k=>fields.add(k));
  for(const [k,v] of Object.entries(p.data))if(fields.has(k)||k.startsWith(daily))memory[k]=v;
  for(const [day,value] of Object.entries(p.history)){
    const recap=p.data['review:'+daily+day];
    memory[daily+day]=JSON.stringify({...value as object,...(recap?{recap:JSON.parse(recap)}:{})});
  }
  // Import pre-upgrade data only from the original authenticated browser.
  if(p.legacy&&storageAvailable()){
    const imported:string[]=[];
    for(const k of Object.keys(localStorage)){
      if(['osasun_jokoak_active_drafts_v1','osasun_jokoak_last_play_game_v1','osahitz_learning_telemetry_v1','osahitz_soup_v1'].includes(k)||k.startsWith('osahitz_wordle_v1:')){
        memory[k]=localStorage.getItem(k);
        imported.push(k);
        continue;
      }
      if(!fields.has(k)&&!k.startsWith(daily))continue;
      const v=localStorage.getItem(k);
      if(v&&memory[k]===undefined)memory[k]=pending[k]=v;
      imported.push(k);
    }
    await flush();
    for(const k of imported)localStorage.removeItem(k);
  }
  window.addEventListener('online',()=>void flush().catch(warn));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush().catch(warn);});
}
export function restart(){
  if(typeof BroadcastChannel!=='undefined')new BroadcastChannel('osahitz-account').postMessage('reload');
  location.reload();
}
if(online&&typeof BroadcastChannel!=='undefined'){
  const channel=new BroadcastChannel('osahitz-account');
  channel.onmessage=()=>location.reload();
}
