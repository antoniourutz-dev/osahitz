import {useEffect,useState} from 'react';
import {readEguneroHistory,EGUNERO_KEY} from '../storage/egunero';
import {madridDate} from '../data/activityRecords';

export function useEguneroHistory(){
  const [snapshot,setSnapshot]=useState(()=>readEguneroHistory());
  useEffect(()=>{
    const refresh=()=>setSnapshot(readEguneroHistory());
    const sync=(event:StorageEvent)=>{if(!event.key||event.key.startsWith(EGUNERO_KEY))refresh();};
    const timer=window.setInterval(()=>{if(madridDate()!==snapshot.date)refresh();},15000);
    window.addEventListener('focus',refresh);
    window.addEventListener('storage',sync);
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener('focus',refresh);
      window.removeEventListener('storage',sync);
    };
  },[snapshot.date]);
  return snapshot;
}
