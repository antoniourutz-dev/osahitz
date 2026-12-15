import {useRef, useState} from 'react';
import {MessageCircle, X} from 'lucide-react';
import type {KontsultaTurn, UILang} from '../types/osasun';
import {BasqueAudio} from './BasqueAudio';

export function TurnTranslation({turns, lang}:{turns: KontsultaTurn[]; lang: UILang}) {
  if (!turns.some(turn=>turn.text_es)) return null;
  return <details className="translation">
    <summary>{lang==='eu'?'Gaztelaniaz ikusi':'Ver conversación en castellano'}</summary>
    {turns.map(turn=><p key={turn.id} lang="es"><b>{turn.speaker_es}</b> · {turn.text_es}</p>)}
  </details>;
}

// Word overlap is only a reading aid. Synonyms, inflections and different word orders
// can all be valid responses, so the rehearsal never grades or saves free text.
export function compareModel(answer:string, draft:string) {
  const clean=(s:string)=>s.normalize('NFC').toLocaleLowerCase('eu');
  const words:string[]=clean(draft).match(/[\p{L}\p{M}]+/gu)??[];
  return answer.split(/([\p{L}\p{M}]+)/gu).map(part=>{
    const i=words.indexOf(clean(part));
    if(i>=0)words.splice(i,1);
    return {part,shared:i>=0};
  });
}

export function ConversationPractice({lang,prompt,answer,translation}:{lang:UILang;prompt:string;answer:string;translation?:string}) {
  const eu=lang==='eu';
  const ref=useRef<HTMLDialogElement>(null);
  const [draft,setDraft]=useState('');
  const [compare,setCompare]=useState(false);
  const reset=()=>{setDraft('');setCompare(false);};
  const title=eu?'Erantzun begiratu gabe':'Responder sin mirar';
  return <>
    <button className="oral-button" data-testid="practice-speaking" type="button" onClick={()=>ref.current?.showModal()}>
      <MessageCircle size={18}/>{title}
    </button>
    <dialog ref={ref} className="rehearse" aria-label={title} onClose={reset}>
      <header><h2 className="font-display">{title}</h2>
        <button type="button" onClick={()=>ref.current?.close()} aria-label={eu?'Itxi':'Cerrar'}><X size={21}/></button>
      </header>
      <blockquote lang="eu">{prompt}</blockquote>
      <BasqueAudio lang={lang} lines={[prompt]}/>
      <p>{eu?'Erantzun ozen. Nahi baduzu, idatzi esaldia ere.':'Responde en voz alta. Si quieres, escribe también tu frase.'}</p>
      <textarea rows={3} value={draft} maxLength={500} lang="eu" autoComplete="off" spellCheck={false}
        readOnly={compare} onChange={event=>setDraft(event.target.value)} aria-label={eu?'Zure erantzuna':'Tu respuesta'}
        placeholder="…"/>
      {compare?<section aria-live="polite">
        <b>{eu?'Erantzun eredua':'Respuesta modelo'}</b>
        <blockquote lang="eu">{compareModel(answer,draft).map(({part,shared},i)=>shared?<mark key={i}>{part}</mark>:part)}</blockquote>
        {translation&&<p lang="es">{translation}</p>}
        {draft.trim()&&<small>{eu?'Bietan agertzen diren hitzak nabarmendu dira. Beste erantzun batzuk ere egokiak izan daitezke.':'Se resaltan las palabras en común. Puede haber otras respuestas válidas.'}</small>}
        <BasqueAudio lang={lang} lines={[answer]}/>
        <button type="button" className="rehearse-main" onClick={reset}>{eu?'Saiatu berriro':'Volver a ensayar'}</button>
      </section>:<button type="button" className="rehearse-main" onClick={()=>setCompare(true)}>{eu?'Ikusi eredua':'Ver respuesta modelo'}</button>}
    </dialog>
  </>;
}
