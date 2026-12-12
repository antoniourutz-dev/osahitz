import {useEffect,useRef,useState} from 'react';
import {Volume2,Square} from 'lucide-react';
import type {UILang} from '../types/osasun';

export function basqueVoice(voices:SpeechSynthesisVoice[]){
  return voices.filter(v=>/^eu(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService))[0];
}
export function BasqueAudio({lines,lang}:{lines:string[];lang:UILang}){
  const eu=lang==='eu';
  const [playing,setPlaying]=useState(false);
  const [slow,setSlow]=useState(false);
  const [error,setError]=useState(false);
  const active=useRef<SpeechSynthesisUtterance|null>(null);
  const script=lines.join(' … ');
  useEffect(()=>{
    window.speechSynthesis?.getVoices?.();
    if(!active.current)setPlaying(false);
    return ()=>{if(active.current){active.current=null;window.speechSynthesis?.cancel();}};
  },[script]);
  const play=()=>{
    setError(false);
    try{
      const api=window.speechSynthesis;
      if(playing){active.current=null;api.cancel();setPlaying(false);return;}
      const voice=api&&basqueVoice(api.getVoices());
      if(!voice){setError(true);return;}
      const msg=new SpeechSynthesisUtterance(script);
      msg.voice=voice;msg.lang=voice.lang;msg.rate=slow?0.76:1;
      active.current=msg;
      const stop=(failed:boolean)=>{if(active.current===msg){active.current=null;setPlaying(false);setError(failed);}};
      msg.onend=()=>stop(false);msg.onerror=()=>stop(true);
      api.cancel();setPlaying(true);api.speak(msg);
    }catch{active.current=null;setPlaying(false);setError(true);}
  };
  return <div className="eu-audio">
    <button type="button" onClick={play}>{playing?<Square size={15}/>:<Volume2 size={17}/>}
      {playing?(eu?'Gelditu':'Detener'):(eu?'Entzun':'Escuchar')} · EU</button>
    <button type="button" disabled={playing} aria-pressed={slow} onClick={()=>setSlow(v=>!v)}>{eu?'Poliki':'Lento'}</button>
    {error&&<p role="status">{eu?'Ezin da euskarazko ahotsa erabili. Irakurri elkarrizketa pantailan.':'No se ha podido reproducir una voz en euskera. Puedes leer el diálogo en pantalla.'}</p>}
  </div>;
}
