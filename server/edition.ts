import {createClient} from '@supabase/supabase-js';
import {createEmptyCorpus,mapOposikEntry,fetchPaginated,loadDailyWordleWithEntry} from '../src/data/oposikAdapter';
import {createEguneroChallenge} from '../src/data/egunero';
import {leagueEdition} from '../src/data/league';
import {parseKontsultaScenario} from '../src/data/activityRecords';
export async function publishedEdition(url:string,publishableKey:string) {
  const client=createClient(url,publishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const [rows,dialogs,word]=await Promise.all([
    fetchPaginated<Record<string,unknown>>(client,'osasun_entries','code,lemma_eu,meaning_es,definition_eu,entry_type,editorial_state,status','code',{status:'published'}),
    fetchPaginated<Record<string,unknown>>(client,'osahitz_kontsulta_scenarios','*','code',{status:'published'}),
    loadDailyWordleWithEntry({url,publishableKey})
  ]);
  if(!word||!rows.length||!dialogs.length)throw Error('edition');
  const corpus=createEmptyCorpus();
  corpus.entries=rows.map(mapOposikEntry);
  corpus.dailyWordle=word.daily;
  corpus.consultations=dialogs.map(parseKontsultaScenario).filter(s=>s!==null);
  const game=createEguneroChallenge(corpus);
  return {...leagueEdition(game),game};
}
