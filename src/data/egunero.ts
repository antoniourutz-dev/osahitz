import type { EguneroSession } from '../storage/egunero';
import type { CorpusSnapshot, GameConfig, HitzEzkutuaBoard, KontsultaBoard } from '../types/osasun';
import { madridDate, parseKontsultaScenario } from './activityRecords';
import { allGroupIds } from './oposikAdapter';
import { generateNewGame } from '../engines/newGames';
import { shortHash } from '../engines/prng';
import { buildVisualCrossword, practiceVisualCards, visualCards, visualCardsConflict, visualGridWord, visualPairs, type VisualCrossword, type VisualPairRound } from './visualLexicon';

export interface EguneroChallenge {
  date: string;
  id: string;
  wordle: HitzEzkutuaBoard;
  crossword: VisualCrossword;
  question: KontsultaBoard['cards'][number];
  pairs: VisualPairRound;
}

/** Daily, language-independent seed; existing publication and visual eligibility rules remain authoritative. */
export function createEguneroChallenge(corpus: CorpusSnapshot): EguneroChallenge {
  const date = madridDate();
  const seed = 'EGUNERO-v1:' + date;
  const config: GameConfig = {
    gameType: 'hitz_ezkutua', title: 'Osahitz Egunero', seed, selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [],
    wordCount: 1, difficulty: 'ertaina', clueLang: 'eu', includePhrases: false,
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
  };
  const wordle = generateNewGame(corpus, config).board;
  // Prefer questions with short existing context, without trimming dialogue or
  // inventing new clinical content. If none qualifies, retain the original pool.
  const shortConsultations = (corpus.consultations || []).map(parseKontsultaScenario).filter((s):s is NonNullable<typeof s>=>Boolean(s)).map(s => ({
    ...s, tasks: s.tasks.filter(t => {
      const idx=s.turns.findIndex(turn=>turn.id===t.target_turn_id);
      return idx>0&&idx<=3&&s.turns.slice(0,idx).reduce((n,turn)=>n+turn.text_eu.length,0)+s.context_eu.length+t.prompt_eu.length<=450;
    }),
  })).filter(s=>s.tasks.length>0);
  const questionBoard = generateNewGame(
    shortConsultations.length ? {...corpus, consultations:shortConsultations} : corpus,
    { ...config, gameType: 'kontsulta', seed: seed + ':kontsulta' },
  ).board;
  if (wordle.kind !== 'hitz_ezkutua' || questionBoard.kind !== 'kontsulta' || !questionBoard.cards.length) {
    throw new Error('Missing daily activities');
  }
  // Small, intersecting, single-word crossword. Use the local, reviewed CC0
  // collection rather than contextual images or a second unvalidated catalogue.
  const cards = practiceVisualCards(visualCards(corpus)).sort((a,b) => a.id.localeCompare(b.id));
  // Don't reveal the Wordle solution in another round.
  const distinct = cards.filter(c => !c.accepted.some(a => visualGridWord(a) === wordle.word));
  const short = distinct.filter(c => /^[\p{L}]{4,7}$/u.test(c.eu)&&
    !c.accepted.some(a=>visualGridWord(a).length===visualGridWord(c.eu).length&&visualGridWord(a)!==visualGridWord(c.eu)));
  const crossword = buildVisualCrossword(short, seed + ':crossword', 2);
  if (!crossword || crossword.entries.length !== 2) throw new Error('Not enough visual crossword terms');
  const remaining = distinct.filter(c => crossword.entries.every(e => !visualCardsConflict(c, e.card)));
  const pairs = visualPairs(remaining, seed + ':pairs', 3);
  if (pairs.images.length !== 3) throw new Error('Not enough visual pairs');
  const question = questionBoard.cards[0];
  const id = shortHash(JSON.stringify([
    seed, wordle.word, wordle.clue.sourceCode, crossword.entries.map(e => [e.card.id,e.word,e.row,e.col,e.dir]),
    question.id, question.turns, question.options, question.answer, pairs.images.map(c=>[c.id,c.eu]),
    pairs.words.map(c=>c.id),
  ]));
  return { date, id, wordle, crossword, question, pairs };
}


export interface DailyEvidence {
  date:string;
  recall:string[];
  recognition:string[];
  assisted:string[];
}

// Only exact crossword answers are free recall. Pairing and the word puzzle
// expose answers through choices/letter feedback. Never grade dialogue as vocabulary.
export function dailyEvidence(challenge:EguneroChallenge, session:EguneroSession):DailyEvidence {
  const evidence:DailyEvidence={date:challenge.date,recall:[],recognition:[],assisted:[]};
  if(session.date!==challenge.date||session.challengeId!==challenge.id||session.scores.length!==4)return evidence;
  if(session.scores[0]>0 && session.guesses.includes(challenge.wordle.word)){
    const code=challenge.wordle.clue.sourceCode;
    evidence.recognition.push(code);
    if(session.hint)evidence.assisted.push(code);
  }
  if(session.scores[1]>0)for(const e of challenge.crossword.entries){
    if(session.crossword[e.card.id]?.normalize('NFC').toLocaleUpperCase('eu')===e.word)evidence.recall.push(e.card.code);
  }
  if(session.scores[3]>0)for(const c of challenge.pairs.images){
    if(session.pairs[c.id]===c.id)evidence.recognition.push(c.code);
  }
  return evidence;
}
