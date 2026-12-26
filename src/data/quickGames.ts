import {releaseOrigin} from './lexicon/origin';
import {numberPictures} from '../../integrations/centros/catalog.mjs';
import {club,demo} from './clubApi';
import {dailySoup,isSoupWord,type SoupSource} from '../engines/dailySoup';
import {filterEligibleEntries} from './oposikAdapter';
import {practiceEligible} from './training';
import type {CorpusSnapshot} from '../types/osasun';

export function quickTerms(corpus:CorpusSnapshot,excludedCodes:string[],wide=false,soup=false,allowProvisionalSpecialties=releaseOrigin.has(corpus)){
  const seen=new Set<string>();
  return filterEligibleEntries(corpus,{excludedCodes,allowProvisionalSpecialties}).entries.filter(e=>{
    const word=e.lemma_eu.trim().normalize('NFC').toUpperCase();
    if(!practiceEligible(e)||(soup&&!isSoupWord(e.lemma_eu,e.entry_type))||(!wide&&!/^[A-ZÑ]{3,6}$/.test(word))||seen.has(word)||/^(sigla|acronimo|acrónimo|abreviatura)$/i.test(e.entry_type||''))return false;
    seen.add(word);return true;
  });
}
export function miniSoup(seed:string,terms:SoupSource['terms'],diagonals=true){
  const board=dailySoup(seed,{terms:terms.filter(t=>/^[A-ZÑ]{3,6}$/.test(t.eu.trim().toUpperCase()))},3,diagonals);
  return board?.words.length===3?board:null;
}
export type Riddle={
  weekly?:boolean;
  id:string;image:string;alt_eu:string;alt_es:string;answer:string;meaning_es:string;
  hint_eu:string;hint_es:string;explain_eu:string;explain_es:string;accepted?:string[];
};
export function parseRiddles(raw:unknown,base:string):Riddle[]{
  if(!Array.isArray(raw))return [];
  const ids=new Set<string>();
  return raw.flatMap(row=>{
    if(!row||!['id','image','alt_eu','alt_es','answer','meaning_es','hint_eu','hint_es','explain_eu','explain_es']
        .every(k=>typeof row[k]==='string'&&row[k].trim()&&row[k].length<1200)
        ||!/^[-_a-z0-9]+\.(webp|png|jpe?g)$/i.test(row.image)||ids.has(row.id)||row.answer.length>80)return [];
    ids.add(row.id);
    return [{...row,image:base+'/'+row.image,accepted:Array.isArray(row.accepted)?row.accepted.filter((s:unknown)=>typeof s==='string'&&s.trim()):[]}];
  });
}
export function riddleRoot(){
  const url=import.meta.env?.VITE_OSAHITZ_DEMO==='true'?'':import.meta.env?.VITE_REBUS_URL||import.meta.env?.VITE_OPOSIK_SUPABASE_URL;
  return url?url.replace(/\/$/,'')+'/storage/v1/object/public/osahitz-jeroglificos':'/jeroglificos';
}
export type ImageObject={name:string;version:number};
export function imageRiddles(objects:ImageObject[],root:string):Riddle[]{
  const cards=new Map<string,Riddle>();
  for(const {name,version,cardId} of numberPictures(objects)){
    const match=/^juegos\/([0-9]{3,5})__([a-z0-9]+(?:-[a-z0-9]+)*)(?:__([a-z0-9]+(?:-[a-z0-9]+)*))?_?\.(webp|png|jpe?g)$/.exec(name);
    if(!match||match[2].length>80)continue;
    const id=cardId!,answer=match[2].replaceAll('-',' '),meaning_es=match[3]?.replaceAll('-',' ')||'';
    const letters=answer.replaceAll(' ','').length,first=answer[0].toUpperCase();
    cards.set(id,{id,answer,meaning_es,image:root+'/'+name+'?v='+version,
      alt_eu:'Irudi bidezko asmakizuna '+id,alt_es:'Jeroglífico '+id,
      hint_eu:first+' letraz hasten da. '+letters+' letra ditu.',
      hint_es:'Empieza por '+first+' y tiene '+letters+' letras.',
      explain_eu:'Osatu esaldia eta irakurri ozen. Gogoratu hitza irudiarekin batera.',
      explain_es:'Lee la frase completa en voz alta. Intenta recordar la palabra junto a la imagen.'});
  }
  return [...cards.values()].sort((a,b)=>Number(a.id)-Number(b.id));
}
export function pickRiddle(cards:Riddle[],previous?:string){
  const pool=cards.length>1?cards.filter(c=>c.id!==previous):cards;
  return pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
}
export async function fetchRiddles(signal:AbortSignal,previous?:string){
  const root=riddleRoot();
  if(demo||root==='/jeroglificos'){
    const {default:examples}=await import('./jeroglificos.json');
    return parseRiddles(examples,'/jeroglificos');
  }
  return club<Riddle[]>('riddles',{previous},signal);
}

export function mergeRiddles(images:Riddle[],examples:Riddle[]){
  if(!images.length)return examples;
  const ids=new Set(images.map(x=>x.id));
  const merged=images.map(card=>{
    const reviewed=examples.find(x=>x.id===card.id&&x.answer===card.answer);
    return reviewed?{...reviewed,image:card.image}:card;
  });
  return [...merged,...examples.filter(x=>!ids.has(x.id))];
}
