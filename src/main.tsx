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
  if(member)await hydrate(member);
  root.render(<App/>);
}
root.render(<main role="status" className="q-panel">Osahitz · Saioa egiaztatzen…</main>);
boot().catch(()=>{
  root.render(<main className="q-panel"><p>Ezin izan da kontua kargatu.</p><button className="q-primary" onClick={()=>location.reload()}>Saiatu berriro</button></main>);
});

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is progressive and optional.
    });
  });
}
