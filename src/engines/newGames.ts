import {dailyCorpus,educationDecks,hasReview} from '../data/lexicon/origin';
import type { ClueItem, CorpusSnapshot, GameConfig, GameInstance, GameBoard, GradeResult, OsasunEntry, ValidationReport, KontsultaScenario } from '../types/osasun';
import { allGroupIds, BROAD_SPECIALTY_GROUPS, filterEligibleEntries, formatEntryProvenance, rootSpecialtyCode } from '../data/oposikAdapter';
import { STUDY_AREAS } from '../data/studyAreas';
import { madridDate, parseDailyWordle, parseKontsultaScenario } from '../data/activityRecords';
import { buildClueFields, createSeededRng, hasUsableDefinition, isValidDefinitionClue, normalizeAnswer, normalizePhrase, shortHash, shuffleDeterministic } from './prng';
import { formatClueText } from '../utils/clueFormatter';
import extraGuesses from '../data/lexicon/extraGuesses.json';
import { WORDLE_GENERAL_GUESSES } from '../data/wordleGeneral';

const translationMode=(corpus:CorpusSnapshot,config:GameConfig)=>
  hasReview(corpus)&&config.gameType==='hitz_loturak'&&config.includePhrases&&config.clueLang==='es';
const cue=(e:OsasunEntry)=>String(e.metadata?.translationCue||e.meaning_es).trim();

export function reviewedPairPool(corpus:CorpusSnapshot,config:GameConfig){
  if(!translationMode(corpus,config))return [];
  return filterEligibleEntries(corpus,{...config,study:true,includeDrafts:false}).entries
    .filter(e=>e.metadata?.linguisticPair===true&&!e.metadata.reviewHold&&e.status==='published'&&
      !['blocked','archived','draft','rejected'].includes(e.editorial_state)&&
      isValidDefinitionClue({clue:cue(e)},e.lemma_eu,'es'))
    .sort((a,b)=>a.code<b.code?-1:a.code>b.code?1:0);
}

// Deduplicate after the seeded shuffle so alternate senses remain playable.
// Don't offer two translations of the same headword on the same board.
function distinctPairs(shuffled:OsasunEntry[],count:number){
  const terms=new Set<string>(),meanings=new Set<string>(),roots=new Set<string>();
  const chosen:OsasunEntry[]=[];
  for(const entry of shuffled){
    const term=normalizeAnswer(entry.lemma_eu);
    const root=String(entry.metadata?.senseGroup||entry.metadata?.anchor||entry.code);
    const labels=[entry.meaning_es,cue(entry)].map(s=>normalizeAnswer(s.split(/[,(;]/)[0]));
    if(terms.has(term)||roots.has(root)||labels.some(l=>meanings.has(l)))continue;
    chosen.push(entry);
    roots.add(root);terms.add(term);
    for(const label of labels)meanings.add(label);
    if(chosen.length===count)break;
  }
  return chosen;
}

function definitions(corpus: CorpusSnapshot, config: GameConfig) {
  if(translationMode(corpus,config))return reviewedPairPool(corpus,config);
  const seenTerms = new Set<string>(), seenClues = new Set<string>();
  // The published dictionary is the editorial boundary used by the existing games.
  // Its free-form editorial notes are not a second, fabricated approval state.
  return filterEligibleEntries(corpus, {...config,includeDrafts:false}).entries.filter(e => e.status==='published').sort((a,b)=>a.code.localeCompare(b.code)).filter(e => {
    if (!config.includePhrases && e.metadata?.reviewUse!=='education' && !e.metadata?.practiceClinic && /[\s-]/.test(e.lemma_eu)) return false;
    if (!hasUsableDefinition(e, config.clueLang, config.difficulty)) return false;
    const term = normalizeAnswer(e.lemma_eu), clue = normalizeAnswer(formatClueText(buildClueFields(e, config.clueLang, config.difficulty), config.clueLang));
    if (!term || !clue || seenTerms.has(term) || seenClues.has(clue)) return false;
    seenTerms.add(term); seenClues.add(clue); return true;
  });
}
/** Clinical publication boundary plus a separately licensed general list.
 * The general list never participates in dailyRecord().
 */
/**
 * Explicitly reviewed 5-letter definite-singular (-a, mugatua singularra, Euskaltzaindia Hiztegia)
 * guesses derived from high-frequency 4-letter anatomical/clinical nouns.
 * Never used as daily solutions and always excluded if either the base or inflected lemma is held.
 */
export const WORDLE_REVIEWED_INFLECTIONS: readonly { form: string; base: string }[] = Object.freeze([
  { form: 'AZALA', base: 'AZAL' },
  { form: 'BEGIA', base: 'BEGI' },
  { form: 'BESOA', base: 'BESO' },
  { form: 'BURUA', base: 'BURU' },
  { form: 'ESKUA', base: 'ESKU' },
  { form: 'HITZA', base: 'HITZ' },
  { form: 'LEPOA', base: 'LEPO' },
  { form: 'MINAK', base: 'MIN' },
  { form: 'ODOLA', base: 'ODOL' },
  { form: 'ORPOA', base: 'ORPO' },
]);

/**
 * Curated standard 5-letter clinical Basque guesses documented in Euskaltzaindia Hiztegia /
 * Euskalterm that may be absent from the published clinical table. Guesses-only; never daily solutions.
 */
export const WORDLE_REVIEWED_MEDICAL_GUESSES: readonly string[] = Object.freeze([
  'SUERO',
]);

/**
 * Known corrupted transpositions or unlexicalized technical acronyms observed in upstream
 * entries that should never pollute Wordle's accepted Basque word list.
 */
export const WORDLE_EXCLUDED_FORMS: ReadonlySet<string> = new Set([
  'LMAUB', // Corrupted transposition of ALBUM observed in live published table
  'DICOM', // Unlexicalized medical imaging protocol acronym
]);

const ACRONYM_ENTRY_TYPES = new Set(['sigla', 'acronimo', 'acrónimo', 'acronym', 'abreviatura', 'abbreviation']);

export function wordleDictionary(corpus:CorpusSnapshot,length:number,extended=true):string[]{
  const clinical=new Set(filterEligibleEntries(dailyCorpus(corpus),{study:true}).entries
    .filter(e=>
      e.status==='published'&&
      e.lemma_eu.trim().length===length&&
      /^[A-Za-z]+$/.test(e.lemma_eu.trim())&&
      !ACRONYM_ENTRY_TYPES.has((e.entry_type||'').trim().toLowerCase())&&
      !WORDLE_EXCLUDED_FORMS.has(e.lemma_eu.trim().toUpperCase())
    )
    .map(e=>e.lemma_eu.trim().toUpperCase()));
  const held=new Set(corpus.entries.filter(e=>e.editorial_state==='blocked'||['blocked','archived'].includes(e.status)).map(e=>e.lemma_eu.trim().toUpperCase()));
  // Exact, individually selected inflected forms are guesses only. Never
  // generate suffix combinations or overwrite a saved edition's allowlist.
  const auxiliary=extended&&length===5?extraGuesses.filter(w=>!held.has(w)&&!WORDLE_EXCLUDED_FORMS.has(w)):[];
  const general=length===5?WORDLE_GENERAL_GUESSES.filter(word=>!WORDLE_EXCLUDED_FORMS.has(word)&&(!held.has(word)||clinical.has(word))):[];
  const inflected=length===5
    ? WORDLE_REVIEWED_INFLECTIONS
        .filter(({ form, base }) => !held.has(form) && !held.has(base))
        .map(({ form }) => form)
    : [];
  const medical=length===5
    ? WORDLE_REVIEWED_MEDICAL_GUESSES.filter((word) => !held.has(word))
    : [];
  return [...new Set([...clinical,...general,...inflected,...medical,...auxiliary])].sort();
}
export function isWordleGuessAllowed(board:import('../types/osasun').HitzEzkutuaBoard,guess:string):boolean{
  return /^[A-Z]+$/.test(guess)&&guess.length===board.length&&Array.isArray(board.allowedGuesses)&&board.allowedGuesses.includes(guess);
}
function dailyRecord(corpus:CorpusSnapshot){
  const daily=parseDailyWordle(corpus.dailyWordle);
  return daily && daily.play_date===madridDate() &&
    filterEligibleEntries(corpus,{study:true}).entries.some(e=>e.code===daily.entry_code&&e.status==='published'&&e.lemma_eu.trim().toUpperCase()===daily.word_eu) ? daily : null;
}
function scenarios(corpus:CorpusSnapshot,config:GameConfig):KontsultaScenario[]{
  const groups=config.selectedGroupIds||[];
  const explicit=config.selectedSpecialtyCodes||[];
  const all=!explicit.length&&allGroupIds().every(id=>groups.includes(id));
  const roots=new Set([...BROAD_SPECIALTY_GROUPS,...STUDY_AREAS].filter(g=>groups.includes(g.id)).flatMap(g=>g.roots));
  const excluded=new Set(config.excludedCodes||[]);
  const included=new Set(config.includedCodes||[]);
  return (corpus.consultations||[]).map(parseKontsultaScenario).filter((s):s is KontsultaScenario=>Boolean(s)).filter(s=>
    !s.entry_codes.some(c=>excluded.has(c)) &&
    (!config.restrictToIncludedCodes || s.entry_codes.some(c=>included.has(c))) &&
    (all || (explicit.length?explicit.some(c=>s.specialty_code===c||s.specialty_code.startsWith(c+'.')):roots.has(rootSpecialtyCode(s.specialty_code))))
  ).sort((a,b)=>a.code.localeCompare(b.code));
}
export function countNewGameEligible(corpus: CorpusSnapshot, config: GameConfig): number {
  if (config.gameType === 'hitz_ezkutua') return dailyRecord(corpus)?1:0;
  if (config.gameType === 'hitz_loturak') return definitions(corpus,config).length;
  return scenarios(corpus,config).reduce((n,s)=>n+s.tasks.length,0);
}

export type LetterFeedback = 'exact' | 'present' | 'absent';
/** Reserve exact matches before consuming unmatched occurrences. */
export function wordleFeedback(target: string, guess: string): LetterFeedback[] {
  const answer=normalizeAnswer(target),attempt=normalizeAnswer(guess);
  if(answer.length!==attempt.length)throw new Error('Invalid guess length');
  const remaining=new Map<string,number>(),marks:LetterFeedback[]=Array.from(attempt,()=> 'absent');
  for(let i=0;i<answer.length;i++){if(answer[i]===attempt[i])marks[i]='exact';else remaining.set(answer[i],(remaining.get(answer[i])||0)+1);}
  for(let i=0;i<attempt.length;i++){if(marks[i]==='exact')continue;const n=remaining.get(attempt[i])||0;if(n>0){marks[i]='present';remaining.set(attempt[i],n-1);}}
  return marks;
}
/** Keep the strongest known status for each key, including repeated letters. */
export function wordleKeyboardFeedback(target:string,guesses:readonly string[]):Record<string,LetterFeedback>{
  const result:Record<string,LetterFeedback>={};
  const rank:Record<LetterFeedback,number>={absent:0,present:1,exact:2};
  for(const guess of guesses){
    const marks=wordleFeedback(target,guess);
    for(let i=0;i<guess.length;i++){
      const letter=guess[i],mark=marks[i];
      if(result[letter]===undefined||rank[mark]>rank[result[letter]])result[letter]=mark;
    }
  }
  return result;
}
function entryClue(entry: OsasunEntry,id:string,label:string,config:GameConfig):ClueItem{
  return {id,label,...buildClueFields(entry,config.clueLang,config.difficulty),answer:entry.lemma_eu,original:entry.lemma_eu,explanation:entry.definition_eu+' · '+entry.meaning_es,sourceCode:entry.code,source:formatEntryProvenance(entry)};
}
function buildInstance(corpus:CorpusSnapshot,config:GameConfig,board:GameBoard,entries:OsasunEntry[],clues:ClueItem[],solutions:Record<string,string>,instructions_eu:string,instructions_es:string,actualCount=clues.length):GameInstance{
  const now=new Date().toISOString(),unique=[...new Map(entries.map(e=>[e.code,e])).values()];
  const {entrySpecialtiesMap}=filterEligibleEntries(corpus,config);
  return {id:board.kind==='hitz_ezkutua'?'WORDLE-'+board.playDate:'NEW-'+shortHash(config.gameType+'-'+config.seed+'-'+unique.map(e=>e.code).join(',')+'-'+clues.map(c=>c.id).join(',')),
    gameType:config.gameType,seed:config.seed,engineVersion:'2.0.0',title:config.title||config.gameType,instructions_eu,instructions_es,
    specialties:board.kind==='kontsulta'?[...new Set(board.cards.map(c=>c.specialtyCode))]:[...new Set(unique.flatMap(e=>entrySpecialtiesMap.get(e.code)||[]))],
    difficulty:config.difficulty,clueLang:config.clueLang,sourceMode:corpus.sourceMode,
    sourceTerms:unique.map(e=>({code:e.code,lemma_eu:e.lemma_eu,meaning_es:e.meaning_es,editorial_state:e.editorial_state,source:formatEntryProvenance(e)})),
    clues,board,solutions,explanations:clues.map(c=>({code:c.sourceCode,term:c.original,text:c.explanation,source:c.source})),
    editorialState:board.kind==='hitz_ezkutua'?'approved':'draft',editorialNotes:'',createdAt:now,updatedAt:now,configSnapshot:{...config,wordCount:actualCount,includeDrafts:false}};
}
export function generateNewGame(corpus:CorpusSnapshot,config:GameConfig):GameInstance{
  const rng=createSeededRng(config.seed);
  if(config.gameType==='hitz_ezkutua'){
    corpus=dailyCorpus(corpus);
    const daily=dailyRecord(corpus);
    if(!daily)throw new Error('Gaurko hitza ez dago argitaratuta / La palabra de hoy todavía no está publicada.');
    const entry=corpus.entries.find(e=>e.code===daily.entry_code)!;
    const e={...entry,lemma_eu:daily.word_eu.toLowerCase(),definition_eu:daily.definition_eu,meaning_es:daily.meaning_es};
    const canonical={...config,seed:'DAILY-'+daily.play_date,selectedGroupIds:allGroupIds(),selectedSpecialtyCodes:[],includedCodes:[],excludedCodes:[],restrictToIncludedCodes:false,allowProvisionalSpecialties:true,includePhrases:false,clueLang:'eu' as const,difficulty:'ertaina' as const};
    const clue=entryClue(e,'TARGET','1',canonical),word=daily.word_eu;
    const allowedGuesses=wordleDictionary(corpus,word.length);
    return buildInstance(corpus,canonical,{kind:'hitz_ezkutua',word,length:word.length,attempts:6,clue,playDate:daily.play_date,allowedGuesses},[e],[clue],{TARGET:word},
      'Asmatu gaurko osasun-hitza sei saiakeratan. Eguneko hitz bakarra da.',
      'Adivina la palabra sanitaria de hoy en seis intentos. Hay una sola palabra cada día.',word.length);
  }
  if(config.gameType==='hitz_loturak'){
    const pairs=translationMode(corpus,config);
    const count=Math.max(4,Math.min(8,Math.floor(config.wordCount||6)));
    const shuffled=shuffleDeterministic(definitions(corpus,config),rng);
    const entries=pairs||educationDecks.has(corpus.entries)?distinctPairs(shuffled,count):shuffled.slice(0,count);
    if(pairs&&entries.length<4)throw new Error('Zabaldu eremua gutxienez lau ordain izateko / Amplía el ámbito para reunir cuatro traducciones distintas.');
    if(entries.length<4)throw new Error('Gutxienez lau termino behar dira / Se necesitan cuatro términos publicados con definiciones distintas.');
    // Never use the anchor definition or a consultation-only clinical note
    // as a translation clue, hint, correction, export or saved explanation.
    const clues=entries.map((e,i):ClueItem=>pairs?{
      id:'P'+(i+1),label:String(i+1),clue:cue(e),original:e.lemma_eu,answer:e.lemma_eu,
      explanation:e.lemma_eu+' · '+e.meaning_es,sourceCode:e.code,source:'Osahitz · Ordainak · '+e.code
    }:entryClue(e,'P'+(i+1),String(i+1),config));
    const opaque=shuffleDeterministic(entries.map((_,i)=>'F'+(i+1)),rng);
    const tiles=entries.map((e,i)=>({id:opaque[i],term:e.lemma_eu,nextClue:i+1<entries.length?formatClueText(clues[i+1],config.clueLang):'',sourceCode:e.code}));
    const order=tiles.map(t=>t.id);
    return buildInstance(corpus,config,{kind:'hitz_loturak',startClue:formatClueText(clues[0],config.clueLang),tiles:shuffleDeterministic(tiles,rng),solutionOrder:order},entries,clues,Object.fromEntries(order.map((id,i)=>['P'+(i+1),id])),
      pairs?'Aukeratu gaztelaniazko pistari dagokion euskarazko ordaina. Jarraitu fitxaz fitxa katea osatu arte.':'Lotu hasierako definizioa dagokion hitzarekin. Fitxa bakoitzak hurrengo definizioa dauka. Osatu katea.',
      pairs?'Busca el equivalente en euskera de cada pista en castellano. Sigue las pistas hasta completar la cadena.':'Une la definición inicial con su término. Cada ficha contiene la siguiente definición. Completa la cadena.');
  }
  if(config.gameType!=='kontsulta')throw new Error('Unknown game');
  const pool=shuffleDeterministic(scenarios(corpus,config).flatMap(s=>s.tasks.map(task=>({s,task}))),rng);
  if(!pool.length)throw new Error('Ez dago argitaratutako egoerarik / No hay situaciones comunicativas publicadas para este ámbito.');
  const selected=pool.slice(0,Math.max(1,Math.floor(config.wordCount||12)));
  const cards=selected.map(({s,task})=>{
    const idx=s.turns.findIndex(t=>t.id===task.target_turn_id),target=s.turns[idx];
    const answer=target.text_eu;
    return {id:s.code+'::'+task.id,scenarioCode:s.code,entryCodes:s.entry_codes,specialtyCode:s.specialty_code,title_eu:s.title_eu,title_es:s.title_es,
      context_eu:s.context_eu,context_es:s.context_es,level:s.level,objective_eu:s.objective_eu,objective_es:s.objective_es,
      turns:s.turns.slice(0,idx),target_speaker_eu:target.speaker_eu,target_speaker_es:target.speaker_es,
      prompt_eu:task.prompt_eu,prompt_es:task.prompt_es,answer,answer_es:target.text_es,options:shuffleDeterministic(task.options.map(o=>o.text_eu),rng),
      explanation_eu:task.explanation_eu,explanation_es:task.explanation_es,sourceCode:s.source_code,sourceUrl:s.source_url,
      source:s.source_title+' · '+s.source_locus,origin:s.origin,message_es:task.prompt_es};
  });
  const clues=cards.map((c,i):ClueItem=>({id:c.id,label:String(i+1),clue:c.context_eu+' · '+c.turns.map(t=>t.speaker_eu+': '+t.text_eu).join(' / ')+' · '+c.prompt_eu,answer:c.answer,original:c.answer,explanation:c.explanation_eu+' · '+c.explanation_es,sourceCode:c.sourceCode,source:c.source}));
  const codes=new Set(selected.flatMap(p=>p.s.entry_codes));
  return buildInstance(corpus,config,{kind:'kontsulta',cards},corpus.entries.filter(e=>codes.has(e.code)&&e.status==='published'),clues,Object.fromEntries(cards.map(c=>[c.id,c.answer])),
    'Aukeratu elkarrizketako hurrengo esaldi egokia, helburu linguistikoaren arabera. Ez da erabaki klinikoen ebaluazioa.',
    'Selecciona la intervención que corresponde al objetivo lingüístico del diálogo. No se evalúan decisiones clínicas.');
}
function expectedAnswers(game:GameInstance):Record<string,string>{
  const b=game.board;
  if(b.kind==='hitz_ezkutua')return {TARGET:b.word};
  if(b.kind==='hitz_loturak')return Object.fromEntries(b.solutionOrder.map((id,i)=>['P'+(i+1),id]));
  if(b.kind==='kontsulta')return Object.fromEntries(b.cards.map(c=>[c.id,c.answer]));
  return {};
}
export function gradeNewGame(game:GameInstance,answers:Record<string,string>):GradeResult{
  const expected=expectedAnswers(game),itemResults:GradeResult['itemResults']={};
  let correct=0;
  for(const [key,value] of Object.entries(expected)){
    const given=answers[key]||'';
    const match=game.board.kind==='hitz_ezkutua'?normalizeAnswer(given)===value:game.board.kind==='hitz_loturak'?given===value:normalizePhrase(given)===normalizePhrase(value);
    itemResults[key]=!given?'empty':match?'correct':'wrong';if(match&&given)correct++;
  }
  const total=Object.keys(expected).length;return {total,correct,scorePct:total?Math.round(correct/total*100):0,itemResults};
}
export function validateNewGame(game:GameInstance):ValidationReport{
  const b=game.board,errors:string[]=[];
  if(b.kind!==game.gameType)errors.push('Game type and board mismatch.');
  const expected=expectedAnswers(game);
  if(!Object.keys(expected).length||Object.keys(game.solutions).length!==Object.keys(expected).length||Object.entries(expected).some(([k,v])=>game.solutions[k]!==v))errors.push('Inconsistent solutions.');
  if(b.kind==='hitz_ezkutua'){
    if(!/^[A-Z]{5,8}$/.test(b.word)||b.word.length!==b.length||b.attempts!==6||!/^\d{4}-\d{2}-\d{2}$/.test(b.playDate)||game.seed!=='DAILY-'+b.playDate||normalizeAnswer(b.clue.original)!==b.word||game.clues.length!==1||JSON.stringify(game.clues[0])!==JSON.stringify(b.clue)||!isValidDefinitionClue(b.clue,b.word,'eu'))errors.push('Invalid daily hidden word.');
    if(!Array.isArray(b.allowedGuesses)||!b.allowedGuesses.includes(b.word)||new Set(b.allowedGuesses).size!==b.allowedGuesses.length||b.allowedGuesses.some(w=>typeof w!=='string'||!isWordleGuessAllowed(b,w)))errors.push('Invalid daily dictionary.');
  }else if(b.kind==='hitz_loturak'){
    const tiles=new Map(b.tiles.map(t=>[t.id,t]));
    if(b.tiles.length<4||tiles.size!==b.tiles.length||b.solutionOrder.length!==tiles.size||new Set(b.solutionOrder).size!==tiles.size||b.solutionOrder.some(id=>!tiles.has(id))||game.clues.length!==tiles.size||b.startClue!==formatClueText(game.clues[0],game.clueLang))errors.push('Invalid domino chain.');
    else b.solutionOrder.forEach((id,i)=>{const tile=tiles.get(id)!,clue=game.clues[i];if(tile.term!==clue.original||normalizePhrase(clue.answer)!==normalizePhrase(tile.term)||tile.sourceCode!==clue.sourceCode||tile.nextClue!==(i+1<game.clues.length?formatClueText(game.clues[i+1],game.clueLang):'')||!isValidDefinitionClue(clue,tile.term,game.clueLang))errors.push('Inconsistent domino link.');});
  }else if(b.kind==='kontsulta'){
    if(!b.cards.length||new Set(b.cards.map(c=>c.id)).size!==b.cards.length||game.clues.length!==b.cards.length)errors.push('Invalid consultation.');
    b.cards.forEach((card,i)=>{if(!card.scenarioCode||!card.turns?.length||!card.prompt_eu||!card.prompt_es||!card.explanation_eu||!card.explanation_es||!card.source||!/^https:\/\//.test(card.sourceUrl)||card.options.length!==3||new Set(card.options.map(normalizePhrase)).size!==3||!card.options.includes(card.answer)||game.clues[i]?.answer!==card.answer||game.clues[i]?.sourceCode!==card.sourceCode)errors.push('Inconsistent consultation.');});
  }
  return {valid:errors.length===0,errors,warnings:[]};
}
