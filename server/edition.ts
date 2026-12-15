import {createClient} from '@supabase/supabase-js';
import {createEmptyCorpus,mapOposikEntry,fetchPaginated,loadDailyWordleWithEntry} from '../src/data/oposikAdapter';
import {createEguneroChallenge,type EditionContext} from '../src/data/egunero';
import {leagueEdition} from '../src/data/league';
export async function publishedEdition(url:string,publishableKey:string,context:EditionContext) {
  const client=createClient(url,publishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const [rows,word]=await Promise.all([
    fetchPaginated<Record<string,unknown>>(client,'osasun_entries','code,lemma_eu,meaning_es,definition_eu,entry_type,editorial_state,status','code',{status:'published'}),
    loadDailyWordleWithEntry({url,publishableKey})
  ]);
  if(!word||!rows.length)throw Error('edition');
  const corpus=createEmptyCorpus();
  corpus.entries=rows.map(mapOposikEntry);
  corpus.dailyWordle=word.daily;
  const game=createEguneroChallenge(corpus,{...context,root:url+'/storage/v1/object/public/osahitz-jeroglificos'});
  return {...leagueEdition(game),game};
}
