/** Entirely synthetic fixture, never imported from src or shipped in dist. */
import { buildDemoCorpus } from '../src/data/demoCorpus';
import type { CorpusSnapshot, KontsultaScenario, OsasunEntry, OsasunItem } from '../src/types/osasun';
export function harreraFixture(): CorpusSnapshot {
  const base=buildDemoCorpus();
  const key=(i:number)=>'TEST-HARRERA-'+String(i).padStart(2,'0');
  const entries:OsasunEntry[]=Array.from({length:12},(_,i)=>({code:key(i+1),lemma_eu:'integrazio-proba '+String(i+1).padStart(2,'0'),meaning_es:'Prueba de integración '+String(i+1).padStart(2,'0'),definition_eu:'Probarako hitza.',entry_type:'term',category_general:'Test',editorial_state:'reviewed',status:'published'}));
  const item=(n:number,kind:'example'|'collocation'):OsasunItem=>({id:'TEST-'+kind+'-'+n,entry_code:key((n-1)%12+1),item_type:kind,text_eu:'Probarako '+kind+' '+n,text_es:'Texto sintético '+kind+' '+n,validation_state:'reviewed',status:'published'});
  const examples=Array.from({length:37},(_,i)=>item(i+1,'example'));
  examples[0]={...examples[0],related_entry_code:key(2),validation:{dictionary_secondary_approved:true}};
  const collocations=Array.from({length:8},(_,i)=>item(i+1,'collocation'));
  const items=[...examples,...collocations,
    {...item(99,'example'),id:'TEST-DRAFT-ITEM',text_eu:'EZ ARGITARATU',text_es:'NO PUBLICAR BORRADOR',status:'draft'},
    {...item(97,'example'),id:'TEST-UNREVIEWED',entry_code:key(1),validation_state:'pending'},
    {...item(98,'example'),id:'TEST-DENIED',entry_code:key(1),validation:{publication_authorized:false}},
    {...item(96,'example'),id:'TEST-CONTEXT',entry_code:key(1),validation:{dictionary_context_only:true}},
    {...item(95,'example'),id:'TEST-INVALID-SENSE',entry_code:key(1),sense_code:'NOT-PUBLIC'},
    {...item(94,'example'),id:'TEST-NO-SECONDARY',entry_code:key(1),related_entry_code:key(2)},
  ];
  // Last item is legitimate on its primary entry, but not on the secondary.
  const scenarios:KontsultaScenario[]=entries.map((e,i)=>({
    code:'TEST-SCENARIO-'+(i+1),specialty_code:'comunicacion_clinica',source_code:'TEST-SOURCE',source_item_code:'TEST-ORIGIN-'+(i+1),source_title:'Fuente sintética',source_locus:'PDF 1 · Test',source_url:'https://example.invalid/',origin:'original_from_source',title_eu:'Proba '+(i+1),title_es:'Caso sintético '+String(i+1).padStart(2,'0'),context_eu:'Probarako testuingurua.',context_es:'Contexto de prueba.',objective_eu:'Agurtzea.',objective_es:'Saludar.',level:'B1',entry_codes:[e.code],status:'published',reuse_checked:true,reviewed_at:'2026-01-01T00:00:00Z',
    turns:[{id:'T1',role:'patient',speaker_eu:'Erabiltzailea',speaker_es:'Usuario/a',text_eu:'Egun on.',text_es:'Buenos días.'},{id:'T2',role:'professional',speaker_eu:'Harreragilea',speaker_es:'Recepción',text_eu:'Egun on, zer moduz?',text_es:'Buenos días, ¿qué tal?'}],
    tasks:[{id:'Q1',target_turn_id:'T2',prompt_eu:'Aukeratu agurra.',prompt_es:'Elige el saludo.',options:[{id:'A',text_eu:'Egun on, zer moduz?'},{id:'B',text_eu:'Arratsalde on.'},{id:'C',text_eu:'Gabon.'}],correct_option_id:'A',explanation_eu:'Goizeko agurra.',explanation_es:'Saludo de la mañana.'}]
  }));
  const invalidScenarios=[
    {...scenarios[0],code:'TEST-DRAFT-SCENARIO',title_es:'NO PUBLICAR ESCENARIO',status:'draft'},
    {...scenarios[0],code:'TEST-UNCHECKED-SCENARIO',reuse_checked:false},
    {...scenarios[0],code:'TEST-NOREVIEW-SCENARIO',reviewed_at:''}
  ] as unknown as KontsultaScenario[];
  return {...base,entries:[...base.entries,...entries],assignments:[...base.assignments,...entries.map(e=>({entry_code:e.code,specialty_code:'comunicacion_clinica',review_state:'approved'}))],items,
    sources:[{code:'TEST-SOURCE',title:'Fuente sintética',status:'published',url:'https://example.invalid/'},{code:'TEST-DRAFT-SOURCE',title:'FUENTE NO PUBLICADA',status:'draft'}],
    evidence:[{id:'TEST-EVIDENCE',entry_code:key(1),source_code:'TEST-SOURCE',target_type:'item',target_code:examples[0].id,source_locus:'PDF 1 · Test',status:'published'}, {id:'TEST-PRIVATE-EVIDENCE',entry_code:key(1),source_code:'TEST-SOURCE',target_type:'item',target_code:examples[0].id,source_locus:'EVIDENCIA NO PUBLICADA',status:'draft'}, {id:'TEST-PRIVATE-SOURCE',entry_code:key(1),source_code:'TEST-DRAFT-SOURCE',target_type:'item',target_code:examples[0].id,source_locus:'TEST',status:'published'}],
    consultations:[...scenarios,...invalidScenarios]};
}
