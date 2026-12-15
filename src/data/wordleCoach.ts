import {isWordleGuessAllowed,wordleFeedback} from '../engines/newGames';
import type {HitzEzkutuaBoard} from '../types/osasun';

const examples = [['ZAURI','herida'],['LAGIN','muestra'],['HEZUR','hueso'],['GIHAR','músculo'],['SUKAR','fiebre']] as const;

export function openingWords(board:HitzEzkutuaBoard) {
  return examples.filter(([word])=>word!==board.word&&isWordleGuessAllowed(board,word)).slice(0,3);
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
