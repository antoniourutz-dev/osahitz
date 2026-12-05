import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  Lock,
  Printer,
  RefreshCw,
  Save,
  Unlock,
} from 'lucide-react';
import type {
  ClueLang,
  CorpusSnapshot,
  DifficultyLevel,
  GameConfig,
  GameInstance,
  GameType,
  PrintSettings,
  UILang,
} from '../types/osasun';
import { allGroupIds, BROAD_SPECIALTY_GROUPS } from '../data/oposikAdapter';
import { countEligibleTerms, generateGame, validateGame } from '../engines/registry';
import { downloadGamePdf } from '../exporters/pdfExporter';
import { downloadGameWord } from '../exporters/wordExporter';
import { GAME_CATALOG, getGameMeta, UI_COPY } from '../i18n/translations';
import { getClueParts, localizeEditorialWarning, type ClueTextSource } from '../utils/clueFormatter';
import { GameBoardInteractive } from './GameBoardInteractive';
import { GameMotifIcon } from './GameMotifIcon';
import { PrintSheetPreview } from './PrintSheetPreview';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  printSettings: PrintSettings;
  activeGame: GameInstance | null;
  selectedGameType: GameType;
  initialSpecialtyCodes?: string[];
  globalExcludedCodes: string[];
  onGameTypeChange: (type: GameType) => void;
  onGameGenerated: (game: GameInstance) => void;
  onSaveGame: (game: GameInstance) => void;
  onDuplicateGame: (game: GameInstance) => void;
  onOpenInPlayer: (game: GameInstance) => void;
  onUpdateActiveGame: (game: GameInstance) => void;
}

function makeFreshSeed(type: GameType): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${type.slice(0, 4).toUpperCase()}-${num}`;
}

const EDITABLE_CLUE_GAMES = new Set<GameType>([
  'gurutzegrama', 'hitzkodea', 'hexahitz', 'osasun_roskoa', 'hitzeraikuntza', 'osasunmetro',
]);

/** Edit the model shared by the player and exporters and invalidate approval. */
export function editGameClue(game: GameInstance, clueId: string, newText: string): GameInstance {
  if (!EDITABLE_CLUE_GAMES.has(game.gameType) || !game.clues.some((clue) => clue.id === clueId)) return game;
  const patch = <T extends ClueTextSource>(clue: T): T => ({
    ...clue,
    clue: newText,
    ...(game.clueLang === 'es'
      ? { translation_es: newText }
      : { definition_eu: newText, translation_es: getClueParts(clue, game.clueLang).helperEs ?? undefined }),
  });
  let board = game.board;
  switch (board.kind) {
    case 'gurutzegrama': board = { ...board, entries: board.entries.map((entry) => entry.id === clueId ? patch(entry) : entry) }; break;
    case 'hitzkodea': board = { ...board, rows: board.rows.map((row) => row.code === clueId ? patch(row) : row) }; break;
    case 'hexahitz': board = { ...board, petals: board.petals.map((petal) => petal.code === clueId ? patch(petal) : petal) }; break;
    case 'osasun_roskoa': board = { ...board, slots: board.slots.map((slot) => slot.letter === clueId ? patch(slot) : slot) }; break;
    case 'hitzeraikuntza': board = { ...board, expressions: board.expressions.map((expression) => expression.id === clueId ? patch(expression) : expression) }; break;
    case 'osasunmetro': board = { ...board, stations: board.stations.map((station) => station.code === clueId ? patch(station) : station) }; break;
  }
  return {
    ...game,
    clues: game.clues.map((clue) => clue.id === clueId ? patch(clue) : clue),
    board,
    editorialState: 'pending',
    updatedAt: new Date().toISOString(),
  };
}

export function GameGeneratorView({
  lang,
  corpus,
  printSettings,
  activeGame,
  selectedGameType,
  initialSpecialtyCodes = [],
  globalExcludedCodes,
  onGameTypeChange,
  onGameGenerated,
  onSaveGame,
  onDuplicateGame,
  onOpenInPlayer,
  onUpdateActiveGame,
}: Props) {
  const t = UI_COPY[lang];
  const meta = getGameMeta(selectedGameType);

  const [selectedGroups, setSelectedGroups] = useState<string[]>(() => allGroupIds());
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>(() => initialSpecialtyCodes); 
  const [specialtyQuery, setSpecialtyQuery] = useState('');
  const [wordCount, setWordCount] = useState<number>(meta.defaultCount);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('ertaina');
  const [clueLang, setClueLang] = useState<ClueLang>('eu');
  const [includePhrases, setIncludePhrases] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [seed, setSeed] = useState<string>(() => makeFreshSeed(selectedGameType));
  const [lockSeed, setLockSeed] = useState<boolean>(false);
  const [localExcluded, setLocalExcluded] = useState<string[]>([]);
  const [allowProvisional, setAllowProvisional] = useState<boolean>(true);

  const [viewMode, setViewMode] = useState<'interactive' | 'print'>('interactive');
  const [printTeacher, setPrintTeacher] = useState<boolean>(false);
  const [previewSettings, setPreviewSettings] = useState<PrintSettings>(printSettings);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyExport, setBusyExport] = useState<string | null>(null);

  const combinedExcluded = useMemo(
    () => Array.from(new Set([...globalExcludedCodes, ...localExcluded])),
    [globalExcludedCodes, localExcluded]
  );

  const currentConfig: GameConfig = useMemo(
    () => ({
      gameType: selectedGameType,
      seed,
      title,
      selectedGroupIds: selectedGroups,
      selectedSpecialtyCodes: selectedSpecialties,
      wordCount,
      difficulty,
      includePhrases,
      clueLang,
      excludedCodes: combinedExcluded,
      includedCodes: [],
      allowProvisionalSpecialties: allowProvisional,
    }),
    [
      selectedGameType,
      seed,
      title,
      selectedGroups,
      selectedSpecialties,
      wordCount,
      difficulty,
      includePhrases,
      clueLang,
      combinedExcluded,
      allowProvisional,
    ]
  );

  const eligibleCount = useMemo(
    () => countEligibleTerms(corpus, currentConfig),
    [corpus, currentConfig]
  );

  const groupCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const g of BROAD_SPECIALTY_GROUPS) {
      out[g.id] = countEligibleTerms(corpus, {
        ...currentConfig,
        selectedGroupIds: [g.id],
        selectedSpecialtyCodes: [],
      });
    }
    return out;
  }, [corpus, currentConfig]);

  const selectableSpecialties = useMemo(() => {
    const normalized = specialtyQuery.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const active = corpus.specialties.filter((sp) => sp.active !== false);
    return active
      .filter((sp) => !normalized ||
        [sp.code, sp.name_eu, sp.name_es].some((text) =>
          text.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(normalized)))
      .sort((a, b) => (lang === 'eu' ? a.name_eu : a.name_es).localeCompare(lang === 'eu' ? b.name_eu : b.name_es));
  }, [corpus.specialties, specialtyQuery, lang]);

  const specialtyTermCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const specialty of selectableSpecialties) {
      counts.set(specialty.code, countEligibleTerms(corpus, {
        ...currentConfig,
        selectedGroupIds: [],
        selectedSpecialtyCodes: [specialty.code],
      }));
    }
    return counts;
  }, [corpus, selectableSpecialties, currentConfig]);

  const handleSelectGameType = (type: GameType) => {
    const nextMeta = getGameMeta(type);
    onGameTypeChange(type);
    setWordCount(nextMeta.defaultCount);
    setIncludePhrases(nextMeta.supportsPhrases && type === 'hitzeraikuntza');
    if (!lockSeed) setSeed(makeFreshSeed(type));
    setErrorMsg(null);
  };

  const handleGenerate = (useNewSeed: boolean) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const nextSeed = useNewSeed && !lockSeed ? makeFreshSeed(selectedGameType) : seed;
    if (nextSeed !== seed) setSeed(nextSeed);

    try {
      const generated = generateGame(corpus, { ...currentConfig, seed: nextSeed });
      onGameGenerated(generated);
      setStatusMsg(
        lang === 'eu'
          ? `Partida sortua (${generated.id} · hazia: ${generated.seed}).`
          : `Partida generada (${generated.id} · semilla: ${generated.seed}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'eu'
            ? 'Ezin izan da partida sortu hautaketa honekin.'
            : 'No se pudo generar la partida con esta selección.'
      );
    }
  };

  const handleEditClue = (clueId: string, newText: string) => {
    if (!activeGame) return;
    onUpdateActiveGame(editGameClue(activeGame, clueId, newText));
    setStatusMsg(null);
  };

  const runLibraryAction = (action: () => void, success?: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      action();
      if (success) setStatusMsg(success);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo guardar el cambio.');
    }
  };

  const handleExcludeTermAndRegenerate = (code: string) => {
    const nextExcluded = Array.from(new Set([...localExcluded, code]));
    setLocalExcluded(nextExcluded);
    const nextSeed = lockSeed ? seed : makeFreshSeed(selectedGameType);
    setSeed(nextSeed);
    try {
      const generated = generateGame(corpus, {
        ...currentConfig,
        excludedCodes: Array.from(new Set([...globalExcludedCodes, ...nextExcluded])),
        seed: nextSeed,
      });
      onGameGenerated(generated);
      setStatusMsg(
        lang === 'eu'
          ? `${code} baztertu eta taula berria sortu da.`
          : `Término ${code} excluido y tablero regenerado.`
      );
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al regenerar.');
    }
  };

  const handleExportPdf = (teacher: boolean) => {
    if (!activeGame) return;
    setBusyExport(teacher ? 'pdf-t' : 'pdf-s');
    try {
      downloadGamePdf(activeGame, {
        teacher,
        settings: previewSettings,
        lang,
      });
      setStatusMsg(
        lang === 'eu'
          ? `PDF bektoriala deskargatu da (${teacher ? 'soluzioak' : 'ikaslea'}).`
          : `PDF vectorial descargado (${teacher ? 'soluciones' : 'estudiante'}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF export error');
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportWord = async (teacher: boolean) => {
    if (!activeGame) return;
    setBusyExport(teacher ? 'word-t' : 'word-s');
    try {
      await downloadGameWord(activeGame, {
        teacher,
        settings: previewSettings,
        lang,
      });
      setStatusMsg(
        lang === 'eu'
          ? `Word editagarria (.docx) deskargatu da (${teacher ? 'soluzioak' : 'ikaslea'}).`
          : `Word editable (.docx) descargado (${teacher ? 'soluciones' : 'estudiante'}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Word export error');
    } finally {
      setBusyExport(null);
    }
  };

  const validation = useMemo(
    () => (activeGame ? validateGame(activeGame) : null),
    [activeGame]
  );

  return (
    <div className="space-y-8 pb-16">
      {/* Game Mechanic Selector Strip */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">
            {t.sections.generator}
          </h1>
          <p className="text-xs font-mono font-bold text-[#51646F]">
            {meta.number}. {lang === 'eu' ? meta.name_eu : meta.name_es} · {eligibleCount}{' '}
            {t.common.eligibleTerms}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {GAME_CATALOG.map((g) => {
            const active = g.id === selectedGameType;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGameType(g.id)}
                style={
                  active
                    ? { backgroundColor: g.accentHex, borderColor: '#1B2A32', color: '#FFFFFF' }
                    : undefined
                }
                className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                  active
                    ? 'shadow-[0_3px_0_0_#1B2A32] -translate-y-0.5'
                    : 'bg-white text-[#1B2A32] border-[#E2D9C8] hover:border-[#1B2A32]'
                }`}
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={
                    active
                      ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                      : { backgroundColor: g.softBgHex, color: g.accentHex }
                  }
                >
                  <GameMotifIcon type={g.id} className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono opacity-75">{g.number}</div>
                  <div className="text-xs font-bold truncate">
                    {lang === 'eu' ? g.name_eu : g.name_es}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT CONFIGURATION PANEL */}
        <aside className="lg:col-span-4 tile-card p-6 space-y-5">
          <div className="space-y-1 border-b-2 border-[#F1E8D8] pb-4">
            <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? 'Konfigurazio unibertsala' : 'Ajustes de la partida'}
            </h2>
            <p className="text-xs text-[#51646F]">
              {lang === 'eu' ? meta.tagline_eu : meta.tagline_es}
            </p>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="gen-title" className="block text-xs font-bold text-[#1B2A32]">
              {lang === 'eu' ? 'Pasatiempoaren izenburua' : 'Título del pasatiempo'}
            </label>
            <input
              id="gen-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'eu' ? meta.name_eu : meta.name_es}
              className="studio-input w-full px-3 py-2 text-sm"
            />
          </div>

          {/* Count + Difficulty + Clue Language */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="gen-count" className="block text-xs font-bold text-[#1B2A32]">
                {lang === 'eu' ? 'Tamaina / Hitzak' : 'Tamaño / Términos'}
              </label>
              <select
                id="gen-count"
                value={wordCount}
                onChange={(e) => setWordCount(Number(e.target.value))}
                className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
              >
                {meta.countOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="gen-diff" className="block text-xs font-bold text-[#1B2A32]">
                {lang === 'eu' ? 'Zailtasuna' : 'Dificultad'}
              </label>
              <select
                id="gen-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
              >
                <option value="oinarrizkoa">{t.difficulty.oinarrizkoa}</option>
                <option value="ertaina">{t.difficulty.ertaina}</option>
                <option value="aurreratua">{t.difficulty.aurreratua}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gen-cluelang" className="block text-xs font-bold text-[#1B2A32]">
              {lang === 'eu' ? 'Pisten hizkuntza' : 'Idioma de las pistas'}
            </label>
            <select
              id="gen-cluelang"
              value={clueLang}
              onChange={(e) => setClueLang(e.target.value as ClueLang)}
              className="studio-input w-full px-3 py-2 text-sm cursor-pointer"
            >
              <option value="eu">Euskara</option>
              <option value="es">Castellano</option>
              <option value="bilingual">
                {lang === 'eu' ? 'Elebiduna (EU + ES)' : 'Bilingüe (EU + ES)'}
              </option>
            </select>
          </div>

          {/* Seed Control */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="gen-seed" className="text-xs font-bold text-[#1B2A32]">
                {t.common.seed}
              </label>
              <button
                type="button"
                onClick={() => setLockSeed((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0D7A82] hover:underline cursor-pointer"
              >
                {lockSeed ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {lockSeed
                  ? lang === 'eu'
                    ? 'Finkatuta'
                    : 'Bloqueada'
                  : t.common.lockSeed}
              </button>
            </div>
            <input
              id="gen-seed"
              type="text"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
              className="studio-input w-full px-3 py-2 font-mono text-xs"
            />
          </div>

          {/* Toggles */}
          <div className="space-y-2 pt-1 text-xs text-[#172026]">
            {meta.supportsPhrases && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePhrases}
                  onChange={(e) => setIncludePhrases(e.target.checked)}
                />
                <span>
                  {lang === 'eu'
                    ? 'Esamolde konposatuak onartu'
                    : 'Incluir expresiones compuestas'}
                </span>
              </label>
            )}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowProvisional}
                onChange={(e) => setAllowProvisional(e.target.checked)}
              />
              <span>
                {lang === 'eu'
                  ? 'Proposatutako espezialitateak barne (oharrarekin)'
                  : 'Incluir especialidades sugeridas (marcadas como provisionales)'}
              </span>
            </label>
          </div>

          {/* Specialty Groups (SUSTRAI 8 broad areas + dynamic Oposik specialties) */}
          <div className="space-y-2.5 border-t border-[#DCE2E5] pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#172026]">
                {lang === 'eu' ? 'Gai-multzoak' : 'Bloques temáticos'}
              </span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroups(allGroupIds());
                    setSelectedSpecialties([]);
                  }}
                  className="text-[#0E4D52] hover:underline cursor-pointer"
                >
                  {t.common.selectAll}
                </button>
                <span className="text-[#DCE2E5]">/</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroups([]);
                    setSelectedSpecialties([]);
                  }}
                  className="text-[#52626D] hover:underline cursor-pointer"
                >
                  {t.common.clearSelection}
                </button>
              </div>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {BROAD_SPECIALTY_GROUPS.map((g) => {
                const checked = selectedGroups.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 py-1.5 border-b border-[#DCE2E5]/60 text-xs"
                  >
                    <label className="flex items-start gap-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedSpecialties([]);
                          setSelectedGroups((prev) =>
                            e.target.checked
                              ? [...prev, g.id]
                              : prev.filter((id) => id !== g.id)
                          );
                        }}
                        className="mt-0.5"
                      />
                      <span>
                        <span className="font-medium text-[#172026] block">
                          {lang === 'eu' ? g.label_eu : g.label_es}
                        </span>
                        <span className="text-[11px] text-[#52626D] font-mono tabular-nums">
                          {groupCounts[g.id] ?? 0} {lang === 'eu' ? 'hitz' : 'térm.'}
                        </span>
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGroups([g.id]);
                        setSelectedSpecialties([]);
                      }}
                      className="text-[11px] text-[#1D5C8C] hover:underline shrink-0 cursor-pointer"
                    >
                      {t.common.onlyThis}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Searchable multi-specialty selection: one source for filters and eligibility. */}
            {corpus.specialties.length > 0 && (
              <div className="pt-3 border-t border-[#DCE2E5] space-y-2">
                <label htmlFor="gen-specialty-search" className="block text-xs font-bold">
                  {lang === 'eu' ? 'Espezialitate zehatzak (bat edo gehiago)' : 'Especialidades concretas (una o varias)'}
                </label>
                <input id="gen-specialty-search" type="search" value={specialtyQuery}
                  onChange={(event) => setSpecialtyQuery(event.target.value)}
                  placeholder={lang === 'eu' ? 'Bilatu espezialitatea...' : 'Buscar especialidad...'}
                  className="studio-input w-full px-3 py-2 text-sm" />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#51646F]">
                    {selectedSpecialties.length} {lang === 'eu' ? 'hautaturik' : 'seleccionadas'}
                  </span>
                  <button type="button" className="font-bold text-[#0D7A82] hover:underline cursor-pointer"
                    onClick={() => setSelectedSpecialties([])}>
                    {lang === 'eu' ? 'Espezialitate-iragazkia kendu' : 'Quitar filtro de especialidades'}
                  </button>
                </div>
                {selectedSpecialties.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {selectedSpecialties.map((code) => {
                      const match = corpus.specialties.find((sp) => sp.code === code);
                      return (
                        <button type="button" key={code} onClick={() => setSelectedSpecialties((prev) => prev.filter((v) => v !== code))}
                          className="bg-[#E6F3F1] text-[#0E4D52] rounded-full px-2 py-1 text-[11px] font-semibold">
                          {match ? (lang === 'eu' ? match.name_eu : match.name_es) : code} ×
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="max-h-44 overflow-y-auto space-y-1 pr-1 border border-[#DCE2E5] rounded-lg p-2" role="group"
                  aria-label={lang === 'eu' ? 'Espezialitateak' : 'Especialidades'}>
                  {selectableSpecialties.length === 0 && <p className="text-xs text-[#52626D]">{lang === 'eu' ? 'Ez da espezialitaterik aurkitu.' : 'No hay especialidades que coincidan.'}</p>}
                  {selectableSpecialties.map((sp) => (
                    <label key={sp.code} className="flex items-center justify-between gap-2 py-1 cursor-pointer text-xs">
                      <span className="flex items-center gap-2 min-w-0">
                        <input type="checkbox" checked={selectedSpecialties.includes(sp.code)}
                          onChange={(event) => setSelectedSpecialties((prev) => event.target.checked
                            ? [...prev, sp.code] : prev.filter((value) => value !== sp.code))} />
                        <span className="truncate">{lang === 'eu' ? sp.name_eu : sp.name_es}</span>
                      </span>
                      <span className="font-mono text-[#52626D]">{specialtyTermCounts.get(sp.code) ?? 0}</span>
                    </label>
                  ))}
                </div>
                {selectedSpecialties.length > 0 && (
                  <p className="text-[11px] text-[#51646F]">
                    {lang === 'eu'
                      ? 'Espezialitate zehatzak hautatuz gero, goiko gai-multzoen ordez erabiliko dira.'
                      : 'Al seleccionar especialidades concretas se sustituyen los bloques temáticos superiores.'}
                  </p>
                )}
                <p className="text-[11px] font-semibold text-[#0D7A82]">
                  {eligibleCount} {lang === 'eu' ? 'hitz egoki uneko iragazkiekin' : 'términos aptos con los filtros actuales'}
                </p>
              </div>
            )}
          </div>

          {/* Primary Generate Actions */}
          <div className="space-y-2.5 pt-3 border-t-2 border-[#F1E8D8]">
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              className="tile-btn w-full py-2.5 px-4 bg-[#E85D4A] text-white text-sm font-extrabold hover:bg-[#D64B38] cursor-pointer"
            >
              {t.common.generate}
            </button>
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              className="tile-btn w-full py-2 px-4 bg-[#F2A922] text-[#1B2A32] text-xs font-extrabold hover:bg-[#E59B14] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.common.regenerate}
            </button>
            {localExcluded.length > 0 && (
              <button
                type="button"
                onClick={() => setLocalExcluded([])}
                className="w-full text-xs font-semibold text-[#51646F] hover:underline cursor-pointer"
              >
                {lang === 'eu'
                  ? `Baztertutako ${localExcluded.length} termino berreskuratu`
                  : `Restaurar ${localExcluded.length} términos excluidos`}
              </button>
            )}
          </div>
        </aside>

        {/* RIGHT WORKSPACE: PREVIEW + CLUE EDITOR + EXPORTERS */}
        <div className="lg:col-span-8 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-4 bg-white border border-[#B42318] text-sm text-[#B42318]"
            >
              {errorMsg}
            </div>
          )}

          {statusMsg && !errorMsg && (
            <div
              role="status"
              className="px-4 py-3 bg-white border border-[#0E4D52] text-sm text-[#0E4D52]"
            >
              {statusMsg}
            </div>
          )}

          {!activeGame ? (
            <div className="bg-white border border-[#DCE2E5] p-12 text-center space-y-4">
              <div className="mx-auto w-12 h-12 flex items-center justify-center text-[#0E4D52]">
                <GameMotifIcon type={selectedGameType} className="w-10 h-10" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#172026]">
                {lang === 'eu' ? meta.name_eu : meta.name_es}
              </h3>
              <p className="text-sm text-[#52626D] max-w-md mx-auto">
                {lang === 'eu'
                  ? 'Sakatu «Jokoa sortu» ezkerreko panelean taula determinista, pista editagarriak eta inprimatzeko bertsioa aldi berean sortzeko.'
                  : 'Pulsa «Generar pasatiempo» en el panel izquierdo para crear el tablero determinista, pistas editables y versión imprimible.'}
              </p>
              <button
                type="button"
                onClick={() => handleGenerate(false)}
                className="px-5 py-2.5 bg-[#0E4D52] text-white text-sm font-medium hover:bg-[#0A3A3E] transition-colors cursor-pointer"
              >
                {t.common.generate}
              </button>
            </div>
          ) : (
            <>
              {/* Active Game Header + Export Bar */}
              <div className="tile-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#51646F]">
                      {activeGame.id} · Seed {activeGame.seed} · {t.editorial[activeGame.editorialState]}
                    </p>
                    <h2 className="font-display text-2xl font-extrabold text-[#1B2A32] mt-0.5">
                      {activeGame.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => runLibraryAction(
                        () => onSaveGame(activeGame),
                        lang === 'eu' ? 'Materiala liburutegian gorde da.' : 'Material guardado en la biblioteca.'
                      )}
                      className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.common.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => runLibraryAction(() => onDuplicateGame(activeGame))}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.common.duplicate}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInPlayer(activeGame)}
                      className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] cursor-pointer whitespace-nowrap"
                    >
                      {t.common.openInPlayer}
                    </button>
                  </div>
                </div>

                {/* Export Controls Row (PDF Vector + Word Native Editable) */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t-2 border-[#F1E8D8]">
                  <button
                    type="button"
                    disabled={busyExport !== null || !validation?.valid}
                    onClick={() => handleExportPdf(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#1B2A32] bg-white text-[#1B2A32] hover:bg-[#FBF7F0] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.common.exportPdfStudent}
                  </button>
                  <button
                    type="button"
                    disabled={busyExport !== null || !validation?.valid}
                    onClick={() => handleExportPdf(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.common.exportPdfTeacher}
                  </button>
                  <button
                    type="button"
                    disabled={busyExport !== null || !validation?.valid}
                    onClick={() => handleExportWord(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#0D7A82] text-[#0D7A82] bg-white hover:bg-[#E6F5F6] cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.common.exportWordStudent}
                  </button>
                  <button
                    type="button"
                    disabled={busyExport !== null || !validation?.valid}
                    onClick={() => handleExportWord(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.common.exportWordTeacher}
                  </button>
                </div>

                {validation && !validation.valid && (
                  <p role="alert" className="text-xs font-semibold text-[#B42318]">
                    {validation.errors.join(' ')}
                  </p>
                )}
                {validation && validation.warnings.length > 0 && (
                  <p className="text-xs font-semibold text-[#B45309]">
                    {validation.warnings.map((w) => localizeEditorialWarning(w, lang)).join(' ')}
                  </p>
                )}
              </div>

              {/* Preview Mode Header + Main Preview Surface */}
              <div className="space-y-4">
                <div className="studio-panel flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-1 p-1 bg-[#E9DFCD] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setViewMode('interactive')}
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'interactive'
                          ? 'bg-white text-[#1B2A32] shadow-xs'
                          : 'text-[#51646F] hover:text-[#1B2A32]'
                      }`}
                    >
                      {t.common.previewInteractive}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('print')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'print'
                          ? 'bg-white text-[#1B2A32] shadow-xs'
                          : 'text-[#51646F] hover:text-[#1B2A32]'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.common.previewPrint}
                    </button>
                  </div>

                  {viewMode === 'print' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintTeacher(false)}
                        className={`px-2.5 py-1 rounded-lg font-bold border-2 cursor-pointer ${
                          !printTeacher
                            ? 'bg-[#0D7A82] text-white border-[#1B2A32]'
                            : 'bg-white text-[#1B2A32] border-[#E2D9C8]'
                        }`}
                      >
                        {t.common.studentSheet}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintTeacher(true)}
                        className={`px-2.5 py-1 rounded-lg font-bold border-2 cursor-pointer ${
                          printTeacher
                            ? 'bg-[#0D7A82] text-white border-[#1B2A32]'
                            : 'bg-white text-[#1B2A32] border-[#E2D9C8]'
                        }`}
                      >
                        {t.common.teacherSheet}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSettings((s) => ({
                            ...s,
                            format: s.format === 'A4' ? 'A5' : 'A4',
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg border-2 border-[#E2D9C8] font-mono font-bold cursor-pointer hover:border-[#1B2A32]"
                      >
                        {previewSettings.format}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSettings((s) => ({
                            ...s,
                            colorMode: s.colorMode === 'bw' ? 'editorial' : 'bw',
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg border-2 border-[#E2D9C8] font-bold cursor-pointer hover:border-[#1B2A32]"
                      >
                        {previewSettings.colorMode === 'bw'
                          ? lang === 'eu'
                            ? 'Zuri-beltza'
                            : 'Blanco y negro'
                          : lang === 'eu'
                            ? 'Kolore editoriala'
                            : 'Color editorial'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] font-mono font-semibold text-[#51646F]">
                      {lang === 'eu'
                        ? 'Pantailan eta paperean partida bera'
                        : 'Misma instancia en pantalla y papel'}
                    </span>
                  )}
                </div>

                {viewMode === 'interactive' ? (
                  <div className="tile-card p-6">
                    <GameBoardInteractive game={activeGame} lang={lang} allowRevealSolutions />
                  </div>
                ) : (
                  <PrintSheetPreview
                    game={activeGame}
                    settings={previewSettings}
                    teacher={printTeacher}
                    lang={lang}
                  />
                )}
              </div>

              {/* Editable Clues & Provenance Inspector */}
              <section className="studio-panel p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[#F1E8D8] pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">
                    {lang === 'eu'
                      ? 'Pisten editorea eta jatorria'
                      : 'Editor de pistas y trazabilidad'}
                  </h3>
                  <span className="text-xs text-[#52626D]">
                    {lang === 'eu'
                      ? 'Definizioen aldaketek berrikuspen editorial berria eskatzen dute.'
                      : 'Editar una definición vuelve a dejar la partida pendiente de revisión.'}
                  </span>
                </div>

                {!EDITABLE_CLUE_GAMES.has(activeGame.gameType) && (
                  <p className="text-xs text-[#52626D]">
                    {lang === 'eu' ? 'Joko honetako arauak kontsultatzeko dira; birsortu jokoa aldatzeko.' : 'Estos enunciados dependen de las reglas del juego. Regenera la partida para cambiarlos.'}
                  </p>
                )}
                <div className="divide-y divide-[#DCE2E5]">
                  {activeGame.clues.map((cl) => {
                    const srcTerm = activeGame.sourceTerms.find((x) => x.code === cl.sourceCode);
                    return (
                      <div key={cl.id} className="py-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[#52626D]">
                            <strong className="text-[#0E4D52]">{cl.label}</strong>
                            <span>·</span>
                            <span className="text-[#172026] font-semibold">{cl.original}</span>
                            <span>·</span>
                            <span>{cl.source}</span>
                            {srcTerm?.provisional && (
                              <>
                                <span>·</span>
                                <span className="text-[#9A3412]">{t.common.provisional}</span>
                              </>
                            )}
                          </div>
                          {cl.sourceCode !== 'RULE' && (
                            <button
                              type="button"
                              onClick={() => handleExcludeTermAndRegenerate(cl.sourceCode)}
                              className="text-xs text-[#B42318] hover:underline cursor-pointer"
                            >
                              {lang === 'eu'
                                ? 'Baztertu eta birsortu'
                                : 'Excluir y regenerar'}
                            </button>
                          )}
                        </div>
                        <label htmlFor={`clue-edit-${cl.id}`} className="sr-only">
                          {cl.label}
                        </label>
                        <input
                          id={`clue-edit-${cl.id}`}
                          type="text"
                          value={getClueParts(cl, activeGame.clueLang).main}
                          readOnly={!EDITABLE_CLUE_GAMES.has(activeGame.gameType)}
                          onChange={(e) => handleEditClue(cl.id, e.target.value)}
                          className="w-full px-3 py-1.5 border border-[#DCE2E5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D52]"
                        />
                        {srcTerm?.editorial_notes && (
                          <p className="text-xs text-[#9A3412]">
                            {lang === 'eu' ? 'Ohar editoriala: ' : 'Nota editorial: '}
                            {srcTerm.editorial_notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
