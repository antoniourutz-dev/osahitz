import {isWordleGuessAllowed,wordleFeedback} from '../engines/newGames';
import type {HitzEzkutuaBoard} from '../types/osasun';

import crossings from './lexicon/crossings.json';
import targets from './lexicon/daily.json';

const clinicalTargets=new Set(targets.map(([,word])=>word.toUpperCase()));
const examples=crossings.filter(([word])=>word.length===5);

// Ranked games can mask the target. In that case omit every possible daily
// solution. Only show forms actually permitted by this particular board.
export function openingChoices(board:HitzEzkutuaBoard) {
  const hidden=!/^[A-Z]{5}$/.test(board.word||'');
  return examples.filter(([word])=>word!==board.word&&(!hidden||!clinicalTargets.has(word))&&
    isWordleGuessAllowed(board,word));
}
export function openingWords(board:HitzEzkutuaBoard,page=0,choices=openingChoices(board)) {
  // Small saved boards have a single page. Keep their existing order
  // regardless of the calendar or the day they are reopened.
  if(choices.length<=3)return [...choices]
    .sort(([a],[b])=>board.allowedGuesses.indexOf(a)-board.allowedGuesses.indexOf(b))
    .map(([word,translation])=>[word,translation] as const);
  // Keep the first group stable for a given day. Cycling examples never
  // submits an answer and doesn't consume a hint.
  const day=Number((board.playDate||'').replaceAll('-',''))||0;
  return Array.from({length:3},(_,i)=>{
    const [word,translation]=choices[(day+page*3+i)%choices.length];
    return [word,translation] as const;
  });
}

// Derive every clue from the coloured rows. Keep the highest number of copies
// proved by any one row, subtracting those whose positions are already known.
export function knownLetters(length:number, rows:{guess:string;marks:ReturnType<typeof wordleFeedback>}[]) {
  const fixed=Array<string>(length).fill('·');
  const required=new Map<string,number>();
  const excluded=new Set<string>();
  for (const {guess,marks} of rows) {
    const row=new Map<string,number>();
    marks.forEach((mark,i)=>{
      const letter=guess[i];
      if(mark==='exact')fixed[i]=letter;
      if(mark==='absent')excluded.add(letter);
      else row.set(letter,(row.get(letter)??0)+1);
    });
    for(const [letter,n] of row)required.set(letter,Math.max(n,required.get(letter)??0));
  }
  for(const letter of fixed)if(required.has(letter))required.set(letter,required.get(letter)!-1);
  return {
    fixed:fixed.join(' '),
    move:[...required].map(([letter,count])=>letter.repeat(count)).join(''),
    avoid:[...excluded].filter(letter=>!required.has(letter)).join(''),
  };
}
