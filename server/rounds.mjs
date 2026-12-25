import {randomInt} from 'node:crypto';
import {wordleFeedback,wordleKeyboardFeedback,freeDeck,soupPaths} from './edition.generated.mjs';
import {rpc,url,secret} from './club.mjs';

export const initial=()=>({scores:[],skipped:[],guesses:[],hint:false,crossword:{},pairs:{},rebus:[],rebusHint:false,soup:{}});
const clean=value=>typeof value==='string'?value.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' '):'';
const picture=card=>'/irudiak/jeroglifiko-'+card.id+'.'+card.image.split('?')[0].split('.').pop();
function mask(card,reveal,hint){
  const {id,alt_eu,alt_es}=card;
  const image=card.image.startsWith('/jeroglificos/')?card.image:picture(card);
  return reveal?{...card,image}:{id,alt_eu,alt_es,image,...(hint?{hint_eu:card.hint_eu,hint_es:card.hint_es}:{})};
}

export async function storageImage(data){
  const r=await fetch(url+'/functions/v1/osahitz-irudia',{method:'POST',redirect:'error',signal:AbortSignal.timeout(14000),
    headers:{'Content-Type':'application/json','x-osahitz-gateway':secret},body:JSON.stringify(data)});
  if(!r.ok)throw Error('image-'+r.status);
  return r;
}

// The daily game still needs its image before free practice unlocks.
export function canViewImage(deck,id){
  return !!deck && !deck.error && (deck.daily===id || deck.allRebuses===true ||
    (Array.isArray(deck.weekly)&&deck.weekly.includes(id)));
}

export function practice(deck,action,payload){
  const all=freeDeck(deck.images);
  const weekly=new Set(Array.isArray(deck.weekly)?deck.weekly:[]);
  const locked=weekly.has(deck.daily)?null:all.find(c=>c.id===deck.daily);
  const cards=deck.allRebuses===true?all:all.filter(c=>weekly.has(c.id)&&
    (!locked||clean(c.answer)!==clean(locked.answer)));
  if(action==='riddles'){
    const choices=cards.length>1?cards.filter(c=>c.id!==payload?.previous):cards;
    if(!choices.length)return [];
    const card=mask(choices[randomInt(choices.length)],false,true);
    return [{...card,weekly:deck.allRebuses!==true,alt_eu:'Irudi bidezko asmakizuna',alt_es:'Jeroglífico visual'}];
  }
  const card=cards.find(c=>c.id===payload.id);
  if(!card)return {error:'edition'};
  const ok=[card.answer,...card.accepted??[]].some(w=>clean(payload.guess)===clean(w));
  return {ok,...(ok||payload.show===true?{card:mask(card,true,true)}:{})};
}

export function view(game,state,revision){
  const stage=state.scores.length;
  const {wordle,crossword,pairs}=game;
  const board=stage?wordle:{
    kind:wordle.kind,length:5,attempts:5,word:'',allowedGuesses:wordle.allowedGuesses,
    clue:state.hint?{definition_eu:wordle.clue.definition_eu}:{},
    marks:state.guesses.map(g=>wordleFeedback(wordle.word,g)),
    keyboard:wordleKeyboardFeedback(wordle.word,state.guesses)
  };
  const grid=stage>1?crossword:{rows:crossword.rows,cols:crossword.cols,
    entries:crossword.entries.map(({row,col,dir,number,word,card},i)=>({
      row,col,dir,number,word:'X'.repeat(word.length),card:{id:'c'+i,src:card.src,es:card.es}
    }))};
  const match=stage>3?pairs:{
    images:pairs.images.map(({src},i)=>({id:'i'+i,src,es:'Irudia '+(i+1)})),
    words:pairs.words.map(({eu},i)=>({id:'w'+i,eu}))
  };
  // Don't reveal the next puzzle while the score clock is paused.
  const paused=state.pauseMs!==undefined;
  // These same image references were already available during the preceding
  // round. Keep the text, answer mapping and board hidden during feedback.
  const preload=!paused?[]:stage===1?grid.entries.map(e=>e.card.src):
    stage===2?[mask(game.rebus,false,false).image]:stage===3?match.images.map(c=>c.src):[];
  return {id:game.id,date:game.date,preload,wordle:board,crossword:paused&&stage===1?{entries:[]}:grid,
    pairs:paused&&stage<=3?{words:[],images:[]}:match,soup:paused?{words:[],terms:[]}:game.soup,
    rebus:paused&&stage<=2?{}:mask(game.rebus,stage>2,state.rebusHint),progress:state,revision};
}

// Derive a single legal move from the stored state, ignoring all client totals and histories.
export function step(game,before,p){
  const stage=before.scores.length;
  if(stage>=5||p.stage!==stage||p.challenge!==game.id)return null;
  const s=structuredClone(before);
  const data=p.data;
  if(p.kind==='skip'){
    s.skipped.push(stage);
    return {progress:s,done:true};
  }
  if(p.kind==='hint'&&(stage===0||stage===2)){
    s[stage===0?'hint':'rebusHint']=true;
    return {progress:s,done:false};
  }
  if(p.kind!=='answer')return null;
  if(stage===0){
    if(typeof data!=='string'||!game.wordle.allowedGuesses.includes(data)||s.guesses.includes(data))return null;
    s.guesses.push(data);
    return {progress:s,done:data===game.wordle.word||s.guesses.length===5};
  }
  if(stage===2){
    const value=clean(data);
    if(!value||value.length>80||s.rebus.includes(value))return null;
    s.rebus.push(value);
    const correct=[game.rebus.answer,...game.rebus.accepted??[]].some(v=>clean(v)===value);
    return {progress:s,done:correct||s.rebus.length===3};
  }
  if(!data||typeof data!=='object'||Array.isArray(data))return null;
  if(stage===1){
    for(const [i,e] of game.crossword.entries.entries()){
      const x=data['c'+i];
      if(typeof x!=='string'||x.length!==e.word.length||!/^\p{L}+$/u.test(x))return null;
      s.crossword[e.card.id]=x;
    }
  }else if(stage===3){
    for(const [i,c] of game.pairs.images.entries()){
      const j=game.pairs.words.findIndex((_,k)=>'w'+k===data['i'+i]);
      if(j<0)return null;
      s.pairs[c.id]=game.pairs.words[j].id;
    }
    if(new Set(Object.values(s.pairs)).size!==3)return null;
  }else{
    for(const [word,paths] of Object.entries(soupPaths(game.soup))){
      if(paths.includes(data[word]))s.soup[word]=data[word];
    }
    if(!Object.keys(s.soup).length)return null;
  }
  return {progress:s,done:true};
}

export async function play(action,actor,p,prepare){
  if(action==='submit')return rpc('receipt',actor);
  const free=action==='riddles'||action==='solve';
  const replay=action==='replay',advance=action==='daily'&&p?.advance===true;
  const load=()=>rpc(free?'deck':'vault',actor,replay||advance?
    {restart:replay,advance,challenge:p.challenge,date:p.date,revision:p.revision}:action==='daily'?{timed:true}:{});
  let snapshot=await load();
  if(snapshot?.error==='prepare'){await prepare();snapshot=await load();}
  if(!snapshot||snapshot.error)return snapshot||{error:'session'};
  if(free)return practice(snapshot,action,p);
  const {game,revision,score}=snapshot;
  const state=snapshot.progress||initial();
  if(action==='daily'||replay)return view(game,state,revision);
  if(score!==null||revision!==p.revision)return {error:'stale'};
  const move=step(game,state,p);
  if(!move)return {error:'invalid'};
  const saved=await rpc('checkpoint',actor,{date:game.date,challenge:game.id,revision,...move,feedback:p.manual===true?'manual':true});
  if(!saved||saved.error)return saved||{error:'session'};
  return view(game,saved.progress,saved.revision);
}
