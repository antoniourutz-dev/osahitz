import {newEguneroSession,parseEguneroSession,type EguneroSession} from './egunero';

export type DailyDraft={date:string;id:string;stage:number;attempts:number;draft?:string;crossword:Record<string,string>;rebusDraft?:string;soup:Record<string,string>;pairs:Record<string,string>;clueId?:string;selectedImage?:string|null};

export function restoreDaily(game:{date:string;id:string;progress:EguneroSession},local:EguneroSession|null,pending?:DailyDraft){
  const progress=game.progress;
  const stage=progress.scores.length;
  // Unchecked input only. Never restore scores, guesses, clock or revision from a practice save.
  const current=pending?.id===game.id&&pending.date===game.date&&pending.stage===stage&&
    pending.attempts===progress.guesses.length+progress.rebus.length;
  const saved=current?parseEguneroSession({...newEguneroSession(game.date,game.id),...progress,
    draft:pending.draft,crossword:pending.crossword,rebusDraft:pending.rebusDraft,pairs:pending.pairs,soup:pending.soup},game.date)
    :local?.challengeId===game.id?local:null;
  const compatible=saved?.scores.length===stage;
  return {...newEguneroSession(game.date,game.id),...progress,
    reviewing:false,
    ...(compatible&&stage===0&&saved.guesses.length===progress.guesses.length?{draft:saved.draft}:{}),
    ...(compatible&&stage===1?{crossword:saved.crossword}:{}),
    ...(compatible&&stage===2&&saved.rebus.length===progress.rebus.length?{rebusDraft:saved.rebusDraft}:{}),
    ...(compatible&&stage===3?{pairs:saved.pairs}:{}),
    ...(compatible&&stage===4?{soup:saved.soup}:{}),
  };
}
