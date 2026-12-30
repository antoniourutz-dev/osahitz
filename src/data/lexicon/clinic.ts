import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import {normalizeAnswer,isValidDefinitionClue} from '../../engines/prng';
import {beforeReview,dailyCorpus,educationDecks,releaseOrigin,clinicDecks} from './origin';
import clinic from './clinic.json';

const cache=new WeakMap<CorpusSnapshot,CorpusSnapshot>();

// Separate edition for local practice. Stable IDs also identify the verb
// exercises, so a saved board never relies on a row number in the source.
export function withClinic(base:CorpusSnapshot):CorpusSnapshot{
  if(!educationDecks.has(base.entries)||clinicDecks.has(base.entries))return base;
  const cached=cache.get(base);
  if(cached)return cached;
  const ids=new Set(base.entries.map(e=>e.code));
  const terms=new Set(base.entries.map(e=>normalizeAnswer(e.lemma_eu)));
  const entries=[...base.entries],assignments=[...base.assignments],items=[...base.items];
  for(const [id,root,category,lemma_eu,meaning_es,definition_eu,translationCue,verb] of clinic){
    const code='OH26-C-'+id;
    const folded=normalizeAnswer(lemma_eu);
    // A changed upstream corpus wins, including blocked records.
    if(!folded||ids.has(code)||terms.has(folded)||
       !isValidDefinitionClue({clue:definition_eu},lemma_eu,'eu')||
       !isValidDefinitionClue({clue:translationCue||meaning_es},lemma_eu,'es'))continue;
    const entry:OsasunEntry={code,lemma_eu,meaning_es,definition_eu,
      entry_type:verb?'collocation':'term',category_general:category,area:category,
      status:'published',editorial_state:'reviewed',source_ref:'Osahitz · Osasun-hiztegia',
      metadata:{practiceClinic:true,reviewUse:'new',linguisticPair:true,translationCue}};
    entries.push(entry);
    assignments.push({entry_code:code,specialty_code:root,review_state:'suggested'});
    ids.add(code);
    terms.add(folded);
    if(verb&&lemma_eu.endsWith(' '+verb)){
      items.push({id:code+'-V',entry_code:code,item_type:'collocation',text_eu:lemma_eu,
        text_es:meaning_es,definition_eu,verb_eu:verb,complement_eu:lemma_eu.slice(0,-verb.length-1),
        complement_es:meaning_es,validation_state:'reviewed',status:'published'});
    }
  }
  const result={...base,entries,assignments,items,sourceLabel:'Osahitz · '+entries.length+' sarrera'};
  // Keep the entire chain for challenge links. Daily content still uses its
  // own frozen terms, calendar, images, identifiers and scoring.
  releaseOrigin.set(result,base);
  beforeReview.set(entries,dailyCorpus(base));
  educationDecks.add(entries);
  clinicDecks.add(entries);
  cache.set(base,result);
  return result;
}
