import {createContext,useContext,useEffect,useState} from 'react';
import {me,type Member} from '../data/centres';
import type {AppSection} from '../types/osasun';

const workshop:ReadonlySet<AppSection>=new Set(['generator','magazine','library','vocabulary','review','print']);
export const isWorkshop=(section:AppSection)=>workshop.has(section);
export const StudioAccess=createContext(false);
export const useStudio=()=>useContext(StudioAccess);

// Only a server response may unlock the UI. Events merely trigger a fresh session check.
export function useClubProfile(){
  const [player,setPlayer]=useState<Member|null>();
  const [offline,setOffline]=useState(false);
  useEffect(()=>{
    let sequence=0;
    function disconnect(){sequence++;setOffline(true);}
    async function sync(){
      const id=++sequence;
      try{
        const profile=await me();
        if(id===sequence){setPlayer(profile);setOffline(false);}
      }catch{if(id===sequence)disconnect();}
    }
    const resume=()=>{if(document.visibilityState==='visible')void sync();};
    void sync();
    const events=['osahitz-profile','focus','online'];
    events.forEach(event=>window.addEventListener(event,sync));
    window.addEventListener('offline',disconnect);
    document.addEventListener('visibilitychange',resume);
    return ()=>{
      sequence++;
      events.forEach(event=>window.removeEventListener(event,sync));
      window.removeEventListener('offline',disconnect);
      document.removeEventListener('visibilitychange',resume);
    };
  },[]);
  return {player,offline,canEdit:!offline&&player?.canEdit===true};
}
