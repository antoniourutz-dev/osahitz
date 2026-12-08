import type { CorpusSnapshot, HitzEzkutuaBoard, OsasunEntry } from '../types/osasun';
import { filterEligibleEntries, formatEntryProvenance } from './oposikAdapter';
import { eligibleForDailySolution } from './gameLexicon';
import { buildClueFields, createSeededRng, hasUsableDefinition, shuffleDeterministic } from '../engines/prng';
import { wordleDictionary } from '../engines/newGames';
import { madridDate } from './activityRecords';

export interface PracticeIdentity { id: string; entryCode: string }
export const PRACTICE_ACTIVE_KEY='osahitz_wordle_training_active_v1';
export const PRACTICE_SESSION_PREFIX='osahitz_wordle_training_session_v1:';
export function trainingCandidates(corpus: CorpusSnapshot, forbiddenWord = ''): OsasunEntry[] {
 const seen=new Set<string>();
 return filterEligibleEntries(corpus).entries.sort((a,b)=>a.code.localeCompare(b.code)).filter(e=>{
  const word=e.lemma_eu.trim().toUpperCase();
  if(e.status!=='published'||!eligibleForDailySolution(e,corpus.sourceMode==='demo')||!/^[A-Z]{5}$/.test(word)||word===forbiddenWord.toUpperCase()||seen.has(word)||!hasUsableDefinition(e,'eu','ertaina'))return false;
  seen.add(word);return true;
 });
}
export function readPracticeIdentity(storage:Pick<Storage,'getItem'>):PracticeIdentity|null{
 try{const x=JSON.parse(storage.getItem(PRACTICE_ACTIVE_KEY)||'null');
  return x&&typeof x.id==='string'&&/^TRAIN-[a-zA-Z0-9-]{1,100}$/.test(x.id)&&typeof x.entryCode==='string'?{id:x.id,entryCode:x.entryCode}:null;
 }catch{return null;}
}
export function practiceBoard(corpus:CorpusSnapshot,identity:PracticeIdentity,forbiddenWord=''):HitzEzkutuaBoard|null{
 const entry=trainingCandidates(corpus,forbiddenWord).find(e=>e.code===identity.entryCode);
 if(!entry)return null;
 const word=entry.lemma_eu.trim().toUpperCase(),allowedGuesses=wordleDictionary(corpus,5);
 if(!allowedGuesses.includes(word))return null;
 const fields=buildClueFields(entry,'eu','ertaina');
 return {kind:'hitz_ezkutua',word,length:5,attempts:6,playDate:madridDate(),allowedGuesses,clue:{id:'TARGET',label:'1',...fields,answer:word,original:entry.lemma_eu,explanation:fields.definition_eu+' · '+fields.translation_es,sourceCode:entry.code,source:formatEntryProvenance(entry)}};
}
export function selectPractice(corpus:CorpusSnapshot,id:string,forbiddenWord='',previousCode=''):PracticeIdentity|null{
 const candidates=trainingCandidates(corpus,forbiddenWord);
 const alternatives=candidates.filter(e=>e.code!==previousCode);
 const chosen=shuffleDeterministic(alternatives.length?alternatives:candidates,createSeededRng(id))[0];
 return chosen?{id,entryCode:chosen.code}:null;
}
