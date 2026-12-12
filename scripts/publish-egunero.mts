// Run in a trusted scheduled job. The secret is only for the separate league project.
import {loadCorpus,loadDailyWordleWithEntry} from '../src/data/oposikAdapter.ts';
import {createEguneroChallenge} from '../src/data/egunero.ts';
import {leagueEdition} from '../src/data/league.ts';
import {createClient} from '@supabase/supabase-js';
function env(name:string){
  const value=process.env[name]?.trim();
  if(!value)throw new Error('Missing '+name);
  return value;
}
const source={url:env('VITE_OPOSIK_SUPABASE_URL'),publishableKey:env('VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY')};
const target=env('VITE_LEAGUE_URL');
if(new URL(source.url).origin===new URL(target).origin)throw new Error('Use an isolated league project');
const [{corpus},word]=await Promise.all([loadCorpus(source),loadDailyWordleWithEntry(source)]);
if(corpus.sourceMode!=='oposik'||!word)throw new Error('No published edition');
const entries=word.entry&&!corpus.entries.some(e=>e.code===word.entry?.code)?[...corpus.entries,word.entry]:corpus.entries;
const payload=leagueEdition(createEguneroChallenge({...corpus,entries,dailyWordle:word.daily}));
const client=createClient(target,env('LEAGUE_SERVER_KEY'),{auth:{persistSession:false}});
const {error}=await client.rpc('egunero_publish',{payload});
if(error)throw new Error('Cannot freeze edition: '+error.code);
console.log(payload.date,payload.challenge);
