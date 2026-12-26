import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import {releaseOrigin} from './origin';
import {coreEntries} from './core';
import expressions from './expressions.json';
import verbs from './verbs.json';
import examples from './examples.json';
import scenes from './scenes.json';
import areas from './areas.json';

const roots=new Map(areas.map(([area,root])=>[area,root]));
const termRoots='hematologia anatomia_fisiologia laboratorio enfermeria nutricion medicina_familiar odontologia bioseguridad_higiene cirugia equipamiento_material oftalmologia enfermeria anatomia_fisiologia urologia neumologia equipamiento_material nutricion sintomas_signos sintomas_signos trabajo_social'.split(' ');
const split=new Map(verbs.map(([id,noun,verb])=>[id,{noun,verb}]));
const conversations=new Map(scenes.map(([id,...dialogue])=>[id.startsWith('OS-')?id:'OH26-'+id,dialogue]));
const copies=new WeakMap<CorpusSnapshot,CorpusSnapshot>();

export function applyRelease(raw:CorpusSnapshot):CorpusSnapshot{
  if(raw.sourceMode!=='oposik'||releaseOrigin.has(raw)||!raw.entries.some(e=>e.code==='OS-C023'))return raw;
  const cached=copies.get(raw);
  if(cached)return cached;
  const entries=coreEntries(raw);
  const index=new Map(entries.map(e=>[e.code,e]));
  const assignments=raw.assignments.map(a=>a.review_state==='verified'?{...a,review_state:'approved'}:a);
  const subjects=new Map<string,Set<string>>();
  const remember=(code:string,subject:string)=>{
    const set=subjects.get(code)??new Set<string>();
    set.add(subject);
    subjects.set(code,set);
  };
  for(const a of assignments)if(['approved','suggested'].includes(a.review_state))remember(a.entry_code,a.specialty_code);
  const assign=(entry_code:string,specialty_code:string)=>{
    if(!specialty_code||subjects.get(entry_code)?.has(specialty_code))return;
    assignments.push({entry_code,specialty_code,review_state:'suggested'});
    remember(entry_code,specialty_code);
  };
  for(const e of entries){
    const root=e.code.startsWith('OH26-N')?termRoots[Number(e.code.slice(-2))-1]:roots.get(e.area||'');
    if(!subjects.has(e.code)&&root)assign(e.code,root);
  }
  for(const [id,lemma_eu,meaning_es,anchor,group] of expressions){
    const base=index.get(anchor),code='OH26-'+id;
    if(!base||index.has(code)||base.status!=='published'||['blocked','draft','archived','rejected'].includes(base.editorial_state))continue;
    const entry:OsasunEntry={
      code,lemma_eu,meaning_es,entry_type:'phrase',status:'published',editorial_state:'reviewed',
      category_general:base.category_general,area:base.area,source_ref:'Osahitz · 2026.12',
      definition_eu:'Oinarrizko hitza · '+base.lemma_eu+' — '+base.definition_eu,
      metadata:{expression:true,anchor,group,supplement:true,constructed:id.startsWith('E')}
    };
    entries.push(entry);
    index.set(code,entry);
    for(const subject of subjects.get(anchor)??[])assign(code,subject);
  }
  for(const [code,eu,es] of examples){
    const e=index.get(code);
    if(!e||e.metadata?.referenceOnly||e.status!=='published')continue;
    e.metadata={...e.metadata,examplePair:[eu,es]};
    if(e.clinical_context===eu)e.clinical_context=undefined;
  }
  for(const [code,dialogue] of conversations){
    const e=index.get(code);
    if(e)e.metadata={...e.metadata,dialogue};
  }
  const items=raw.items.map(item=>{
    const pair=split.get(item.id);
    if(!pair||item.item_type!=='collocation'||item.text_eu.trim()!==pair.noun+' '+pair.verb)return item;
    return {...item,verb_eu:pair.verb,complement_eu:pair.noun,complement_es:item.text_es};
  });
  const result={...raw,entries,assignments,items,sourceLabel:'Osahitz · '+entries.length+' sarrera'};
  releaseOrigin.set(result,raw);
  copies.set(raw,result);
  return result;
}
