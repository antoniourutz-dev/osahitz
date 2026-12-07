/** Synthetic test-only activity records; not stored in Oposik and never shipped as content. */
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { madridDate } from '../src/data/activityRecords';
import type { CorpusSnapshot, KontsultaScenario } from '../src/types/osasun';
export function activityFixture():CorpusSnapshot{
  const c=buildDemoCorpus();
  const entry=c.entries[0]; // bihotz
  const scenario:KontsultaScenario={code:'TEST-SCENARIO',specialty_code:'cardiologia',source_code:'TEST-SOURCE',source_title:'Test fixture',source_locus:'Test only',source_url:'https://example.invalid/',origin:'adapted',title_eu:'Proba',title_es:'Prueba',context_eu:'Hizkuntza-proba.',context_es:'Prueba lingüística.',objective_eu:'Agurtzea.',objective_es:'Saludar.',level:'A2',entry_codes:[entry.code],status:'published',reuse_checked:true,reviewed_at:'2026-01-01T00:00:00Z',
    turns:[{id:'T1',role:'patient',speaker_eu:'Pazientea',speaker_es:'Paciente',text_eu:'Egun on.',text_es:'Buenos días.'},{id:'T2',role:'professional',speaker_eu:'Profesionala',speaker_es:'Profesional',text_eu:'Egun on, zer moduz?',text_es:'Buenos días, ¿qué tal?'}],
    tasks:[{id:'Q1',target_turn_id:'T2',prompt_eu:'Aukeratu agurra.',prompt_es:'Elige el saludo.',options:[{id:'A',text_eu:'Egun on, zer moduz?'},{id:'B',text_eu:'Arratsalde on.'},{id:'C',text_eu:'Gabon.'}],correct_option_id:'A',explanation_eu:'Goizeko agurra.',explanation_es:'Saludo de la mañana.'}]};
  const daily=c.entries.find(e=>e.lemma_eu==='eztul')!;
  return {...c,dailyWordle:{play_date:madridDate(),entry_code:daily.code,word_eu:daily.lemma_eu.toUpperCase(),definition_eu:daily.definition_eu,meaning_es:daily.meaning_es,status:'published'},consultations:[scenario]};
}
