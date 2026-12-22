import {Picture,CrosswordGrid} from './VisualLibraryView';
import {visualCredits,type VisualCrossword} from '../data/visualLexicon';

export function CrosswordPaper({board,eu,printSolution}:{board:VisualCrossword;eu:boolean;printSolution:boolean}){
 return <div className="visual-print-only visual-print-sheet"><header className="visual-paper-heading"><h1>OsaHitz · {eu?'Irudi-gurutzegrama':'Crucigrama visual'}</h1><p>{printSolution?(eu?'Erantzunak':'Soluciones'):(eu?'Ikaslearen fitxa':'Ficha del alumno')}</p></header><CrosswordGrid board={board} solution={printSolution} print/><div className="visual-paper-clues">{board.entries.map(e=><div key={e.card.id} className="visual-paper-clue"><Picture card={e.card} eu={eu} eager className="w-14 h-14"/><strong>{e.number} {e.dir==='H'?'→':'↓'}</strong><span>{printSolution?e.card.eu:'________________'}</span></div>)}</div><p className="visual-paper-credit">{visualCredits(board.entries.map(e=>e.card)).map(line=><span className="block break-all" key={line}>{line}</span>)}</p></div>;
}
