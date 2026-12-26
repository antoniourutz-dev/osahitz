import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import {applyRelease as previous} from './review';
import {beforeReview,dailyCorpus,educationDecks,releaseOrigin} from './origin';
import {isValidDefinitionClue} from '../../engines/prng';
import decisions from './education.json';
import expressions from './contextual.json';

// ID, previous sense fingerprint, optional EU/ES edits, independently worded
// clue, optional translation prompt, reason to withhold, ambiguity group.
const words=new Map(decisions.map(([code,...v])=>[code,v]));
const phrases=new Map(expressions.map(([code,...v])=>[code,v]));
const editions=new WeakMap<CorpusSnapshot,CorpusSnapshot>();
const encoder=new TextEncoder();
const live=(e:OsasunEntry)=>e.status==='published'&&!['blocked','archived','draft','rejected'].includes(e.editorial_state);
function sense(e:OsasunEntry){
  const key=[e.lemma_eu,e.meaning_es,e.definition_eu,e.metadata?.publication_authorized??''].join('|');
  let n=2166136261;
  for(const b of encoder.encode(key))n=Math.imul(n^b,16777619);
  return (n>>>0).toString(16).padStart(8,'0');
}
function entry(e:OsasunEntry):OsasunEntry{
  if(!live(e)||e.metadata?.reviewHold==='aldaketa')return e;
  const phrase=phrases.get(e.code);
  if(phrase){
    const [anchor,lemma_eu,meaning_es,definition_eu]=phrase;
    if(!e.metadata?.expression||e.metadata.anchor!==anchor||!e.metadata.reviewHold||
      !isValidDefinitionClue({clue:meaning_es},lemma_eu,'es'))return e;
    const metadata={...e.metadata};
    delete metadata.reviewHold;
    return {...e,lemma_eu,meaning_es,definition_eu,clinical_context:undefined,
      metadata:{...metadata,referenceOnly:false,linguisticPair:true,reviewUse:'expression',contextReviewed:true}};
  }
  const row=words.get(e.code);
  if(!row||!e.metadata?.referenceOnly)return e;
  const [signature,eu,es,definition_eu,translationCue,reason,senseGroup]=row;
  const lemma_eu=eu||e.lemma_eu,meaning_es=es||e.meaning_es;
  if(sense(e)!==signature)return e;
  if(reason)return {...e,metadata:{...e.metadata,holdReason:reason}};
  if(!isValidDefinitionClue({clue:definition_eu},lemma_eu,'eu')||
     !isValidDefinitionClue({clue:translationCue||meaning_es},lemma_eu,'es'))return e;
  // A teaching card has its own wording. Keep the upstream publication
  // flags, never issue a clinical endorsement or reuse a source note.
  const metadata={...e.metadata};
  for(const key of ['reviewHold','examplePair','dialogue','contextSense'])delete metadata[key];
  return {...e,lemma_eu,meaning_es,definition_eu,clinical_context:undefined,editorial_notes:undefined,
    source_ref:'Osahitz · Ikasteko definizioa',
    metadata:{...metadata,linguisticPair:true,reviewUse:'education',referenceOnly:false,
      sourceDefinitionRestricted:true,translationCue,senseGroup}};
}

export function applyRelease(raw:CorpusSnapshot):CorpusSnapshot{
  if(educationDecks.has(raw.entries))return raw;
  const base=previous(raw);
  if(!beforeReview.has(base.entries))return base;
  const cached=editions.get(base);
  if(cached)return cached;
  const entries=base.entries.map(entry);
  const result={...base,entries};
  // Every historic challenge is reconstructed against its own vocabulary.
  // The competition and already saved boards still use the frozen edition.
  releaseOrigin.set(result,base);
  beforeReview.set(entries,dailyCorpus(base));
  educationDecks.add(entries);
  editions.set(base,result);
  return result;
}
