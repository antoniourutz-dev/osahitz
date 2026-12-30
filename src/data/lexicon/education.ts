import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import {applyRelease as previous} from './review';
import {beforeReview,dailyCorpus,educationDecks,releaseOrigin} from './origin';
import {isValidDefinitionClue} from '../../engines/prng';
import {withClinic} from './clinic';
import {guideEntries} from './guideEntries';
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
  return teachingCard(e,lemma_eu,meaning_es,definition_eu,translationCue,senseGroup);
}

function teachingCard(e:OsasunEntry,lemma_eu:string,meaning_es:string,definition_eu:string,translationCue:string,senseGroup:string):OsasunEntry{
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

export function firstTeachingEdition(raw:CorpusSnapshot):CorpusSnapshot{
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

const additions=new Map(guideEntries.map(row=>[row.code,row]));
const revised=new WeakMap<CorpusSnapshot,CorpusSnapshot>();
const current=new WeakSet<CorpusSnapshot['entries']>();

function fromGuide(e:OsasunEntry):OsasunEntry{
  const row=additions.get(e.code);
  // Only release the exact sense held by the previous edition.
  if(!row||!e.metadata?.referenceOnly||!e.metadata.reviewHold||!e.metadata.holdReason||
     e.metadata.reviewHold==='aldaketa'||!live(e)||words.get(e.code)?.[0]!==sense(e))return e;
  const card=teachingCard(e,row.eu,row.es,row.clue,'',row.group??'');
  if(card===e)return e;
  delete card.metadata?.holdReason;
  return {...card,source_url:row.url,source_locus:undefined};
}

export function applyRelease(raw:CorpusSnapshot):CorpusSnapshot{
  return withClinic(guideEdition(raw));
}

export function guideEdition(raw:CorpusSnapshot):CorpusSnapshot{
  if(current.has(raw.entries))return raw;
  const base=firstTeachingEdition(raw);
  if(!educationDecks.has(base.entries))return base;
  const cached=revised.get(base);
  if(cached)return cached;
  const entries=base.entries.map(fromGuide);
  if(entries.every((e,i)=>e===base.entries[i])){
    current.add(base.entries);
    return base;
  }
  const result={...base,entries};
  releaseOrigin.set(result,base);
  beforeReview.set(entries,dailyCorpus(base));
  educationDecks.add(entries);
  current.add(entries);
  revised.set(base,result);
  return result;
}
