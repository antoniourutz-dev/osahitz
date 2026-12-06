import type { DailyWordleRecord, KontsultaScenario, KontsultaTurn, KontsultaTask } from '../types/osasun';

export function madridDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-');
}
const record = (value:unknown): Record<string,unknown> => value && typeof value==='object' && !Array.isArray(value) ? value as Record<string,unknown> : {};
const str = (v:unknown):string => typeof v==='string' ? v.trim() : '';
const nonempty = (obj:Record<string,unknown>, fields:string[]) => fields.every(k=>Boolean(str(obj[k])));
export function parseDailyWordle(value:unknown): DailyWordleRecord|null {
  const r=record(value);
  if(r.status!=='published' || !/^\d{4}-\d{2}-\d{2}$/.test(str(r.play_date)) || !/^[A-Za-z]{5,8}$/.test(str(r.word_eu)) || !nonempty(r,['entry_code','definition_eu','meaning_es'])) return null;
  return {play_date:str(r.play_date),entry_code:str(r.entry_code),word_eu:str(r.word_eu).toUpperCase(),definition_eu:str(r.definition_eu),meaning_es:str(r.meaning_es),status:'published'};
}
export function parseKontsultaScenario(value:unknown): KontsultaScenario|null {
  const r=record(value);
  if(r.status!=='published'||r.reuse_checked!==true||!nonempty(r,['reviewed_at','code','specialty_code','source_code','source_title','source_locus','source_url','title_eu','title_es','context_eu','context_es','objective_eu','objective_es','level'])||!/^https:\/\//.test(str(r.source_url))||!['A2','B1','B2','C1','C2'].includes(str(r.level))||!['literal','adapted','original_from_source'].includes(str(r.origin)))return null;
  if(!Array.isArray(r.turns)||!Array.isArray(r.tasks)||r.turns.length<2||r.turns.length>30||!r.tasks.length||r.tasks.length>12)return null;
  const turns:KontsultaTurn[]=[];
  for(const raw of r.turns){
    const t=record(raw);
    if(!nonempty(t,['id','role','speaker_eu','speaker_es','text_eu','text_es'])||!['professional','patient','family','other'].includes(str(t.role))||turns.some(x=>x.id===str(t.id)))return null;
    turns.push({id:str(t.id),role:str(t.role) as KontsultaTurn['role'],speaker_eu:str(t.speaker_eu),speaker_es:str(t.speaker_es),text_eu:str(t.text_eu),text_es:str(t.text_es)});
  }
  const tasks:KontsultaTask[]=[];
  for(const raw of r.tasks){
    const t=record(raw);
    if(!nonempty(t,['id','target_turn_id','prompt_eu','prompt_es','correct_option_id','explanation_eu','explanation_es'])||tasks.some(x=>x.id===str(t.id))||!Array.isArray(t.options)||t.options.length!==3)return null;
    const target=turns.find(x=>x.id===str(t.target_turn_id));
    if(!target||target.role!=='professional'||turns.indexOf(target)<1)return null;
    const options=t.options.map(x=>({id:str(record(x).id),text_eu:str(record(x).text_eu)}));
    if(options.some(o=>!o.id||!o.text_eu)||new Set(options.map(o=>o.id)).size!==3||new Set(options.map(o=>o.text_eu.toLocaleLowerCase('eu').replace(/\s+/g,' '))).size!==3||options.find(o=>o.id===str(t.correct_option_id))?.text_eu!==target.text_eu)return null;
    tasks.push({id:str(t.id),target_turn_id:target.id,prompt_eu:str(t.prompt_eu),prompt_es:str(t.prompt_es),options,correct_option_id:str(t.correct_option_id),explanation_eu:str(t.explanation_eu),explanation_es:str(t.explanation_es)});
  }
  return {code:str(r.code),specialty_code:str(r.specialty_code),source_code:str(r.source_code),source_item_code:str(r.source_item_code)||undefined,source_title:str(r.source_title),source_locus:str(r.source_locus),source_url:str(r.source_url),origin:str(r.origin) as KontsultaScenario['origin'],title_eu:str(r.title_eu),title_es:str(r.title_es),context_eu:str(r.context_eu),context_es:str(r.context_es),objective_eu:str(r.objective_eu),objective_es:str(r.objective_es),level:str(r.level),turns,tasks,entry_codes:Array.isArray(r.entry_codes)?[...new Set(r.entry_codes.map(str).filter(Boolean))]:[],status:'published',reuse_checked:true,reviewed_at:str(r.reviewed_at)};
}
