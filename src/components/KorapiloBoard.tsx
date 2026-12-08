import { readKorapiloRecords, recordKorapilo } from '../storage/korapiloRecords';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameInstance, KorapiloBoard as Board } from '../types/osasun';
import type { SolvedMetrics } from './GameBoardInteractive';
import { gradeKorapilo } from '../engines/korapiloEngine';
import { gameDraftKey, loadGameDraft, saveGameDraft } from '../storage/gameDrafts';
import { formatElapsedTime } from '../storage/playerProgress';
import { WORDLE_GENERAL_SOURCE } from '../data/wordleGeneral';
import { VISUAL_PILOT } from '../data/visualPilot';

const colors=['#EDE9FE','#D1FAE5','#FEF3C7','#DBEAFE','#FCE7F3','#CFFAFE'];
export function KorapiloBoard({game,onSolved,onShare,copied=false}:{game:GameInstance;copied?:boolean;onSolved?:(m:SolvedMetrics)=>unknown;onShare?:(m:{elapsedSec:number;hintsUsed:number})=>void}) {
  if(game.board.kind!=='hitz_korapiloak')return null;
  return <KorapiloSession key={game.id} game={game} onSolved={onSolved} onShare={onShare} copied={copied}/>;
}
function KorapiloSession({game,onSolved,onShare,copied=false}:{game:GameInstance;copied?:boolean;onSolved?:(m:SolvedMetrics)=>unknown;onShare?:(m:{elapsedSec:number;hintsUsed:number})=>void}) {
  const board=game.board as Board;
  const draftKey=gameDraftKey(game);
  const [initial]=useState(()=>loadGameDraft(draftKey));
  const [answers,setAnswers]=useState<Record<string,string>>(()=>({...initial?.answers,...board.givens}));
  const [elapsedSec,setElapsed]=useState(initial?.elapsedSec||0);
  const [hintsUsed,setHints]=useState(initial?.hintsUsed||0);
  const [selected,setSelected]=useState(board.cells.find(c=>!board.givens[c.id])?.id||board.cells[0].id);
  const [learning,setLearning]=useState(false);
  const [message,setMessage]=useState('');
  const [records,setRecords]=useState(readKorapiloRecords);
  const [storageError,setStorageError]=useState('');
  const [checked,setChecked]=useState(false);
  const reported=useRef(false);
  const refs=useRef(new Map<string,HTMLInputElement>());
  const grade=gradeKorapilo(game,answers),solved=grade.correct===grade.total;
  const regionIndex=useMemo(()=>new Map(board.regions.flatMap((r,i)=>r.cells.map(id=>[id,i] as const))),[board]);
  const cells=useMemo(()=>new Map(board.cells.map(c=>[c.id,c])),[board]);
  const selectedRegion=board.regions[regionIndex.get(selected)||0];
  const selectedSlot=board.slots.find(s=>s.sourceCode&&s.cells.includes(selected));
  const clue=game.clues.find(c=>c.sourceCode===selectedSlot?.sourceCode);
  const picture=clue?VISUAL_PILOT.find(p=>p.practice&&p.code===clue.sourceCode&&p.eu.toUpperCase()===selectedSlot?.word):undefined;
  const score=elapsedSec+hintsUsed*30;
  useEffect(()=>{
    if(solved)return;
    const start=Date.now(),offset=elapsedSec;
    const timer=window.setInterval(()=>setElapsed(offset+Math.floor((Date.now()-start)/1000)),1000);
    return ()=>window.clearInterval(timer);
  },[solved]);
  useEffect(()=>{
    try {saveGameDraft({gameId:draftKey,answers,elapsedSec,hintsUsed,updatedAt:Date.now()});}
    catch {setStorageError('Ezin izan da aurrerapena gorde nabigatzaile honetan.');}
  },[draftKey,answers,elapsedSec,hintsUsed]);
  useEffect(()=>{
    if(!solved||reported.current)return;reported.current=true;
    try{setRecords(recordKorapilo(game.id,elapsedSec,hintsUsed));}catch{setStorageError('Ezin izan da marka gorde nabigatzaile honetan.');}
    onSolved?.({elapsedSec,hintsUsed,maxCombo:0,blitzMode:false});
  },[solved,elapsedSec,hintsUsed,onSolved]);
  function focus(id:string){setSelected(id);refs.current.get(id)?.focus();}
  function enter(id:string,value:string){
    if(solved||board.givens[id])return;
    setChecked(false);setAnswers(old=>({...old,[id]:value.toUpperCase().replace(/[^A-Z]/g,'').slice(-1)}));
  }
  function hint(kind:'definition'|'translation'|'image'|'letter'){
    if(solved)return;
    const marker='hint:'+kind+':'+(kind==='letter'?selected:clue?.id);
    if(answers[marker])return;
    setHints(n=>n+1);setAnswers(old=>({...old,[marker]:'1',...(kind==='letter'?{[selected]:cells.get(selected)!.letter}:{})}));
  }
  return <section className="korapilo-shell" lang="eu" aria-label="Hitz Korapiloak">
    <div className="flex flex-wrap justify-between items-start gap-3">
      <div><p className="text-xs font-bold tracking-widest text-violet-700">OSAHITZ · LETRAK LOTZEN</p><h2 className="text-2xl font-extrabold">Hitz Korapiloak</h2><p className="text-sm text-slate-600">{game.seed.startsWith('KOR-DAILY-')?'Eguneko korapiloa':game.configSnapshot.wordCount>=7?'Korapilo handia':'Korapilo txikia'} · {game.difficulty}</p></div>
      <div className="text-right font-mono"><p aria-label="Igarotako denbora">{formatElapsedTime(elapsedSec)}</p><p className="text-xs">{hintsUsed} laguntza · {score} puntu</p></div>
    </div>
    <p className="text-sm leading-relaxed">{game.instructions_eu} Eskualdearen zenbakiak gelaxkak eta letra-poltsa lotzen ditu.</p>
    {board.fallback&&<p className="text-sm text-amber-900">Taula egokitua: {board.fallback.includes('smaller')?'hitz gutxiago, hautatutako arloa mantenduta. ':''}{board.fallback.includes('givens')?'hasierako letra gehiago soluzio bakarra bermatzeko.':''}</p>}
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="korapilo-action" aria-pressed={learning} onClick={()=>setLearning(v=>!v)}>{learning?'Ikasteko modua ✓':'Ikasteko modua'}</button>
      <span className="text-xs text-slate-600">Lehiaketa: denbora + 30 s laguntzako. Puntu gutxiago, emaitza hobea.</span>
    </div>
    <div className="korapilo-layout">
      <div className="korapilo-scroll" aria-label="Korapiloaren taula">
        <div className="korapilo-grid" style={{gridTemplateColumns:`repeat(${board.cols}, minmax(30px, 1fr))`,minWidth:board.cols*32}}>
          {Array.from({length:board.rows*board.cols},(_,i)=>{
            const r=Math.floor(i/board.cols),c=i%board.cols,id=`${r},${c}`,cell=cells.get(id);
            if(!cell)return <div key={id} aria-hidden="true"/>;
            const ri=regionIndex.get(id)!,region=board.regions[ri];
            return <label key={id} className={'korapilo-cell '+(selected===id?'korapilo-selected':'')} style={{background:colors[ri%colors.length],borderTopWidth:regionIndex.get(`${r-1},${c}`)!==ri?3:1,borderLeftWidth:regionIndex.get(`${r},${c-1}`)!==ri?3:1,borderBottomWidth:regionIndex.get(`${r+1},${c}`)!==ri?3:1,borderRightWidth:regionIndex.get(`${r},${c+1}`)!==ri?3:1}}>
              <span aria-hidden="true">{region.id}</span>
              <input ref={el=>{if(el)refs.current.set(id,el);else refs.current.delete(id);}} aria-label={`${r+1}. errenkada, ${c+1}. zutabea, ${region.id}. eskualdea${board.givens[id]?', hasierako letra':''}`} aria-invalid={checked&&grade.itemResults[id]==='wrong'} value={answers[id]||''} readOnly={Boolean(board.givens[id])||solved} autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" onFocus={()=>setSelected(id)} onChange={e=>enter(id,e.target.value)} onKeyDown={e=>{
                const delta:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
                if(delta[e.key]){e.preventDefault();const [dr,dc]=delta[e.key];let rr=r+dr,cc=c+dc;while(rr>=0&&cc>=0&&rr<board.rows&&cc<board.cols){if(cells.has(`${rr},${cc}`)){focus(`${rr},${cc}`);break;}rr+=dr;cc+=dc;}}
              }}/>
            </label>;
          })}
        </div>
      </div>
      <aside className="space-y-3 min-w-0">
        <h3 className="font-bold">Letra-poltsak</h3>
        <div className="korapilo-bags">{board.regions.map((region,i)=>{
          const used=region.cells.map(id=>answers[id]||'').join('');const remaining=[...region.letters];let invalid=false;
          for(const ch of used){const n=remaining.indexOf(ch);if(n<0)invalid=true;else remaining.splice(n,1);}
          return <button type="button" key={region.id} aria-pressed={selectedRegion.id===region.id} className="korapilo-bag" style={{background:colors[i%colors.length]}} onClick={()=>focus(region.cells.find(id=>!board.givens[id])||region.cells[0])}><b>{region.id}.</b> <span className="tracking-widest">{region.letters}</span><small>{invalid?'⚠ Letra gehiegi':remaining.length?`Falta: ${remaining.join(' ')}`:'✓'}</small></button>;
        })}</div>
      </aside>
    </div>
    {learning&&<div className="rounded-xl bg-violet-50 p-4 space-y-3">
      <h3 className="font-bold">Ikasteko pistak</h3>
      {clue?<><p className="text-sm">Hautatu osasun-hitz baten gelaxka. Pista bakoitza laguntza bat da.</p><div className="flex flex-wrap gap-2">
        {clue.definition_eu&&<button type="button" className="korapilo-action" disabled={solved} onClick={()=>hint('definition')}>Definizioa</button>}
        {clue.translation_es&&<button type="button" className="korapilo-action" disabled={solved} onClick={()=>hint('translation')}>Gaztelaniaz</button>}
        {picture&&<button type="button" className="korapilo-action" disabled={solved} onClick={()=>hint('image')}>Irudia</button>}
      </div>
      {answers['hint:definition:'+clue.id]&&<p>{clue.definition_eu}</p>}
      {answers['hint:translation:'+clue.id]&&<p>{clue.translation_es}</p>}
      {picture&&answers['hint:image:'+clue.id]&&<figure><img src={picture.src} alt="Hautatutako hitzaren irudi-pista" className="w-24 h-24"/><figcaption className="text-xs">Health Icons · CC0 1.0</figcaption></figure>}</>:<p className="text-sm">Hau gurutze osagarria da. Hautatu osasun-hitz bat definizioa ikusteko.</p>}
    </div>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className="korapilo-action" disabled={solved} onClick={()=>{setHints(n=>n+1);setChecked(true);setMessage(grade.correct===grade.total?'Zorionak!':'Taula oraindik ez dago osatuta. Markatutako gelaxkak berrikusi.');}}>Egiaztatu (+1)</button>
      <button type="button" className="korapilo-action" disabled={solved||Boolean(board.givens[selected])||answers[selected]===cells.get(selected)?.letter} onClick={()=>hint('letter')}>Letra bat erakutsi (+1)</button>
      {onShare&&<button type="button" className="korapilo-action" onClick={()=>onShare({elapsedSec,hintsUsed})}>{copied?'Kopiatuta ✓':'Erronka partekatu'}</button>}
    </div>
    <p role="status">{solved?`Zorionak! Korapiloa askatu duzu · ${formatElapsedTime(elapsedSec)} · ${hintsUsed} laguntza · ${score} puntu. Zure marka Osahitzen aurrerapenean gorde da.`:message}</p>
    {storageError&&<p role="alert">{storageError}</p>}
    {solved&&<div className="grid gap-2 sm:grid-cols-2">{game.clues.map(clue=><div key={clue.id} className="rounded-xl bg-emerald-50 p-3"><b>{clue.original}</b><p className="text-sm">{clue.definition_eu}</p><p className="text-xs">{clue.translation_es}</p></div>)}</div>}
    {records.length>0&&<details className="text-sm"><summary>Nire markak · nabigatzaile honetan</summary><p className="text-xs">Taulak tamaina eta zailtasun desberdinekoak izan daitezke.</p><ol>{records.slice(0,5).map(r=><li key={r.id}>{r.id} · {formatElapsedTime(r.seconds)} · {r.hints} laguntza · {r.score} puntu</li>)}</ol></details>}
    <details className="text-xs text-slate-600"><summary>Hitzak eta iturriak</summary><p>Osasun-hitzak: Osahitzen argitaratutako corpusa. Gurutze osagarriak: <a href={WORDLE_GENERAL_SOURCE.url} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.label}</a> · <a href={WORDLE_GENERAL_SOURCE.licenseUrl}>{WORDLE_GENERAL_SOURCE.license}</a>. Hautatutako bost letrako formak maiuskulaz. Sailkapena nabigatzaile honetako denboretan oinarritzen da; ez dago lineako jokalari anitzeko sailkapenik.</p></details>
  </section>;
}
