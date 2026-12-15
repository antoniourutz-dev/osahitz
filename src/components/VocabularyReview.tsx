import {useState} from 'react';
import {Star} from 'lucide-react';
import type {UILang} from '../types/osasun';
import {BasqueAudio} from './BasqueAudio';

type VocabularyTerm = {
  code:string;
  eu:string;
  es?:string;
  definition?:string;
  priority?:boolean;
  flagged?:boolean;
  inDictionary?:boolean;
};

interface Props {
  lang:UILang;
  terms:VocabularyTerm[];
  onFlag?:(code:string)=>void;
  onDictionary?:(code:string)=>void;
  daily?:boolean;
}

export function VocabularyReview({lang,terms,onFlag,onDictionary,daily}:Props){
  const eu=lang==='eu';
  const [all,setAll]=useState(false);
  const [reveal,setReveal]=useState(false);
  const [expanded,setExpanded]=useState<string[]>([]);
  const ordered=[...terms].sort((a,b)=>Number(!!b.priority)-Number(!!a.priority));
  const visible=all?ordered:ordered.slice(0,6);
  if(!ordered.length)return null;
  return <section className="review-terms" data-testid="victory-pedagogical-capsule">
    <header>
      <h2 className="font-display">{daily?(eu?'Gaurko hitzak':'Las palabras de hoy')
        :(eu?'Landutako hitzak':'Vocabulario practicado')} · {ordered.length}</h2>
      <button type="button" aria-pressed={reveal} onClick={()=>{setReveal(!reveal);setExpanded([]);}}>
        {reveal?(eu?'Ezkutatu erantzunak':'Ocultar respuestas'):(eu?'Erakutsi erantzunak':'Ver respuestas')}
      </button>
    </header>
    <p>{eu?'Esan hitza euskaraz eta ireki fitxa egiaztatzeko.':'Di la palabra en euskera y abre la ficha para comprobarla.'}</p>
    <div className="review-grid">
      {visible.map(term=>{
        const open=reveal||expanded.includes(term.code);
        return <article key={term.code} data-priority={!!term.priority}>
          <div className="review-line">
            <button type="button" className="review-face" aria-expanded={open}
              onClick={()=>{
                if(reveal){
                  setReveal(false);
                  setExpanded(visible.filter(t=>t.code!==term.code).map(t=>t.code));
                }else setExpanded(previous=>open?previous.filter(code=>code!==term.code):[...previous,term.code]);
              }}>
              <span lang={term.es?'es':'eu'}>{term.es||term.definition||term.eu}</span>
              {term.priority&&<small>{eu?'Berrikusi':'Repasar'}</small>}
              <span aria-hidden="true">{open?'−':'+'}</span>
            </button>
            {onFlag&&<button type="button" className="review-star" aria-pressed={!!term.flagged}
              aria-label={(eu?'Markatu errepasatzeko':'Marcar para repasar')+' · '+(term.es||term.eu)}
              onClick={()=>onFlag(term.code)}><Star size={18} fill={term.flagged?'currentColor':'none'}/></button>}
          </div>
          {open&&<div className="review-content">
            <strong lang="eu">{term.eu}</strong>
            {term.es&&term.definition&&<p lang="eu">{term.definition}</p>}
            <BasqueAudio lang={lang} lines={[term.eu]}/>
            {term.inDictionary&&onDictionary&&<button type="button" onClick={()=>onDictionary(term.code)}>{eu?'Hiztegian ireki':'Abrir en el diccionario'} ↗</button>}
          </div>}
        </article>;
      })}
    </div>
    {ordered.length>6&&<button type="button" onClick={()=>setAll(!all)}>
      {all?(eu?'Gutxiago ikusi':'Ver menos'):(eu?'Hitz guztiak ikusi':'Ver todas las palabras')+' · '+ordered.length}
    </button>}
    {onFlag&&<p>{eu?'Markatu izarrarekin beste egun batean berrikusi nahi dituzun hitzak.':'Marca con la estrella las palabras que quieras volver a practicar.'}</p>}
  </section>;
}
