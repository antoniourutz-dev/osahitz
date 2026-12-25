import {useSyncExternalStore} from 'react';
import {games,hasLocalEdit,listedSaves,readSave,resolveSave,saveRevision,saveStatus,subscribeSaves,type Slot} from '../storage/resume';
import {madridDate} from '../data/activityRecords';
import {CloudCheck,CloudOff,Play,RefreshCw} from 'lucide-react';

export function ContinueGames({open,busy}:{open?:(k:Slot)=>void;busy?:boolean}){
  useSyncExternalStore(subscribeSaves,saveRevision,saveRevision);
  const {pending,conflict,remote,failed,storageIssue,expired}=saveStatus();
  const slots=listedSaves().filter(k=>k!=='daily'&&k!=='recap'||readSave<{date:string}>(k)?.date===madridDate());
  const local=conflict&&hasLocalEdit(conflict);
  if(!open&&!conflict&&!failed&&!storageIssue)return null;
  if(!slots.length&&!conflict&&!failed&&!storageIssue)return null;
  const link=(k:Slot)=><button type="button" key={k} data-testid={'resume-'+k} disabled={busy||conflict===k} onClick={()=>open?.(k)}>
    <Play size={14} aria-hidden="true"/>{games[k]}
  </button>;
  return <section aria-label="Gordetako partidak" className="resume-games">
    {conflict?<div role="alert">
      <strong>{games[conflict]} · Beste gailu batean aldaketak daude.</strong>
      <p>{local?'Zein partida mantendu nahi duzu? Bestea ordezkatuko da.':'Kargatu azken bertsioa jarraitu aurretik.'}</p>
      <button onClick={()=>resolveSave(conflict,false)}>Beste gailukoa kargatu</button>
      {local&&<button onClick={()=>resolveSave(conflict,true)}>Hemengoa mantendu</button>}
    </div>:<div role="status">
      {failed||storageIssue?<CloudOff size={17}/>:pending?<RefreshCw size={17}/>:<CloudCheck size={17}/>}
      {storageIssue?'Ezin izan da gailuan gorde. Egiaztatu lekua.':expired?
        <>Saioa iraungi da. Sartu berriro kontu berarekin.<button onClick={()=>location.reload()}>Sartu</button></>:failed?'Sinkronizatu gabe. Konexioa itzultzean berriro saiatuko gara.':
        pending?'Gailuan gordeta · Sinkronizatzen…':remote?'Kontuan gordeta':'Gailuan gordeta'}
    </div>}
    {open&&slots.length>0&&<div className="resume-links">
      <strong>Jarraitu</strong>
      {slots.slice(0,2).map(link)}
      {slots.length>2&&<details><summary>Beste partidak ({slots.length-2})</summary>
        <div className="resume-links">{slots.slice(2).map(link)}</div>
      </details>}
    </div>}
  </section>;
}
