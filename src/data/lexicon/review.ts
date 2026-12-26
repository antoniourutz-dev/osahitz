import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import {applyRelease as originalEdition} from './release';
import {beforeReview,hasReview,releaseOrigin} from './origin';
import expressions from './expressions.json';
import edits from './pairEdits.json';
import holds from './pairHolds.json';
import reviews from './wordReviews.json';
import terms from './reviewedTerms.json';

const originals=new Map(expressions.map(row=>['OH26-'+row[0],row]));
const corrections=new Map(edits.map(([id,eu,es])=>[id,{eu,es}]));
const excluded=new Map(holds.map(([id,reason])=>[id,reason]));
// Code, original EU/ES, publication flag, optional EU/ES/definition edits,
// permitted use, reason for holding, non-revealing cue, reviewed source definition.
const words=new Map(reviews.map(([code,...decision])=>[code,decision]));
const copies=new WeakMap<CorpusSnapshot,CorpusSnapshot>();
const live=(e:OsasunEntry)=>e.status==='published'&&!['draft','rejected','archived','blocked'].includes(e.editorial_state);
const fold=(s:string)=>s.toLocaleLowerCase('eu').normalize('NFC').trim();
const hold=(e:OsasunEntry,reason:string)=>({...e,metadata:{...e.metadata,referenceOnly:true,linguisticPair:false,reviewHold:reason}});

function reviewedEntry(e:OsasunEntry,raw:Map<string,OsasunEntry>):OsasunEntry{
  const row=words.get(e.code);
  if(!row||!live(e))return e;
  const [eu,es,flag,newEU,newES,definition,use,reason,translationCue,originalDefinition]=row;
  const source=raw.get(e.code);
  if(!source||e.lemma_eu!==eu||e.meaning_es!==es||String(e.metadata?.publication_authorized??'')!==flag||
     (use==='term'&&source.definition_eu.trim()!==originalDefinition.trim()))return hold(e,'aldaketa');
  if(use==='hold')return hold(e,reason);

  // The lexical decision does not approve any upstream clinical material.
  // Pairs are kept out of the conventional clue engines and daily solutions.
  const referenceOnly=use!=='term'||flag==='false';
  const metadata={...e.metadata,referenceOnly,linguisticPair:true,translationCue,reviewUse:use};
  const item:OsasunEntry={...e,metadata,lemma_eu:newEU||eu,meaning_es:newES||es,definition_eu:definition||e.definition_eu};
  if(newEU||definition){
    item.clinical_context=undefined;
    delete item.metadata?.examplePair;
    delete item.metadata?.contextSense;
    delete item.metadata?.dialogue;
  }
  return item;
}

export function applyRelease(raw:CorpusSnapshot):CorpusSnapshot{
  if(hasReview(raw))return raw;
  const base=originalEdition(raw);
  if(!releaseOrigin.has(base))return base;
  const cached=copies.get(base);
  if(cached)return cached;
  const source=new Map((releaseOrigin.get(base)??raw).entries.map(e=>[e.code,e]));
  const entries:OsasunEntry[]=base.entries.map(e=>{
    const row=originals.get(e.code);
    if(!row||!e.metadata?.expression)return reviewedEntry(e,source);
    const [id,eu,es,anchor]=row;
    const origin=source.get(anchor);
    if(!live(e)||eu!==e.lemma_eu||es!==e.meaning_es||anchor!==e.metadata.anchor||
        !origin||!live(origin))return hold(e,'aldaketa');
    const reason=excluded.get(id);
    if(reason)return hold(e,reason);
    const edit=corrections.get(id);
    return {...e,lemma_eu:edit?.eu??eu,meaning_es:edit?.es??es,
      metadata:{...e.metadata,linguisticPair:true,reviewUse:'expression'}};
  });
  const known=new Set(entries.map(e=>fold(e.lemma_eu)));
  const ids=new Set(entries.map(e=>e.code));
  const assignments=[...base.assignments];
  // Newly written educational senses. No draft rows, approval flags or
  // daily calendar data are imported from the editorial workspace.
  for(const [id,lemma_eu,meaning_es,definition_eu,category_general,root,source_ref,translationCue,source_url] of terms){
    const code='OH26-'+id;
    if(ids.has(code)||known.has(fold(lemma_eu)))continue;
    entries.push({code,lemma_eu,meaning_es,definition_eu,category_general,area:category_general,
      source_ref,source_url,entry_type:'term',status:'published',editorial_state:'reviewed',
      metadata:{linguisticPair:true,reviewUse:'new',translationCue}});
    assignments.push({entry_code:code,specialty_code:root,review_state:'suggested'});
    ids.add(code);
    known.add(fold(lemma_eu));
  }
  const result={...base,entries,assignments,sourceLabel:'Osahitz · '+entries.length+' sarrera'};
  releaseOrigin.set(result,base);
  beforeReview.set(entries,base);
  copies.set(base,result);
  return result;
}
