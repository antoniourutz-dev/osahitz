import type {EguneroChallenge} from './egunero';
import type {EguneroSession} from '../storage/egunero';

export function leagueEdition(c:EguneroChallenge) {
  return {date:c.date,challenge:c.id,word:c.wordle.word,allowed:c.wordle.allowedGuesses,
    grid:Object.fromEntries(c.crossword.entries.map(e=>[e.card.id,e.word])),
    options:c.question.options,answer:c.question.answer,pairs:c.pairs.images.map(i=>i.id)};
}

// Explicit allowlist. Do not send profile, history, recap, solutions or local scores.
export function leagueSubmission(room:string,s:EguneroSession) {
  if(s.scores.length!==4 || s.reviewing) throw new Error('Incomplete challenge');
  const omitted=new Set(s.skipped);
  return {room,date:s.date,challenge:s.challengeId,answers:{
    guesses:omitted.has(0)?[]:s.guesses,hint:s.hint,
    crossword:omitted.has(1)?{}:s.crossword,question:omitted.has(2)?null:s.question,
    pairs:omitted.has(3)?{}:s.pairs,
  }};
}
