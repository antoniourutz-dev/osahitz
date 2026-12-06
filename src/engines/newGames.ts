import type { ClueItem, CorpusSnapshot, GameConfig, GameInstance, GameBoard, GradeResult, OsasunEntry, ValidationReport } from '../types/osasun';
import { filterEligibleEntries, formatEntryProvenance, getValidItems } from '../data/oposikAdapter';
import { buildClueFields, createSeededRng, hasUsableDefinition, normalizeAnswer, normalizePhrase, shortHash, shuffleDeterministic } from './prng';
import { formatClueText } from '../utils/clueFormatter';

type Phrase = { entry: OsasunEntry; eu: string; es: string; itemId?: string };
const strictConfig = (config: GameConfig) => ({ ...config, includeDrafts: false, allowProvisionalSpecialties: false });

function approvedEntries(corpus: CorpusSnapshot, config: GameConfig) {
  return filterEligibleEntries(corpus, strictConfig(config)).entries.filter(e =>
    e.status === 'published' && ['approved', 'reviewed', 'published'].includes(e.editorial_state) &&
    e.need_independent_review !== true && e.lemma_eu.trim() && e.meaning_es.trim()
  ).sort((a,b) => a.code.localeCompare(b.code));
}

function definitions(corpus: CorpusSnapshot, config: GameConfig) {
  const seenTerms = new Set<string>(), seenClues = new Set<string>();
  return approvedEntries(corpus, config).filter(e => {
    if (!config.includePhrases && /[\s-]/.test(e.lemma_eu)) return false;
    if (!hasUsableDefinition(e, config.clueLang, config.difficulty)) return false;
    const term = normalizeAnswer(e.lemma_eu), clue = normalizeAnswer(formatClueText(buildClueFields(e, config.clueLang, config.difficulty), config.clueLang));
    if (!term || !clue || seenTerms.has(term) || seenClues.has(clue)) return false;
    seenTerms.add(term); seenClues.add(clue); return true;
  });
}

function wordLength(config: GameConfig) {
  return Math.max(5, Math.min(8, Math.floor(config.wordCount || 5)));
}

function wordleCandidates(corpus: CorpusSnapshot, config: GameConfig) {
  return definitions(corpus, config).filter(e => /^[A-Za-z]+$/.test(e.lemma_eu) && e.lemma_eu.length === wordLength(config));
}

function phraseCandidates(corpus: CorpusSnapshot, config: GameConfig): Phrase[] {
  const entries = approvedEntries(corpus, config);
  const byCode = new Map(entries.map(e => [e.code, e]));
  const result: Phrase[] = [];
  const seenEu = new Set<string>(), seenEs = new Set<string>();
  const add = (p: Phrase) => {
    const eu = p.eu.trim(), es = p.es.trim();
    const ne = normalizePhrase(eu), ns = normalizePhrase(es);
    if (!eu || !es || /[_↔]/.test(eu + es) || !/\s/.test(eu) || seenEu.has(ne) || seenEs.has(ns)) return;
    if (eu.length > 200 || es.length > 200) return;
    seenEu.add(ne); seenEs.add(ns); result.push({...p, eu, es});
  };
  for (const item of getValidItems(corpus, strictConfig(config)).slice().sort((a,b) => a.id.localeCompare(b.id))) {
    const entry = byCode.get(item.entry_code);
    if (entry && ['dialogue','example','collocation'].includes(item.item_type)) add({entry, eu:item.text_eu || '', es:item.text_es || '', itemId:item.id});
  }
  for (const entry of entries) {
    if (['phrase','collocation'].includes(entry.entry_type)) add({entry, eu:entry.lemma_eu, es:entry.meaning_es});
  }
  return result;
}

export function countNewGameEligible(corpus: CorpusSnapshot, config: GameConfig): number {
  if (config.gameType === 'hitz_ezkutua') return wordleCandidates(corpus,config).length;
  if (config.gameType === 'hitz_loturak') return definitions(corpus,config).length;
  return phraseCandidates(corpus,config).length;
}

export type LetterFeedback = 'exact' | 'present' | 'absent';
/** First reserve exact matches, then consume remaining letters exactly once. */
export function wordleFeedback(target: string, guess: string): LetterFeedback[] {
  const answer = normalizeAnswer(target), attempt = normalizeAnswer(guess);
  if (answer.length !== attempt.length) throw new Error('Invalid guess length');
  const remaining = new Map<string, number>();
  const marks: LetterFeedback[] = Array.from(attempt, () => 'absent');
  for (let i=0;i<answer.length;i++) {
    if (answer[i] === attempt[i]) marks[i] = 'exact';
    else remaining.set(answer[i], (remaining.get(answer[i]) || 0) + 1);
  }
  for (let i=0;i<attempt.length;i++) {
    if (marks[i] === 'exact') continue;
    const count = remaining.get(attempt[i]) || 0;
    if (count > 0) { marks[i] = 'present'; remaining.set(attempt[i],count-1); }
  }
  return marks;
}

function entryClue(entry: OsasunEntry, id: string, label: string, config: GameConfig): ClueItem {
  return { id,label,...buildClueFields(entry,config.clueLang,config.difficulty),answer:entry.lemma_eu,original:entry.lemma_eu,
    explanation:entry.definition_eu+' · '+entry.meaning_es,sourceCode:entry.code,source:formatEntryProvenance(entry) };
}

function buildInstance(corpus: CorpusSnapshot, config: GameConfig, board: GameBoard, entries: OsasunEntry[], clues: ClueItem[],
  solutions: Record<string,string>, instructions_eu: string, instructions_es: string, itemIds = new Map<string,string[]>(), actualCount = clues.length): GameInstance {
  const now = new Date().toISOString();
  const unique = [...new Map(entries.map(e=>[e.code,e])).values()];
  const { entrySpecialtiesMap } = filterEligibleEntries(corpus,strictConfig(config));
  return {
    id: 'NEW-'+shortHash(config.gameType+'-'+config.seed+'-'+unique.map(e=>e.code).join(',')),
    gameType:config.gameType, seed:config.seed, engineVersion:'1.0.0', title:config.title || config.gameType,
    instructions_eu,instructions_es,
    specialties:[...new Set(unique.flatMap(e=>entrySpecialtiesMap.get(e.code)||[]))],
    difficulty:config.difficulty,clueLang:config.clueLang,sourceMode:corpus.sourceMode,
    sourceTerms:unique.map(e=>({code:e.code,lemma_eu:e.lemma_eu,meaning_es:e.meaning_es,editorial_state:e.editorial_state,
      source:formatEntryProvenance(e),item_ids:itemIds.get(e.code)})),
    clues,board,solutions,
    explanations:clues.map(c=>({code:c.sourceCode,term:c.original,text:c.explanation,source:c.source})),
    editorialState:'draft',editorialNotes:'',createdAt:now,updatedAt:now,
    configSnapshot:{...config,wordCount:actualCount,includeDrafts:false,allowProvisionalSpecialties:false}
  };
}

export function generateNewGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const rng = createSeededRng(config.seed);
  if (config.gameType === 'hitz_ezkutua') {
    const e = shuffleDeterministic(wordleCandidates(corpus,config),rng)[0];
    if (!e) throw new Error('Ez dago luzera horretako hitz egokirik / No hay términos revisados de esa longitud.');
    const clue = entryClue(e,'TARGET','1',config);
    const word = normalizeAnswer(e.lemma_eu);
    return buildInstance(corpus,config,{kind:'hitz_ezkutua',word,length:word.length,attempts:6,clue},[e],[clue],{TARGET:word},
      'Asmatu osasun-hitza sei saiakeratan. Letra bakoitzaren koloreak eta ikurrak kokapena adierazten dute. Paperean, erabili definizioa.',
      'Adivina el término sanitario en seis intentos. El color y símbolo de cada letra indican su posición. En papel, usa la definición.',
      undefined,word.length);
  }
  if (config.gameType === 'hitz_loturak') {
    const e = shuffleDeterministic(definitions(corpus,config),rng).slice(0,Math.max(4,Math.min(8,Math.floor(config.wordCount||6))));
    if (e.length < 4) throw new Error('Gutxienez lau termino behar dira / Se necesitan cuatro términos revisados con definiciones distintas.');
    const clues = e.map((entry,i)=>entryClue(entry,'P'+(i+1),String(i+1),config));
    // Each tile carries the term matching the previous clue and the next clue.
    const tiles = e.map((entry,i)=>({id:'T'+(i+1),term:entry.lemma_eu,
      nextClue:i+1<e.length ? formatClueText(clues[i+1],config.clueLang) : '',
      sourceCode:entry.code}));
    // Give each tile an opaque ID and scramble its order without changing its links.
    const opaque = shuffleDeterministic(tiles.map((_,i)=>'F'+(i+1)),rng);
    const renamed = tiles.map((t,i)=>({...t,id:opaque[i]}));
    const order = renamed.map(t=>t.id);
    const solutions = Object.fromEntries(order.map((id,i)=>['P'+(i+1),id]));
    return buildInstance(corpus,config,{kind:'hitz_loturak',startClue:formatClueText(clues[0],config.clueLang),
      tiles:shuffleDeterministic(renamed,rng),solutionOrder:order},e,clues,solutions,
      'Lotu hasierako definizioa dagokion hitzarekin. Fitxa bakoitzak hurrengo definizioa dauka. Osatu katea.',
      'Une la definición inicial con su término. Cada ficha contiene la siguiente definición. Completa la cadena.');
  }
  if (config.gameType !== 'kontsulta') throw new Error('Unknown game');
  const pool = shuffleDeterministic(phraseCandidates(corpus,config),rng);
  if (pool.length < 3) throw new Error('Ez dago nahikoa esamolde berrikusirik / No hay suficientes expresiones bilingües revisadas.');
  const selected = pool.slice(0,Math.max(3,Math.min(6,Math.floor(config.wordCount||4))));
  const cards = selected.map((p,i)=>{
    const alternatives = shuffleDeterministic(pool.filter(q=>q.eu!==p.eu && q.es!==p.es),rng).slice(0,2);
    return {id:'K'+(i+1),message_es:p.es,answer:p.eu,options:shuffleDeterministic([p.eu,...alternatives.map(q=>q.eu)],rng),
      explanation_eu:'Euskarazko ordaina: '+p.eu,explanation_es:'Equivalente en euskera: '+p.eu+' · '+p.es,
      sourceCode:p.entry.code,itemId:p.itemId,source:formatEntryProvenance(p.entry)};
  });
  const clues = cards.map((c,i):ClueItem=>({id:c.id,label:String(i+1),clue:c.message_es,answer:c.answer,original:c.answer,
    explanation:c.explanation_es,sourceCode:c.sourceCode,source:c.source}));
  const ids = new Map<string,string[]>();
  selected.forEach(p=>{ if(p.itemId)ids.set(p.entry.code,[...(ids.get(p.entry.code)||[]),p.itemId]); });
  return buildInstance(corpus,config,{kind:'kontsulta',cards},selected.map(p=>p.entry),clues,Object.fromEntries(cards.map(c=>[c.id,c.answer])),
    'Hautatu egoera bakoitzeko euskarazko ordaina. Hizkuntza-ariketa da, ez erabaki klinikoen ebaluazioa.',
    'Selecciona la expresión equivalente en euskera para cada mensaje profesional. Es una actividad de idioma, no de decisiones clínicas.',ids);
}

function expectedAnswers(game: GameInstance): Record<string,string> {
  const b=game.board;
  if(b.kind==='hitz_ezkutua')return {TARGET:b.word};
  if(b.kind==='hitz_loturak')return Object.fromEntries(b.solutionOrder.map((id,i)=>['P'+(i+1),id]));
  if(b.kind==='kontsulta')return Object.fromEntries(b.cards.map(c=>[c.id,c.answer]));
  return {};
}

export function gradeNewGame(game:GameInstance,answers:Record<string,string>):GradeResult {
  const expected=expectedAnswers(game),itemResults:GradeResult['itemResults']={};
  let correct=0;
  for(const [key,value] of Object.entries(expected)){
    const given=answers[key]||'';
    const match=game.board.kind==='hitz_ezkutua'?normalizeAnswer(given)===value:game.board.kind==='hitz_loturak'?given===value:normalizePhrase(given)===normalizePhrase(value);
    itemResults[key]=!given?'empty':match?'correct':'wrong';
    if(match&&given)correct++;
  }
  const total=Object.keys(expected).length;
  return {total,correct,scorePct:total?Math.round(correct/total*100):0,itemResults};
}

export function validateNewGame(game:GameInstance):ValidationReport {
  const b=game.board,errors:string[]=[];
  if(b.kind!==game.gameType)errors.push('Game type and board mismatch.');
  const expected=expectedAnswers(game);
  if(!Object.keys(expected).length || Object.keys(game.solutions).length!==Object.keys(expected).length ||
    Object.entries(expected).some(([k,v])=>game.solutions[k]!==v)) errors.push('Inconsistent solutions.');
  if(b.kind==='hitz_ezkutua'){
    if(!/^[A-Z]{5,8}$/.test(b.word)||b.word.length!==b.length||b.attempts!==6||normalizeAnswer(b.clue.original)!==b.word||
      game.clues.length!==1||JSON.stringify(game.clues[0])!==JSON.stringify(b.clue)) errors.push('Invalid hidden word.');
  } else if(b.kind==='hitz_loturak'){
    const tiles=new Map(b.tiles.map(t=>[t.id,t]));
    if(b.tiles.length<4||tiles.size!==b.tiles.length||b.solutionOrder.length!==tiles.size||
      new Set(b.solutionOrder).size!==tiles.size||b.solutionOrder.some(id=>!tiles.has(id))||game.clues.length!==tiles.size||
      b.startClue!==formatClueText(game.clues[0],game.clueLang))errors.push('Invalid domino chain.');
    else b.solutionOrder.forEach((id,i)=>{
      const tile=tiles.get(id)!;
      if(tile.term!==game.clues[i].original||tile.sourceCode!==game.clues[i].sourceCode||
        tile.nextClue!==(i+1<game.clues.length?formatClueText(game.clues[i+1],game.clueLang):''))errors.push('Inconsistent domino link.');
    });
  } else if(b.kind==='kontsulta'){
    if(b.cards.length<3||new Set(b.cards.map(c=>c.id)).size!==b.cards.length||game.clues.length!==b.cards.length)errors.push('Invalid consultation.');
    b.cards.forEach((card,i)=>{
      if(card.options.length!==3||new Set(card.options.map(normalizePhrase)).size!==3||!card.options.includes(card.answer)||
        game.clues[i]?.answer!==card.answer||game.clues[i]?.clue!==card.message_es)errors.push('Inconsistent language options.');
    });
  }
  return {valid:errors.length===0,errors,warnings:[]};
}
