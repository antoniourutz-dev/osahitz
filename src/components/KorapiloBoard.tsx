import {PictureStatus,usePictures} from './Pictures';
import {VocabularyReview} from './VocabularyReview';
import { readKorapiloRecords, recordKorapilo } from '../storage/korapiloRecords';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { GameInstance, UILang, KorapiloBoard as Board } from '../types/osasun';
import type { SolvedMetrics } from './GameBoardInteractive';
import { gradeKorapilo } from '../engines/korapiloEngine';
import { gameDraftKey, loadGameDraft, saveGameDraft } from '../storage/gameDrafts';
import { formatElapsedTime } from '../storage/playerProgress';
import { WORDLE_GENERAL_SOURCE } from '../data/wordleGeneral';
import { VISUAL_PILOT } from '../data/visualPilot';

const colors=['#EDE9FE','#D1FAE5','#FEF3C7','#DBEAFE','#FCE7F3','#CFFAFE'];
export function KorapiloBoard({game,lang='eu',onSolved,onShare,copied=false}:{game:GameInstance;lang?:UILang;copied?:boolean;onSolved?:(m:SolvedMetrics)=>unknown;onShare?:(m:{elapsedSec:number;hintsUsed:number})=>void}) {
  if(game.board.kind!=='hitz_korapiloak')return null;
  return <KorapiloSession key={game.id} game={game} lang={lang} onSolved={onSolved} onShare={onShare} copied={copied}/>;
}
function KorapiloSession({game,lang='eu',onSolved,onShare,copied=false}:{game:GameInstance;lang?:UILang;copied?:boolean;onSolved?:(m:SolvedMetrics)=>unknown;onShare?:(m:{elapsedSec:number;hintsUsed:number})=>void}) {
  const t=(eu:string,es:string)=>lang==='eu'?eu:es;
  const board=game.board as Board;
  const draftKey=gameDraftKey(game);
  const [initial]=useState(()=>loadGameDraft(draftKey));
  const [answers,setAnswers]=useState<Record<string,string>>(()=>({...initial?.answers,...board.givens}));
  const [elapsedSec,setElapsed]=useState(initial?.elapsedSec||0);
  const [hintsUsed,setHints]=useState(initial?.hintsUsed||0);
  const [selected,setSelected]=useState(board.slots.find(s=>s.sourceCode)?.cells.find(id=>!board.givens[id])||board.slots.find(s=>s.sourceCode)?.cells[0]||board.cells[0].id);
  const [learning,setLearning]=useState(true);
  const [activeWord,setActiveWord]=useState(board.slots.find(s=>s.sourceCode)?.id||'');
  const [deck,setDeck]=useState<'words'|'bags'>('words');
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
  const remainingLetters=[...selectedRegion.letters];
  let regionOverflow=false;
  for(const id of selectedRegion.cells){if(!answers[id])continue;const i=remainingLetters.indexOf(answers[id]);if(i<0)regionOverflow=true;else remainingLetters.splice(i,1);}
  const clueSlots=board.slots.filter(s=>s.sourceCode||s.supportClue);
  const selectedSlot=clueSlots.find(s=>s.id===activeWord&&s.cells.includes(selected))||clueSlots.find(s=>s.cells.includes(selected));
  const activeIndex=clueSlots.findIndex(s=>s.id===selectedSlot?.id);
  const clue=selectedSlot?.sourceCode?game.clues.find(c=>c.sourceCode===selectedSlot.sourceCode):undefined;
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
    catch {setStorageError(t('Ezin izan da aurrerapena gorde nabigatzaile honetan.','No se ha podido guardar el progreso en este navegador.'));}
  },[draftKey,answers,elapsedSec,hintsUsed]);
  useEffect(()=>{
    if(!solved||reported.current)return;reported.current=true;

    try{setRecords(recordKorapilo(game.id,elapsedSec,hintsUsed));}catch{setStorageError(t('Ezin izan da marka gorde nabigatzaile honetan.','No se ha podido guardar la marca en este navegador.'));}
    const assistedCodes=board.slots.flatMap(slot=>{
      if(!slot.sourceCode) return [];
      const hintId=game.clues.find(c=>c.sourceCode===slot.sourceCode)?.id;
      const helped=answers['hint:image:'+hintId] || slot.cells.some(id=>answers['hint:letter:'+id]);
      return helped?[slot.sourceCode]:[];
    });
    onSolved?.({elapsedSec,hintsUsed,assistedCodes,maxCombo:0,blitzMode:false});
  },[solved,elapsedSec,hintsUsed,onSolved]);
  function focus(id:string){setSelected(id);refs.current.get(id)?.focus({preventScroll:true});}
  function resolveActiveSlotForCell(id:string){
    return (
      clueSlots.find(s=>s.id===activeWord&&s.cells.includes(id))||
      clueSlots.find(s=>s.cells.includes(id))||
      board.slots.find(s=>s.id===activeWord&&s.cells.includes(id))||
      board.slots.find(s=>s.cells.includes(id))
    );
  }
  function findAdjacentEditableCell(id:string,direction:1|-1):string|null{
    const slot=resolveActiveSlotForCell(id);
    if(!slot)return null;
    const idx=slot.cells.indexOf(id);
    if(idx<0)return null;
    for(let i=idx+direction;i>=0&&i<slot.cells.length;i+=direction){
      const candidate=slot.cells[i];
      if(!board.givens[candidate])return candidate;
    }
    return null;
  }
  function selectWord(id:string){
    const slot=clueSlots.find(s=>s.id===id);
    if(!slot)return;
    const target=slot.cells.find(cellId=>!board.givens[cellId])||slot.cells[0];
    focus(target);
    setActiveWord(id);
  }
  function moveWord(delta:number){selectWord(clueSlots[(Math.max(0,activeIndex)+delta+clueSlots.length)%clueSlots.length].id);}
  function enter(id:string,value:string){
    if(solved||board.givens[id])return;

    setChecked(false);
    const letter=value.toUpperCase().replace(/[^A-Z]/g,'').slice(-1);
    setAnswers(old=>({...old,[id]:letter}));
    if(letter){
      const nextId=findAdjacentEditableCell(id,1);
      if(nextId)focus(nextId);
    }
  }
  const cluePictures=usePictures(learning&&picture?[picture.src]:[]);
  function hint(kind:'image'|'letter'){
    if(solved)return;
    const marker='hint:'+kind+':'+(kind==='letter'?selected:clue?.id);
    if(answers[marker])return;

    setHints(n=>n+1);setAnswers(old=>({...old,[marker]:'1',...(kind==='letter'?{[selected]:cells.get(selected)!.letter}:{})}));
  }
  return <section className="korapilo-shell" lang={lang} aria-label="Hitz Korapiloak">
    <div className="korapilo-header">
      <div><p className="text-xs font-bold tracking-widest text-violet-700">{t('OSAHITZ · LETRAK LOTZEN','OSAHITZ · CONECTA LETRAS')}</p><h2 className="text-2xl font-extrabold">Hitz Korapiloak</h2><p className="text-sm text-slate-600">{game.seed.startsWith('KOR-DAILY-')?t('Eguneko korapiloa','Reto diario'):game.configSnapshot.wordCount>=7?t('Korapilo handia','Tablero grande'):t('Korapilo txikia','Tablero pequeño')} · {game.difficulty==='ertaina'?t('Ertaina','Media'):game.difficulty==='aurreratua'?t('Aurreratua','Avanzada'):t('Erraza','Fácil')}</p></div>
      <div className="korapilo-timer font-mono"><p aria-label={t('Igarotako denbora','Tiempo transcurrido')}>{formatElapsedTime(elapsedSec)}</p><p>{hintsUsed} {t('laguntza','ayudas')}</p><p>{score} {t('puntu','puntos')}</p></div>
    </div>
    <div className="korapilo-context">
    <div className="korapilo-spotlight" data-testid="korapilo-definition">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs">{selectedSlot?`${activeIndex+1}. ${selectedSlot.cells[0].split(',')[0]===selectedSlot.cells[1].split(',')[0]?t('Horizontala','Horizontal'):t('Bertikala','Vertical')} · ${selectedSlot.word.length} ${t('letra','letras')}`:t('Gurutze osagarria','Cruce complementario')}</strong>
        <div className="flex gap-1"><button type="button" className="korapilo-step" aria-label={t('Aurreko hitza','Palabra anterior')} onClick={()=>moveWord(-1)}>←</button><button type="button" className="korapilo-step" aria-label={t('Hurrengo hitza','Palabra siguiente')} onClick={()=>moveWord(1)}>→</button></div>
      </div>
      {learning&&<p lang={clue?.definition_eu||selectedSlot?.supportClue?'eu':lang} className="text-sm leading-snug">{clue?.definition_eu||selectedSlot?.supportClue||t('Hitz orokorra da; ez dago euskarazko definiziorik corpus honetan. Erabili letra-poltsa eta gurutzeak.','Término general sin definición en este corpus. Usa la bolsa de letras y los cruces.')}</p>}
      {solved&&selectedSlot&&<strong lang="eu">{clue?.original??selectedSlot.word}</strong>}
      <p className="korapilo-current-bag"><b>{selectedRegion.id}. {t('eskualdea','región')}</b> <span>{regionOverflow?t('Letra gehiegi','Demasiadas letras'):remainingLetters.length?remainingLetters.join(' '):t('Osatuta ✓','Completa ✓')}</span></p>
    </div>
    <div className="korapilo-actions">
      <button type="button" className="korapilo-action" disabled={solved} onClick={()=>{setHints(n=>n+1);setChecked(true);setMessage(t('Taula oraindik ez dago osatuta. Markatutako gelaxkak berrikusi.','El tablero aún no está completo. Revisa las casillas marcadas.'));}}>{t('Egiaztatu (+1)','Comprobar (+1)')}</button>
      <button type="button" className="korapilo-action" disabled={solved||Boolean(board.givens[selected])||answers[selected]===cells.get(selected)?.letter} onClick={()=>hint('letter')}>{t('Letra (+1)','Letra (+1)')}</button>
      {onShare&&<button type="button" className="korapilo-action" onClick={()=>onShare({elapsedSec,hintsUsed})}>{copied?t('Kopiatuta ✓','Copiado ✓'):t('Partekatu','Compartir')}</button>}
    </div>
    </div>
    <div className="korapilo-layout">
      <div className="korapilo-scroll board-scroll-region" aria-label={t('Korapiloaren taula','Tablero de palabras')} style={{'--korapilo-cols':board.cols,'--korapilo-rows':board.rows} as CSSProperties}>
        <div className="korapilo-grid" style={{gridTemplateColumns:`repeat(${board.cols}, var(--korapilo-cell-size))`}}>
          {Array.from({length:board.rows*board.cols},(_,i)=>{
            const r=Math.floor(i/board.cols),c=i%board.cols,id=`${r},${c}`,cell=cells.get(id);
            if(!cell)return <div key={id} aria-hidden="true"/>;
            const ri=regionIndex.get(id)!,region=board.regions[ri];
            return <label key={id} className={'korapilo-cell '+(selected===id?'korapilo-selected ':'')+(selectedSlot?.cells.includes(id)?'korapilo-word':'')} style={{background:colors[ri%colors.length],borderTopWidth:regionIndex.get(`${r-1},${c}`)!==ri?3:1,borderLeftWidth:regionIndex.get(`${r},${c-1}`)!==ri?3:1,borderBottomWidth:regionIndex.get(`${r+1},${c}`)!==ri?3:1,borderRightWidth:regionIndex.get(`${r},${c+1}`)!==ri?3:1}}>
              <span aria-hidden="true">{region.id}</span>
              <input ref={el=>{if(el)refs.current.set(id,el);else refs.current.delete(id);}} aria-label={lang==='eu'?`${r+1}. errenkada, ${c+1}. zutabea, ${region.id}. eskualdea${board.givens[id]?', hasierako letra':''}`:`Fila ${r+1}, columna ${c+1}, región ${region.id}${board.givens[id]?', letra inicial':''}`} aria-invalid={checked&&grade.itemResults[id]==='wrong'} value={answers[id]||''} readOnly={Boolean(board.givens[id])||solved} autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" onFocus={()=>{setSelected(id);const matching=clueSlots.filter(s=>s.cells.includes(id));if(matching.length&&!matching.some(s=>s.id===activeWord))setActiveWord(matching[0].id);}} onClick={()=>{if(selected===id){const matching=board.slots.filter(s=>s.cells.includes(id));if(matching.length>1){const nextSlot=matching.find(s=>s.id!==activeWord);if(nextSlot)setActiveWord(nextSlot.id);}}}} onChange={e=>enter(id,e.target.value)} onKeyDown={e=>{
                const delta:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
                if(delta[e.key]){e.preventDefault();const [dr,dc]=delta[e.key];let rr=r+dr,cc=c+dc;while(rr>=0&&cc>=0&&rr<board.rows&&cc<board.cols){if(cells.has(`${rr},${cc}`)){focus(`${rr},${cc}`);break;}rr+=dr;cc+=dc;}return;}
                if(e.key==='Backspace'&&!board.givens[id]&&!solved&&!answers[id]){
                  e.preventDefault();
                  const prevId=findAdjacentEditableCell(id,-1);
                  if(prevId){setChecked(false);setAnswers(old=>({...old,[prevId]:''}));focus(prevId);}
                  return;
                }
                if(/^[a-zA-Z]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!board.givens[id]&&!solved&&answers[id]===e.key.toUpperCase()){
                  // Typing the same letter already in the cell still advances cleanly.
                  e.preventDefault();
                  const nextId=findAdjacentEditableCell(id,1);
                  if(nextId)focus(nextId);
                }
              }}/>
            </label>;
          })}
        </div>
      </div>
      <aside className="korapilo-deck">
        <div className="flex gap-2" role="group" aria-label={t('Taularen laguntza','Ayuda del tablero')}><button type="button" className="korapilo-action" aria-pressed={deck==='words'} onClick={()=>{setDeck('words');setLearning(true);}}>{t('Definizioak','Definiciones en euskera')}</button><button type="button" className="korapilo-action" aria-pressed={deck==='bags'} onClick={()=>setDeck('bags')}>{t('Letra-poltsak','Bolsas de letras')}</button></div>
        <div className="korapilo-deck-content">
        {deck==='words'&&<ol className="korapilo-definitions">{clueSlots.map((slot,i)=>{
          const term=slot.sourceCode?game.clues.find(c=>c.sourceCode===slot.sourceCode):undefined;
          return <li key={slot.id}><button type="button" className="korapilo-definition-item" aria-pressed={selectedSlot?.id===slot.id} onClick={()=>selectWord(slot.id)}><b>{i+1}. {slot.cells[0].split(',')[0]===slot.cells[1].split(',')[0]?'→':'↓'} · {slot.word.length} {t('letra','letras')}</b><span lang="eu">{term?.definition_eu??slot.supportClue}</span>{slot.supportClue&&<small>{t('Gurutze osagarria','Cruce complementario')}</small>}{solved&&<strong>{term?.original??slot.word}</strong>}</button></li>;
        })}</ol>}
        {deck==='bags'&&<>
        <div className="korapilo-bags">{board.regions.map((region,i)=>{
          const used=region.cells.map(id=>answers[id]||'').join('');const remaining=[...region.letters];let invalid=false;
          for(const ch of used){const n=remaining.indexOf(ch);if(n<0)invalid=true;else remaining.splice(n,1);}
          return <button type="button" key={region.id} aria-pressed={selectedRegion.id===region.id} className="korapilo-bag" style={{background:colors[i%colors.length]}} onClick={()=>focus(region.cells.find(id=>!board.givens[id])||region.cells[0])}><b>{region.id}.</b> <span className="tracking-widest">{region.letters}</span><small>{invalid?t('⚠ Letra gehiegi','⚠ Demasiadas letras'):remaining.length?`Falta: ${remaining.join(' ')}`:'✓'}</small></button>;
        })}</div></>}
        </div>
      </aside>
    </div>
    <div className="korapilo-tools">
      <button type="button" className="korapilo-action" aria-pressed={learning} onClick={()=>setLearning(v=>!v)}>{learning?t('Ikasteko modua ✓','Modo de aprendizaje ✓'):t('Ikasteko modua','Modo de aprendizaje')}</button>
      <details className="text-xs"><summary>{t('Nola jokatu','Cómo jugar')}</summary><p className="py-2">{lang==='eu'?game.instructions_eu:game.instructions_es} {t('Eskualdearen zenbakiak gelaxkak eta letra-poltsa lotzen ditu. Lehiaketa: denbora + 30 s laguntzako. Definizioak irakurtzea doakoa da.','El número de región relaciona casillas y bolsas de letras. Puntuación: tiempo + 30 s por ayuda. Leer las definiciones no penaliza.')}</p>{board.fallback&&<p>{t('Taula egokitua:','Tablero adaptado:')} {board.fallback.includes('smaller')?t('hitz gutxiago, hautatutako arloa mantenduta. ','menos palabras, manteniendo el ámbito seleccionado. '):''}{board.fallback.includes('givens')?t('hasierako letra gehiago soluzio bakarra bermatzeko.','más letras iniciales para garantizar una solución única.'):''}</p>}</details>
    </div>
    {learning&&picture&&<details className="text-sm"><summary>{t('Irudi-pista','Pista visual')}</summary><button type="button" className="korapilo-action" disabled={solved||!cluePictures.ready} onClick={()=>hint('image')}>{t('Irudia erakutsi (+1)','Mostrar imagen (+1)')}</button><PictureStatus pictures={cluePictures} eu={lang==='eu'}/>{answers['hint:image:'+clue!.id]&&cluePictures.ready&&<figure><img src={cluePictures.urls.get(picture.src)} alt={t('Hautatutako hitzaren irudi-pista','Pista visual de la palabra seleccionada')} className="w-20 h-20"/><figcaption className="text-xs">Health Icons · CC0 1.0</figcaption></figure>}</details>}
    <p role="status" className="empty:hidden">{solved?`${t('Zorionak! Korapiloa askatu duzu','¡Enhorabuena! Has resuelto el tablero')} · ${formatElapsedTime(elapsedSec)} · ${hintsUsed} ${t('laguntza','ayudas')} · ${score} ${t('puntu','puntos')}. ${t('Zure marka Osahitzen aurrerapenean gorde da.','Tu marca se ha registrado en el progreso de Osahitz.')}`:message}</p>
    {storageError&&<p role="alert">{storageError}</p>}
    {solved&&<VocabularyReview lang={lang} terms={game.clues.map(clue=>{
      const slot=board.slots.find(item=>item.sourceCode&&item.sourceCode===clue.sourceCode);
      return {code:clue.id,eu:clue.original,es:clue.translation_es,definition:clue.definition_eu,
        priority:!!answers['hint:image:'+clue.id]||slot?.cells.some(id=>!!answers['hint:letter:'+id])};
    })}/>}
    {records.length>0&&<details className="text-sm"><summary>{t('Nire markak · nabigatzaile honetan','Mis marcas · en este navegador')}</summary><p className="text-xs">{t('Taulak tamaina eta zailtasun desberdinekoak izan daitezke.','Los tableros pueden variar en tamaño y dificultad.')}</p><ol>{records.slice(0,5).map(r=><li key={r.id}>{r.id} · {formatElapsedTime(r.seconds)} · {r.hints} {t('laguntza','ayudas')} · {r.score} {t('puntu','puntos')}</li>)}</ol></details>}
    <details className="text-xs text-slate-600"><summary>{t('Hitzak eta iturriak','Palabras y fuentes')}</summary><p>{t('Osasun-hitzak: Osahitzen argitaratutako corpusa. Gurutze osagarriak:','Términos sanitarios: corpus publicado de Osahitz. Cruces complementarios:')} <a href={WORDLE_GENERAL_SOURCE.url} target="_blank" rel="noreferrer">{WORDLE_GENERAL_SOURCE.label}</a> · <a href={WORDLE_GENERAL_SOURCE.licenseUrl}>{WORDLE_GENERAL_SOURCE.license}</a>. {t('Hautatutako bost letrako formak maiuskulaz. Sailkapena nabigatzaile honetako denboretan oinarritzen da; ez dago lineako jokalari anitzeko sailkapenik.','Formas seleccionadas de cinco letras en mayúsculas. Clasificación basada en los tiempos de este navegador; no hay clasificación multijugador en línea.')}</p></details>
  </section>;
}
