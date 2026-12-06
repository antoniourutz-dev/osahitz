import { PRINT_BRAND, PRINT_ACCENT, sheetLabel, printInstructions } from '../utils/printPresentation';
import { useMemo } from 'react';
import type { GameInstance, PrintSettings, UILang } from '../types/osasun';
import { validateCrosswordBoard } from '../engines/crosswordEngine';
import { getGameMeta, UI_COPY } from '../i18n/translations';
import { formatClueText } from '../utils/clueFormatter';

interface Props {
  game: GameInstance;
  settings: PrintSettings;
  teacher: boolean;
  lang: UILang;
  pageNumber?: number;
}

/**
 * Content preview in A4 / A5 proportions, rendered directly from the
 * SAME GameInstance object as the interactive board and PDF/Word exporters.
 * Physical pagination is computed by the PDF/Word renderer.
 */
export function PrintSheetPreview({
  game,
  settings,
  teacher,
  lang,
  pageNumber,
}: Props) {
  const { board } = game;
  const meta = getGameMeta(game.gameType);
  const t = UI_COPY[lang];
  const isBW = settings.colorMode === 'bw';
  const isA5 = settings.format === 'A5';

  const crosswordCells = useMemo(() => {
    if (board.kind !== 'gurutzegrama') return null;
    try {
      return validateCrosswordBoard(board, game.clueLang);
    } catch {
      return null;
    }
  }, [board, game.clueLang]);

  const accentText = isBW ? 'text-black' : 'text-[#007F93]';
  const accentBorder = isBW ? 'border-black' : 'border-[#0E4D52]';
  const softBg = isBW ? 'bg-neutral-100' : 'bg-[#EBF4F4]';

  return (
    <article
      data-testid={teacher ? 'print-sheet-teacher' : 'print-sheet-student'}
      className={`print-sheet w-full min-w-0 bg-white text-black border border-[#DCE2E5] shadow-sm mx-auto flex flex-col justify-between ${
        isA5 ? 'max-w-[560px] p-6' : 'max-w-[780px] p-9'
      }`}
    >
      <div className="space-y-4">
        {/* Editorial Running Top Rule */}
        <header className="p-4 flex flex-wrap items-center justify-between gap-4 text-white" style={{ backgroundColor: isBW ? '#000000' : '#' + PRINT_ACCENT }}>
          <span className="text-3xl font-bold">
            {PRINT_BRAND}
            <span className="block text-[10px] mt-1">OSASUN EUSKARA IKASTEKO</span>
          </span>
          <span className="text-[11px] font-bold uppercase">
            {sheetLabel(teacher, lang)}
          </span>
        </header>

        {/* Title & Metadata */}
        <div className="space-y-1">
          <h2 className={`font-sans text-center font-bold text-[#193B4A] ${isA5 ? 'text-xl' : 'text-2xl'}`}>
            {game.title}
          </h2>
          <p className="text-[11px] text-neutral-600 font-mono">
            ID {game.id}
            {game.editorialState !== 'approved' ? ` · ${lang === 'eu' ? 'ZIRRIBORROA' : 'BORRADOR'}` : ''}
            {settings.showDifficulty ? ` · ${t.difficulty[game.difficulty]}` : ''}
            {settings.showSpecialty && (game.studyScopeLabels?.[lang] || game.specialties).length
              ? ` · ${(game.studyScopeLabels?.[lang] || game.specialties).join(', ')}`
              : ''}
            {settings.showProvenance
              ? ` · ${game.sourceMode === 'demo' ? 'Demo corpusa' : 'Osahitz'}`
              : ''}
          </p>
          <p className="text-xs text-neutral-800 pt-1 leading-relaxed">
            {printInstructions(game, lang)}
          </p>
        </div>

        <hr className="border-neutral-300" />

        {/* Printable Mechanics */}
        {board.kind === 'gurutzegrama' && crosswordCells && (
          <div className="space-y-5">
            <div className="overflow-x-auto py-1">
              <div
                className="grid gap-0 w-max mx-auto"
                style={{
                  gridTemplateColumns: `repeat(${board.grid_cols}, ${isA5 ? '22px' : '28px'})`,
                }}
              >
                {Array.from({ length: board.grid_rows }, (_, r) =>
                  Array.from({ length: board.grid_cols }, (_, c) => {
                    const cell = crosswordCells.get(`${r},${c}`);
                    if (!cell) {
                      return (
                        <div
                          key={`${r},${c}`}
                          style={{ width: isA5 ? 22 : 28, height: isA5 ? 22 : 28 }}
                        />
                      );
                    }
                    return (
                      <div
                        key={`${r},${c}`}
                        style={{ width: isA5 ? 22 : 28, height: isA5 ? 22 : 28 }}
                        className={`relative border border-black flex items-center justify-center font-mono text-xs font-bold ${
                          teacher ? softBg : 'bg-white'
                        }`}
                      >
                        {cell.number && (
                          <span className="absolute top-0 left-0.5 text-[8px] leading-tight text-neutral-600 font-sans">
                            {cell.number}
                          </span>
                        )}
                        <span>{teacher ? cell.letter : ''}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {(['H', 'V'] as const).map((dir) => (
                <div key={dir} className="space-y-1.5">
                  <h3 className={`font-sans font-bold uppercase tracking-wider text-[11px] ${accentText}`}>
                    {dir === 'H'
                      ? lang === 'eu'
                        ? 'Horizontalak'
                        : 'Horizontales'
                      : lang === 'eu'
                        ? 'Bertikalak'
                        : 'Verticales'}
                  </h3>
                  <ul className="space-y-1">
                    {board.entries
                      .filter((e) => e.dir === dir)
                      .sort((a, b) => a.number - b.number)
                      .map((w) => (
                        <li key={w.id} className="leading-snug">
                          <strong className={accentText}>{w.number}.</strong>{' '}
                          {formatClueText(w, game.clueLang)}{' '}
                          <span className="text-neutral-500">({w.word.length})</span>
                          {teacher && (
                            <span className={`font-mono font-bold ml-1 ${accentText}`}>
                              · {w.word}
                            </span>
                          )}
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {board.kind === 'hitz_multzoak' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {board.tiles.map((tile) => {
                const grp = board.groups.find((g) => g.id === tile.groupId);
                return (
                  <div
                    key={tile.code}
                    className={`border border-black p-2.5 min-h-[58px] flex flex-col justify-between ${
                      teacher ? softBg : 'bg-white'
                    }`}
                  >
                    <div className="flex justify-end">
                      <span className="border border-black px-1.5 text-[10px] font-mono">
                        {teacher && grp ? grp.patternMark : '\u00A0\u00A0'}
                      </span>
                    </div>
                    <div className="text-center font-bold text-xs uppercase">{tile.label}</div>
                  </div>
                );
              })}
            </div>
            <div className="space-y-2 text-xs pt-2">
              {(['I', 'II', 'III', 'IV'] as const).map((mark, i) => {
                const g = board.groups[i];
                return (
                  <div key={mark} className="border-b border-neutral-400 pb-1">
                    <strong>{mark}.</strong>{' '}
                    {teacher && g
                      ? `${lang === 'eu' ? g.title_eu : g.title_es}: ${g.terms
                          .map((x) => x.lemma_eu)
                          .join(', ')}`
                      : ''}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {board.kind === 'hitzsudokua' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {board.concepts.map((c) => (
                <div key={c.code}>
                  <strong className="font-mono">[{c.symbol}]</strong> {c.lemma_eu} ↔ {c.meaning_es}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 border-2 border-black max-w-[360px] mx-auto">
              {board.cells.map((cell) => {
                const concept = board.concepts.find((k) => k.symbol === cell.solutionSymbol)!;
                const show = cell.given || teacher;
                return (
                  <div
                    key={`${cell.r},${cell.c}`}
                    className={`p-2 min-h-[58px] flex flex-col items-center justify-center text-center text-xs ${
                      cell.r === 1 ? 'border-b-2 border-b-black' : 'border-b border-b-neutral-400'
                    } ${
                      cell.c === 1 ? 'border-r-2 border-r-black' : 'border-r border-r-neutral-400'
                    } ${cell.given ? softBg : 'bg-white'}`}
                  >
                    {show && (
                      <>
                        <span className="text-[9px] font-mono">[{concept.symbol}]</span>
                        <span className={cell.given ? 'font-bold' : accentText}>
                          {cell.displayLang === 'eu'
                            ? concept.shortLabel_eu
                            : concept.shortLabel_es}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {board.kind === 'hitzkodea' && (
          <div className="space-y-3 text-xs">
            {board.rows.map((r) => (
              <div key={r.code} className="space-y-1">
                <div>
                  <strong>{r.index}.</strong> {formatClueText(r, game.clueLang)}
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: r.word.length }, (_, i) => (
                    <span
                      key={i}
                      className={`w-6 h-6 flex items-center justify-center font-mono text-xs font-bold ${
                        i === r.extractIndex
                          ? `border-2 border-black ${softBg}`
                          : 'border border-black bg-white'
                      }`}
                    >
                      {teacher ? r.word[i] : ''}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <div className="pt-2">
              <div className="font-bold uppercase text-[11px] mb-1">
                {lang === 'eu' ? 'Kode sekretua:' : 'Palabra clave:'}
              </div>
              <div className="flex gap-1.5">
                {Array.from({ length: board.targetWord.length }, (_, i) => (
                  <span
                    key={i}
                    className={`w-8 h-8 border-2 border-black flex items-center justify-center font-mono text-sm font-bold ${
                      teacher ? softBg : 'bg-white'
                    }`}
                  >
                    {teacher ? board.targetWord[i] : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {board.kind === 'hitzlabirintoa' && (
          <div className="space-y-3">
            <p className="text-xs font-semibold">
              {lang === 'eu' ? board.rule_eu : board.rule_es}
            </p>
            <div
              className="grid border border-black"
              style={{ gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))` }}
            >
              {board.cells.map((cell) => (
                <div
                  key={`${cell.r},${cell.c}`}
                  className={`border border-black p-2 min-h-[54px] flex flex-col items-center justify-center text-center text-xs ${
                    teacher && cell.inSolutionPath ? `${softBg} font-bold` : 'bg-white'
                  }`}
                >
                  {cell.isStart && <span className="text-[9px] font-mono uppercase">IRTEERA</span>}
                  {cell.isGoal && <span className="text-[9px] font-mono uppercase">HELMUGA</span>}
                  <span>{cell.lemma_eu}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {board.kind === 'hitz_loturak' && <div className="space-y-3 text-xs">
          <div className="border border-black p-3"><strong>{lang==='eu'?'Hasiera':'Inicio'}</strong> · {board.startClue}</div>
          <p>{lang==='eu'?'Idatzi fitxen ordena edo moztu eta lotu.':'Escribe el orden de las fichas o recórtalas y encadénalas.'}</p>
          <div className="border border-black p-2 font-mono">{teacher?board.solutionOrder.join(' → '):board.tiles.map(()=> '____').join(' → ')}</div>
          {(teacher?board.solutionOrder.map(id=>board.tiles.find(t=>t.id===id)!):board.tiles).map(tile=><div key={tile.id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] border border-dashed border-black break-inside-avoid"><div className="p-3 border-r border-black"><span className="block font-mono text-[10px]">{tile.id}</span><strong>{tile.term}</strong></div><div className="p-3">{tile.nextClue||(lang==='eu'?'AMAIERA':'FIN')}</div></div>)}
        </div>}
        {board.kind === 'kontsulta' && <div className="space-y-4 text-xs">
          {board.cards.map((card,i)=><section key={card.id} className="border border-black p-3 space-y-2 break-inside-avoid">
            <h3 className="font-bold">{i+1}. {lang==='eu'?card.title_eu:card.title_es} · {card.level}</h3>
            <p>{lang==='eu'?card.context_eu:card.context_es}</p>
            {card.turns.map(turn=><p key={turn.id}><strong>{lang==='eu'?turn.speaker_eu:turn.speaker_es}:</strong> {turn.text_eu}</p>)}
            <p><strong>{lang==='eu'?card.target_speaker_eu:card.target_speaker_es}:</strong> {teacher?card.answer:'___________________'}</p>
            <p className="font-bold">{lang==='eu'?card.prompt_eu:card.prompt_es}</p>
            {card.options.map((o,j)=><p key={o}>{teacher&&o===card.answer?'[X]':'[ ]'} {String.fromCharCode(65+j)}. {o}</p>)}
            {teacher&&<p>{lang==='eu'?card.explanation_eu:card.explanation_es}</p>}
            <p className="text-[10px]">{card.source}</p>
          </section>)}
        </div>}
        {board.kind==='hitz_ezkutua'&&<p className="text-xs">{lang==='eu'?'Eguneko jokoa sarean bakarrik dago.':'El reto diario solo está disponible en línea.'}</p>}

        {/* Generic clean editorial print layout for remaining structured games */}
        {board.kind !== 'gurutzegrama' &&
          board.kind !== 'hitz_multzoak' &&
          board.kind !== 'hitzsudokua' &&
          board.kind !== 'hitzkodea' &&
          board.kind !== 'hitzlabirintoa' && board.kind !== 'hitz_loturak' && board.kind !== 'kontsulta' && board.kind !== 'hitz_ezkutua' && (
            <div className="space-y-3 text-xs">
              {board.kind === 'hitzeraikuntza' && (
                <div className="border border-black p-3">
                  <div className="font-bold uppercase text-[10px] mb-1">
                    {lang === 'eu' ? 'Zatien bankua' : 'Banco de fragmentos'}
                  </div>
                  <div className="flex flex-wrap gap-2 font-mono">
                    {board.pool.map((f) => (
                      <span key={f.id}>[{f.text}]</span>
                    ))}
                  </div>
                </div>
              )}
              {board.kind === 'aditz_zirkuitua' && (
                <div className="border border-black p-3 font-mono">
                  <strong>{lang === 'eu' ? 'Aditzak:' : 'Verbos:'}</strong>{' '}
                  {board.verbs.map((v, i) => `${String.fromCharCode(65 + i)}. ${v}`).join(' · ')}
                </div>
              )}
              <table className="w-full border-collapse border border-black text-xs">
                <thead>
                  <tr className={softBg}>
                    <th className="border border-black px-2 py-1.5 text-left w-20">#</th>
                    <th className="border border-black px-2 py-1.5 text-left">
                      {lang === 'eu' ? 'Pista / Ataza' : 'Pista / Consigna'}
                    </th>
                    <th className="border border-black px-2 py-1.5 text-left w-40">
                      {lang === 'eu' ? 'Erantzuna' : 'Respuesta'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {game.clues.map((c) => (
                    <tr key={c.id}>
                      <td className="border border-black px-2 py-2 font-mono font-bold align-top">
                        {c.label}
                      </td>
                      <td className="border border-black px-2 py-2 align-top">
                        {formatClueText(c, game.clueLang)}
                      </td>
                      <td
                        className={`border border-black px-2 py-2 font-mono align-top ${
                          teacher ? `${softBg} font-bold` : ''
                        }`}
                      >
                        {teacher ? c.original : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {/* Editorial Footer */}
      <footer className="mt-8 pt-2 border-t border-neutral-300 flex items-center justify-between text-[10px] text-neutral-600 font-mono">
        <span>
          {PRINT_BRAND}
        </span>
        <span className="tabular-nums">{pageNumber}</span>
      </footer>
    </article>
  );
}
