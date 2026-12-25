import {openSaves} from './storage/resume';
import {me,demo} from './data/centres';
import {hydrate} from './storage/account';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/play.css';
import './styles/experience.css';
import './styles/osahitz.css';
import './styles/centres.css';
import './components/signs.css';

const root=createRoot(document.getElementById('root')!);
const warning=document.createElement('div');
warning.id='account-warning';warning.hidden=true;warning.setAttribute('role','alert');
warning.textContent='Ezin izan da aurrerapena sinkronizatu. Egiaztatu konexioa.';
document.body.prepend(warning);
async function boot(){
  const member=await me();
  if(member&&!demo&&!member.hasPassword){
    const {AccountEntrance}=await import('./components/Centres');
    root.render(<AccountEntrance member={member}/>);
    return;
  }
  if(member){
    await hydrate(member);
    await openSaves(member.alias);
  }
  root.render(<App/>);
}
root.render(<main role="status" className="q-panel">Osahitz · Saioa egiaztatzen…</main>);
// Browsers can miss the online event during a reload or report Wi-Fi before
// the account API is reachable. Retry verification with a bounded backoff.
async function start(delay=2000){
  try{await boot();}
  catch{
    let timer:number;
    const retry=()=>{
      window.clearTimeout(timer);
      window.removeEventListener('online',retry);
      void start(Math.min(30000,delay*2));
    };
    timer=window.setTimeout(retry,delay);
    window.addEventListener('online',retry,{once:true});
    root.render(<main className="q-panel">
      <p>Ezin izan da kontua kargatu. Konexioa itzultzean, saioa egiaztatu eta gordetako partidak berreskuratuko ditugu.</p>
      <button className="q-primary" onClick={()=>location.reload()}>Saiatu berriro</button>
    </main>);
  }
}
void start();

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is progressive and optional.
    });
  });
}
