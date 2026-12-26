import type {CorpusSnapshot,OsasunEntry} from '../../types/osasun';
import clues from './clues.json';
import terms from './terms.json';
import daily from './daily.json';
import reference from './reference.json';
import anchors from './anchors.json';

const fixes=new Map(clues.map(([code,lemma,before,after])=>[code,{lemma,before,after}]));
const dailyForms=new Map(daily.map(([code,word])=>[code,word]));
const consultationOnly=new Set(reference);
const images=new Map(anchors.map(([label,code,lemma])=>[label,{code,lemma}]));
const normalize=(s:string)=>s.toLowerCase().replace(/[-_ ]+/g,' ').trim();
const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
const yes=(v:unknown)=>v===true||v==='true';
const no=(v:unknown)=>v===false||v==='false';

export function eligibleSolution(e:OsasunEntry){
  const m=e.metadata;
  return dailyForms.get(e.code)===e.lemma_eu.trim().toLowerCase()&&e.status==='published'&&
    !['blocked','archived','draft','rejected'].includes(e.editorial_state)&&
    !m?.sourceDefinitionRestricted&&!m?.referenceOnly&&m?.wordle_role==='clinical_candidate'&&yes(m.wordle_candidate_owner_approved)&&
    yes(m.publication_authorized)&&!no(m.daily_solution_approved)&&
    !!e.meaning_es.trim()&&!!e.definition_eu.trim()&&!fold(e.definition_eu).includes(fold(e.lemma_eu));
}

export function linkImage(label:string,index:Map<string,OsasunEntry>){
  const ref=images.get(normalize(label)),entry=ref&&index.get(ref.code);
  return entry&&entry.status==='published'&&!['blocked','archived','draft','rejected'].includes(entry.editorial_state)&&
    normalize(entry.lemma_eu)===normalize(ref.lemma)?entry:undefined;
}

// The pairs shared a literal clue. Keep both IDs for bookmarked entries and
// histories, but teach the second in a distinct professional context.
const contexts=new Map([
 ['OS-V028',['garbitu','Eskuetatik zikinkeria kentzea, adibidez, ura eta xaboia erabiliz.','Eskuak garbitu ditut.','Me he lavado las manos.']],
 ['OS-V029',['deitu','Hitzordua eskatzeko, esaterako, telefono bidez harremanetan jartzea.','Osasun-zentrora deitu dut.','He llamado al centro de salud.']],
 ['OS-V033',['laxatu','Ariketa baten ostean, giharrak tentsiorik gabe uztea.','Sorbaldetako muskuluak laxatu ditu.','Ha relajado los músculos de los hombros.']],
 ['OS-V035',['jaso','Kontsultan adierazitako datuak idatziz erregistratzea.','Erizainak datuak fitxan jaso ditu.','La enfermera ha anotado los datos en la ficha.']],
 ['OS-G14-2C12DD70FFAC7A0061',['ahitu','Nekearen ondorioz indarrik gabe geratzea.','Ibilaldi luzeak indarrak ahitu dizkit.','La caminata me ha dejado sin fuerzas.']],
]);
export function reviseEntry(e:OsasunEntry):OsasunEntry {
  const fix=fixes.get(e.code),usage=contexts.get(e.code);
  const x={...e};
  if(fix&&fix.lemma===e.lemma_eu&&fix.before.trim()===e.definition_eu.trim())x.definition_eu=fix.after;
  if(usage&&usage[0]===e.lemma_eu){
    x.definition_eu=usage[1];
    x.metadata={...x.metadata,examplePair:usage.slice(2),contextSense:true};
  }
  if(consultationOnly.has(e.code)||no(e.metadata?.publication_authorized))
    x.metadata={...x.metadata,referenceOnly:true};
  return x;
}
export function coreEntries(corpus:CorpusSnapshot){
  const entries=corpus.entries.map(reviseEntry);
  const known=new Set(entries.map(e=>e.code));
  for(const [id,lemma_eu,meaning_es,anchor,definition_eu,eu,es,category_general] of terms){
    const code='OH26-'+id;
    if(known.has(code))continue;
    entries.push({code,lemma_eu,meaning_es,definition_eu,category_general,entry_type:'term',
      status:'published',editorial_state:'reviewed',source_ref:'Osahitz · 2026.12',
      metadata:{anchor,examplePair:[eu,es],supplement:true}});
  }
  return entries;
}
