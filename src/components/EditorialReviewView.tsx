import { useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldAlert } from 'lucide-react';
import type {
  CorpusSnapshot,
  EditorialState,
  GameInstance,
  UILang,
} from '../types/osasun';
import { validateGame } from '../engines/registry';
import { getGameMeta, UI_COPY } from '../i18n/translations';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  games: GameInstance[];
  onUpdateGameEditorial: (gameId: string, state: EditorialState, notes: string) => void;
}

export function EditorialReviewView({
  lang,
  corpus,
  games,
  onUpdateGameEditorial,
}: Props) {
  const t = UI_COPY[lang];
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<'games' | 'corpus'>('games');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const handleEditorial = (game: GameInstance, state: EditorialState, notes: string) => {
    setErrorMsg(null);
    try {
      if (state === 'approved') {
        const validation = validateGame(game);
        if (!validation.valid) throw new Error(validation.errors.join(' '));
      }
      onUpdateGameEditorial(game.id, state, notes);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo guardar la revisión.');
    }
  };

  const flaggedEntries = corpus.entries.filter(
    (e) =>
      e.editorial_state !== 'approved' ||
      Boolean(e.editorial_notes) ||
      corpus.assignments.some(
        (a) => a.entry_code === e.code && (a.review_state === 'suggested' || a.review_state === 'rejected')
      )
  );

  return (
    <div className="space-y-8 pb-16">
      <header className="border-b-2 border-[#E2D9C8] pb-5 space-y-2">
        <p className="text-xs font-bold text-[#0D7A82]">
          {lang === 'eu'
            ? 'Kalitate-kontrola · Argitaratua ≠ baliozkotua'
            : 'Control editorial · Publicado ≠ autorizado para imprenta'}
        </p>
        <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">
          {t.sections.review}
        </h1>
        <p className="text-sm text-[#51646F] max-w-3xl">
          {lang === 'eu'
            ? 'Datu-basean argitaratuta egoteak ez du automatikoki baliozkotze linguistiko independentea bermatzen. Onartu hemen denborapasak aldizkari definitiboetan sartu aurretik.'
            : 'El estado «published» en la base de datos no garantiza por sí solo validación lingüística independiente. Revisa y aprueba aquí las partidas antes de incorporarlas a revistas definitivas.'}
        </p>
      </header>

      {errorMsg && <p role="alert" className="text-sm text-[#B42318]">{errorMsg}</p>}
      <div className="flex items-center gap-1 p-1 bg-[#E9DFCD] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('games')}
          className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
            tab === 'games' ? 'bg-white text-[#1B2A32] shadow-xs' : 'text-[#51646F]'
          }`}
        >
          {lang === 'eu'
            ? `Partiden berrikuspena (${games.length})`
            : `Revisión de partidas (${games.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('corpus')}
          className={`px-4 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
            tab === 'corpus' ? 'bg-white text-[#1B2A32] shadow-xs' : 'text-[#51646F]'
          }`}
        >
          {lang === 'eu'
            ? `Hiztegiko oharrak eta baztertuak (${flaggedEntries.length})`
            : `Auditoría de vocabulario (${flaggedEntries.length})`}
        </button>
      </div>

      {tab === 'games' ? (
        games.length === 0 ? (
          <div className="bg-white border border-[#DCE2E5] p-12 text-center text-sm text-[#52626D]">
            {t.common.noData}
          </div>
        ) : (
          <div className="space-y-4">
            {games.map((g) => {
              const meta = getGameMeta(g.gameType);
              const provisionalCount = g.sourceTerms.filter((x) => x.provisional).length;
              const currentNotes = notesDraft[g.id] ?? g.editorialNotes ?? '';
              const validation = validateGame(g);
              return (
                <article key={g.id} className="tile-card p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-[#51646F]">
                        {meta.number}. {lang === 'eu' ? meta.name_eu : meta.name_es} · {g.id} ·{' '}
                        <strong
                          className={
                            g.editorialState === 'approved'
                              ? 'text-[#15805E]'
                              : g.editorialState === 'pending'
                                ? 'text-[#D97706]'
                                : 'text-[#1B2A32]'
                          }
                        >
                          {t.editorial[g.editorialState]}
                        </strong>
                      </div>
                      <h2 className="font-display text-xl font-extrabold text-[#1B2A32]">
                        {g.title}
                      </h2>
                      <p className="text-xs text-[#51646F]">
                        {g.sourceTerms.length} {lang === 'eu' ? 'termino' : 'términos'} ·{' '}
                        {provisionalCount > 0
                          ? lang === 'eu'
                            ? `${provisionalCount} sailkapen proposaturekin`
                            : `${provisionalCount} con clasificación sugerida`
                          : lang === 'eu'
                            ? 'Ez dago proposatutako sailkapenik partida honetan'
                            : 'Sin clasificaciones sugeridas en esta partida'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditorial(g, 'approved', currentNotes)}
                        disabled={!validation.valid}
                        className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-[#15805E] text-white hover:bg-[#11694D] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.common.approveForPrint}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditorial(g, 'reviewed', currentNotes)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#0D7A82] text-[#0D7A82] hover:bg-[#E6F5F6] cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.common.markReviewed}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditorial(g, 'draft', currentNotes)}
                        className="px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] text-[#51646F] hover:border-[#1B2A32] cursor-pointer"
                      >
                        {t.common.backToDraft}
                      </button>
                    </div>
                  </div>

                  {!validation.valid && <p className="text-xs text-[#B42318]">{validation.errors.join(' ')}</p>}
                  <div className="space-y-1.5">
                    <label htmlFor={`notes-${g.id}`} className="block text-xs font-bold text-[#1B2A32]">
                      {lang === 'eu' ? 'Ohar editorialak' : 'Notas editoriales de revisión'}
                    </label>
                    <textarea
                      id={`notes-${g.id}`}
                      rows={2}
                      value={currentNotes}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [g.id]: e.target.value }))
                      }
                      placeholder={
                        lang === 'eu'
                          ? 'Gehitu berrikuspen-oharrak edo zuzenketa terminologikoak...'
                          : 'Añade observaciones terminológicas o cambios pendientes...'
                      }
                      className="studio-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="bg-white border border-[#DCE2E5] divide-y divide-[#DCE2E5]">
          {flaggedEntries.map((entry) => {
            const links = corpus.assignments.filter((a) => a.entry_code === entry.code);
            return (
              <div key={entry.code} className="p-5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  {entry.editorial_state === 'blocked' && (
                    <ShieldAlert className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
                  )}
                  <strong className="text-[#172026]">{entry.code}</strong>
                  <span>·</span>
                  <span className="font-semibold text-[#0E4D52]">{entry.lemma_eu}</span>
                  <span>({entry.meaning_es})</span>
                  <span>·</span>
                  <span className="text-[#9A3412]">{entry.editorial_state}</span>
                </div>
                <p className="text-[#52626D]">{entry.definition_eu}</p>
                {entry.editorial_notes && (
                  <p className="text-[#9A3412] font-medium">{entry.editorial_notes}</p>
                )}
                <div className="font-mono text-[11px] text-[#52626D]">
                  {links.map((l) => `${l.specialty_code} [${l.review_state}]`).join(' · ')}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
