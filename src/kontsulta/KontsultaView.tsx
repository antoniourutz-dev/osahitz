import {readSave,savePoint,savesEnabled} from '../storage/resume';
import { useLayoutEffect, useRef } from 'react';
import { mountGame } from './game.js';
import css from './kontsulta.css?inline';
import shell from './shell.html?raw';

type Props = {
  session: object;
  onBack: () => void;
  onClassic?: () => void;
};

// Keep game rules and visual styles local. No second document, external requests or identity store.
export default function KontsultaView({session, onBack, onClassic}: Props) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node=host.current!;
    const root=node.shadowRoot ?? node.attachShadow({mode:'open'});
    root.innerHTML=shell;
    const style=document.createElement('style');
    style.textContent=css;
    root.prepend(style);
    const preferences=()=>{
      node.toggleAttribute('data-low-motion',document.documentElement.dataset.reduceMotion==='true');
      node.toggleAttribute('data-night',document.documentElement.dataset.theme==='dark');
    };
    preferences();
    const observer=new MutationObserver(preferences);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduce-motion','data-theme']});
    const current=savesEnabled()?{}:session;
    const saved=readSave<object>('stories');
    if(saved){
      try{
        // This legacy renderer builds HTML from predefined phrases only.
        const data=JSON.parse(JSON.stringify(saved),(key,value)=>{
          if(['__proto__','constructor','prototype'].includes(key)||typeof value==='string'&&/[<>"]/.test(value))throw Error();
          return ['revisit','saved','seenDrills','revision','slips'].includes(key)?new Set(value):value;
        });
        if(Array.isArray(data.runs)&&Array.isArray(data.puzzles))Object.assign(current,data);
      }catch{/* Leave the original data alone if a saved story is incompatible. */}
    }
    const release=mountGame(root,current,(state:object)=>{
      savePoint('stories',JSON.parse(JSON.stringify(state,(_,item)=>item instanceof Set?[...item]:item)));
    });
    return ()=>{observer.disconnect();release();root.replaceChildren();};
  },[session]);
  useLayoutEffect(()=>{
    const root=host.current!.shadowRoot!;
    root.getElementById('catalog')!.onclick=onBack;
    const classic=root.getElementById('classic')!;
    classic.hidden=!onClassic;
    classic.onclick=onClassic??null;
  },[session,onBack,onClassic]);
  return <div ref={host} lang="eu" data-testid="kontsulta-stories" />;
}
