import type {Slot} from './resume';

export const idleWindow=30*60*1000;
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const blank=(v:unknown)=>v==null||v===false||v===0||v===''||
  (Array.isArray(v)&&v.length===0)||(record(v)&&Object.keys(v).length===0);
const empty=(v:Record<string,unknown>,fields:string)=>fields.split(' ').every(k=>blank(v[k]));

// Only discard a positively identified untouched starting position. A wrong
// answer, hint, partial edit, earlier marathon leg or unknown format survives.
export function untouched(k:Slot,value:unknown):boolean{
  if(!record(value)||value.played)return false;
  const v=value;
  switch(k){
    case 'gurutzegrama':case 'osasun_roskoa':case 'kontsulta':case 'hitz_loturak':case 'marathon':{
      const d=v.draft;
      if(k==='marathon'&&(!record(v.run)||v.run.currentRoundIdx!==0||!Array.isArray(v.run.results)||v.run.results.length))return false;
      return record(d)&&typeof d.gameId==='string'&&record(d.answers)&&d.hintsUsed===0&&
        empty(d,'answers assistedCodes verifiedKeys solvedConnGroupIds phraseBankSelections mazeTrailOrder played blitzMode')&&
        empty(v,'filterAnswers wrong nudges combo best show');
    }
    case 'daily':return v.stage===0&&v.attempts===0&&empty(v,'draft crossword pairs soup rebusDraft selectedImage hint');
    case 'word':return Array.isArray(v.guesses)&&empty(v,'guess guesses hint used');
    case 'soup':return record(v.hits)&&empty(v,'hits hint');
    case 'rebus':return record(v.card)&&empty(v,'answer hint seen usedHint');
    case 'signs':return v.index===0&&Array.isArray(v.answers)&&!v.answers.length;
    case 'pairs':return (record(v.matched)||Array.isArray(v.matched))&&empty(v,'matched selected mistakes feedback errors status');
    case 'crossword':return record(v.answers)&&empty(v,'answers checked');
    case 'identify':return v.index===0&&v.attempts===0&&empty(v,'score input feedback hint usedHint reviewCodes mistakes mistakeCodes');
    case 'atlas':return v.mode!=='study'&&v.step===0&&v.attempts===0&&empty(v,'score correct wrong answer revealed labels checked');
    case 'training':case 'lexical':case 'review':case 'recap':
      // Legacy queues may already have consumed cards. Require a positive
      // start-of-session marker. A false outcome is an attempted answer.
      return v.firstCard===true&&v.outcome===null&&empty(v,'input corrected retry recovered hint');
    case 'stories':
      return Array.isArray(v.runs)&&Array.isArray(v.puzzles)&&empty(v,'practice revisit saved shift seenDrills revision pair duoQueue')&&
        v.runs.every(r=>record(r)&&r.i===0&&r.phase==='play'&&empty(r,'past miss repair hints show again'))&&
        v.puzzles.every(p=>record(p)&&Array.isArray(p.answers)&&p.answers.every(a=>a===null)&&empty(p,'solved feedback'));
    default:return false;
  }
}

export function expiredEmpty(k:Slot,body:string|null,at:number,now=Date.now()){
  if(!body||!Number.isFinite(at)||at<=0||now-at<idleWindow)return false;
  try{return untouched(k,JSON.parse(body));}catch{return false;}
}
