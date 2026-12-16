import {personal} from '../storage/account';
import {useMemo,useState} from 'react';
import {dailySoup,matchSoup,type Soup,type SoupSource} from '../engines/dailySoup';

export function DailySoup({day,recap,eu}:{day:string;recap:SoupSource;eu:boolean}){
  const board=useMemo(()=>dailySoup(day,recap),[day,recap]);
  return board&&<Puzzle key={day+board.words.join('/')} day={day} board={board} eu={eu}/>;
}

type Hits=Record<string,number[]>;
const storageKey='osahitz_soup_v1';
function restore(day:string,board:Soup){
  const hits:Hits={};
  try{
    const saved=JSON.parse(personal().getItem(storageKey)??'null');
    if(saved?.day===day)for(const word of board.words){
      const path=saved.hits?.[word];
      if(!Array.isArray(path))continue;
      const result=matchSoup(board,path[0],path.at(-1));
      if(result?.word===word)hits[word]=result.path;
    }
  }catch{/* Play without storage. */}
  return hits;
}

function Puzzle({day,board,eu}:{day:string;board:Soup;eu:boolean}){
  const [hits,setHits]=useState(()=>restore(day,board));
  const [start,setStart]=useState<number|null>(null);
  const [miss,setMiss]=useState(false);
  const found=Object.keys(hits).length;
  const done=found===board.words.length;
  const marked=new Set(Object.values(hits).flat());
  const t=(a:string,b:string)=>eu?a:b;
  function select(index:number){
    setMiss(false);
    if(start===null){setStart(index);return;}
    setStart(null);
    if(start===index)return;
    const match=matchSoup(board,start,index);
    if(!match){setMiss(true);return;}
    const next={...hits,[match.word]:match.path};
    setHits(next);
    try{personal().setItem(storageKey,JSON.stringify({day,hits:next}));}catch{/* Optional practice. */}
  }
  return <details className="daily-soup rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3">
    <summary className="cursor-pointer font-bold">{t('Letra-zopa','Sopa de letras')} · {found}/{board.words.length}
      <span className="block text-xs font-normal text-[var(--text-secondary)]">{t('Aukerako errepasoa · punturik gabe','Repaso opcional · sin puntos')}</span>
    </summary>
    <ul className="mt-3 flex flex-wrap justify-center gap-2 text-sm font-bold" lang="eu">
      {board.words.map(w=><li key={w}>{hits[w]?<>✓ <s>{w}</s></>:w}</li>)}
    </ul>
    <p role="status" className="my-2 text-center text-sm">{done?t('Bikain! Hitz guztiak aurkitu dituzu.','¡Has encontrado todas las palabras!'):
      start!==null?t('Orain, ukitu azken letra.','Ahora toca la última letra.'):
      miss?t('Saiatu berriro. Eskuinera edo behera.','Prueba de nuevo. Hacia la derecha o abajo.'):
      t('Ukitu lehen eta azken letrak. → edo ↓','Toca la primera y la última letra. → o ↓')}</p>
    <div className="mx-auto grid max-w-[322px] gap-1" style={{gridTemplateColumns:'repeat('+board.size+',1fr)'}}>
      {board.letters.map((letter,i)=><button type="button" key={i} disabled={done} aria-pressed={i===start}
        aria-label={letter+' · '+(Math.floor(i/board.size)+1)+', '+(i%board.size+1)}
        className="aspect-square rounded-lg font-bold" data-found={marked.has(i)||undefined} onClick={()=>select(i)}>{letter}</button>)}
    </div>
  </details>;
}
