import { useState } from 'react';
import {
  Copy,
  Dice5,
  Download,
  Flame,
  Maximize2,
  Minimize2,
  Printer,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Star,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  CorpusSnapshot,
  DifficultyLevel,
  GameInstance,
  GameType,
  PrintSettings,
  UILang,
} from '../types/osasun';
import type { DiscoveredWordRecord } from '../storage/discoveredWords';
import type { PlayerProgress } from '../storage/playerProgress';
import { formatElapsedTime, getPlayerRank } from '../storage/playerProgress';
import { allGroupIds, BROAD_SPECIALTY_GROUPS } from '../data/oposikAdapter';
import { generateGame } from '../engines/registry';
import { hasVerbCircuitMaterial } from '../utils/boardInteractions';
import { downloadGamePdf } from '../exporters/pdfExporter';
import { GAME_CATALOG, getGameMeta, UI_COPY } from '../i18n/translations';
import {
  buildChallengeInviteText,
  encodeChallengeUrl,
  createChallengeSpec,
  type ChallengeSpec,
} from '../utils/challengeLink';
import {
  buildMarathonShareSummary,
  type MarathonRunState,
} from '../utils/marathonEngine';
import { GameBoardInteractive, type SolvedMetrics } from './GameBoardInteractive';
import { GameMotifIcon } from './GameMotifIcon';
import { PrintSheetPreview } from './PrintSheetPreview';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  printSettings: PrintSettings;
  savedGames: GameInstance[];
  activePlayGame: GameInstance | null;
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  focusMode: boolean;
  selectedThemeGroupId: string;
  excludedCodes?: string[];
  incomingChallenge: ChallengeSpec | null;
  marathonRun: MarathonRunState | null;
  onThemeGroupChange: (groupId: string) => void;
  onDismissChallenge: () => void;
  onStartMarathon: () => void;
  onAdvanceMarathon: () => void;
  onExitMarathon: () => void;
  onToggleFocusMode: () => void;
  onSelectPlayGame: (game: GameInstance) => void;
  onGameSolved: (
    game: GameInstance,
    metrics: SolvedMetrics
  ) => { pointsAwarded: number; isNewBestTime: boolean };
  onToggleSound: () => void;
  onToggleWordDifficult: (code: string) => void;
}

/**
 * Playful, engaging Arcade Play Workspace.
 * Includes Zen Focus Mode, Quick Theme Selector, Express Marathon 3x, Shareable Challenge Links,
 * compact 1-row mobile header with expandable options drawer, mastery stars, rank HUD, and 1-click PDF/paper toggle.
 */
export function PlayOnlineView({
  lang,
  corpus,
  printSettings,
  savedGames,
  activePlayGame,
  progress,
  discoveredWords,
  focusMode,
  selectedThemeGroupId,
  excludedCodes = [],
  incomingChallenge,
  marathonRun,
  onThemeGroupChange,
  onDismissChallenge,
  onStartMarathon,
  onAdvanceMarathon,
  onExitMarathon,
  onToggleFocusMode,
  onSelectPlayGame,
  onGameSolved,
  onToggleSound,
  onToggleWordDifficult,
}: Props) {
  const t = UI_COPY[lang];
  const verbCircuitAvailable = hasVerbCircuitMaterial(corpus);
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [quickDifficulty, setQuickDifficulty] = useState<DifficultyLevel>(
    activePlayGame?.difficulty || 'ertaina'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [themeFallbackNote, setThemeFallbackNote] = useState<string | null>(null);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [marathonCopied, setMarathonCopied] = useState(false);

  const launchQuickPractice = (
    type: GameType,
    diffOverride?: DifficultyLevel,
    themeOverride?: string
  ) => {
    setErrorMsg(null);
    setThemeFallbackNote(null);
    onDismissChallenge();
    if (type === 'aditz_zirkuitua' && !verbCircuitAvailable) {
      setErrorMsg(lang === 'eu'
        ? 'Corpus honetan ez dago aditz-zirkuiturako behar adina kolokazio berrikusi eta eskuragarri.'
        : 'El circuito de verbos todavía no tiene suficientes colocaciones revisadas y disponibles en este corpus.');
      return;
    }
    if (marathonRun) onExitMarathon();
    const diff = diffOverride || quickDifficulty;
    const themeId = themeOverride !== undefined ? themeOverride : selectedThemeGroupId;
    const meta = getGameMeta(type);
    const seed = `PLAY-${type.slice(0, 4).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const groupObj = BROAD_SPECIALTY_GROUPS.find((g) => g.id === themeId);
    const groupTitle = groupObj
      ? ` · ${lang === 'eu' ? groupObj.label_eu : groupObj.label_es}`
      : '';

    const buildWithGroups = (groups: string[]) =>
      generateGame(corpus, {
        gameType: type,
        seed,
        title: `${lang === 'eu' ? meta.name_eu : meta.name_es}${groups.length === 1 ? groupTitle : ''}`,
        selectedGroupIds: groups,
        selectedSpecialtyCodes: [],
        wordCount: meta.defaultCount,
        difficulty: diff,
        includePhrases: type === 'hitzeraikuntza',
        clueLang: 'eu',
        excludedCodes,
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });

    try {
      const targetGroups = themeId === 'all' ? allGroupIds() : [themeId];
      try {
        const game = buildWithGroups(targetGroups);
        onSelectPlayGame(game);
        setShowPrintSheet(false);
      } catch {
        // If a narrow theme doesn't have enough distinct items for a 16-word board, gracefully broaden
        const fallback = buildWithGroups(allGroupIds());
        onSelectPlayGame(fallback);
        setShowPrintSheet(false);
        if (themeId !== 'all') {
          setThemeFallbackNote(
            lang === 'eu'
              ? 'Joko honek hitz gehiago behar dituenez, gai guztiekin osatu dugu taula.'
              : 'Este juego necesita más términos de los disponibles en esa temática; lo hemos completado con el mix general.'
          );
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ezin izan da partida kargatu.');
    }
  };

  const launchRandomGame = () => {
    const others = GAME_CATALOG.filter((g) => g.id !== activePlayGame?.gameType && (g.id !== 'aditz_zirkuitua' || verbCircuitAvailable));
    const pick = others[Math.floor(Math.random() * others.length)] || GAME_CATALOG[0];
    launchQuickPractice(pick.id);
  };

  const handleShareChallenge = async (metrics?: { elapsedSec: number; hintsUsed: number }) => {
    if (!activePlayGame) return;
    const meta = getGameMeta(activePlayGame.gameType);
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://osasun-jokoak.app/';
    setChallengeCopied(false);
    try {
      const spec = await createChallengeSpec(activePlayGame, corpus, metrics);
      const url = encodeChallengeUrl(baseUrl, spec);
      const text = buildChallengeInviteText({
        gameName: lang === 'eu' ? meta.name_eu : meta.name_es,
        url, lang, challengerTimeSec: metrics?.elapsedSec,
      });
      await navigator.clipboard.writeText(text);
      setChallengeCopied(true);
      window.setTimeout(() => setChallengeCopied(false), 2600);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo copiar el enlace del reto.');
    }
  };

  const handleCopyMarathonSummary = async () => {
    if (!marathonRun?.medalAwarded) return;
    const text = buildMarathonShareSummary(marathonRun.medalAwarded, lang);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setErrorMsg(lang === 'eu' ? 'Ezin izan da laburpena kopiatu.' : 'No se pudo copiar el resumen.');
      return;
    }
    setMarathonCopied(true);
    window.setTimeout(() => setMarathonCopied(false), 2600);
  };

  const activeMeta = activePlayGame ? getGameMeta(activePlayGame.gameType) : null;
  const rank = getPlayerRank(progress.totalPoints);
  const activeBestTime = activePlayGame
    ? progress.bestTimeByType?.[activePlayGame.gameType]
    : undefined;

  const isMarathonActive = Boolean(marathonRun && !marathonRun.completed);
  const currentRoundSolvedInMarathon =
    isMarathonActive &&
    marathonRun &&
    marathonRun.results.length > marathonRun.currentRoundIdx;

  const marathonNextLabel =
    isMarathonActive && marathonRun && currentRoundSolvedInMarathon
      ? marathonRun.currentRoundIdx < marathonRun.rounds.length - 1
        ? lang === 'eu'
          ? `Hurrengo txanda (${marathonRun.currentRoundIdx + 2}/${marathonRun.rounds.length}) →`
          : `Siguiente ronda (${marathonRun.currentRoundIdx + 2}/${marathonRun.rounds.length}) →`
        : lang === 'eu'
          ? 'Ikusi domina eta emaitza'
          : 'Ver podio final'
      : undefined;

  return (
    <div className={focusMode ? 'space-y-4 pb-10' : 'space-y-3.5 lg:space-y-5 pb-14'}>
      {/* COMPACT 1-ROW MOBILE HEADER (Board sits above the fold on 390px screens) */}
      <div
        data-testid="mobile-compact-header"
        className="no-print lg:hidden space-y-2 pb-2 border-b-2 border-[#E2D9C8]"
      >
        <div className="flex items-center gap-2">
          {!focusMode ? (
            <div className="flex-1 min-w-0">
              <label htmlFor="mobile-play-mechanic" className="sr-only">
                {lang === 'eu' ? 'Aukeratu jokoa (12)' : 'Elige un juego (12)'}
              </label>
              <select
                id="mobile-play-mechanic"
                value={activePlayGame?.gameType ?? 'gurutzegrama'}
                onChange={(e) => {
                  launchQuickPractice(e.target.value as GameType);
                  setMobileControlsOpen(false);
                }}
                className="studio-input w-full px-2.5 py-2 text-xs font-extrabold text-[#1B2A32]"
              >
                {GAME_CATALOG.map((meta) => (
                  <option key={meta.id} value={meta.id} disabled={meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable}>
                    {meta.number}. {lang === 'eu' ? meta.name_eu : meta.name_es}{meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable ? (lang === 'eu' ? ' · Materiala falta da' : ' · Material pendiente') : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <button
              type="button"
              onClick={onToggleFocusMode}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-[#1B2A32] text-white border-2 border-[#1B2A32] cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'eu' ? 'Irten fokutik' : 'Salir de foco'}
            </button>
          )}

          {activePlayGame && (
            <button
              type="button"
              onClick={() => launchQuickPractice(activePlayGame.gameType)}
              aria-label={lang === 'eu' ? 'Partida berria' : 'Nueva partida'}
              title={lang === 'eu' ? 'Partida berria' : 'Nueva partida'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            data-testid="mobile-options-toggle"
            aria-expanded={mobileControlsOpen}
            onClick={() => setMobileControlsOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border-2 transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              mobileControlsOpen
                ? 'bg-[#1B2A32] text-white border-[#1B2A32]'
                : 'bg-white text-[#1B2A32] border-[#1B2A32]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Aukerak' : 'Opciones'}
          </button>
        </div>

        {/* Single slim HUD line on mobile */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#51646F] px-0.5 tabular-nums">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-display font-extrabold text-[#0D7A82] truncate">
              {lang === 'eu' ? `M${rank.level} · ${rank.title_eu}` : `Nv.${rank.level} · ${rank.title_es}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 text-[#E85D4A] shrink-0">
              <Flame className="w-3 h-3" aria-hidden="true" />
              {progress.streakDays}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 text-[#D97706] shrink-0">
              <Trophy className="w-3 h-3" aria-hidden="true" />
              {progress.totalPoints}
            </span>
          </div>
          {activeBestTime ? (
            <span className="text-[#15805E] shrink-0">
              {formatElapsedTime(activeBestTime)}
            </span>
          ) : (
            <span className="text-[#51646F] shrink-0">{t.difficulty[quickDifficulty]}</span>
          )}
        </div>

        {/* Expandable Mobile Options Drawer */}
        {mobileControlsOpen && (
          <div
            data-testid="mobile-options-drawer"
            className="rounded-2xl border-2 border-[#1B2A32] bg-white p-3.5 space-y-3 animate-pop-in"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {!isMarathonActive && (
                <div>
                  <label
                    htmlFor="mobile-theme-select"
                    className="block text-[11px] font-bold text-[#51646F] mb-1"
                  >
                    {lang === 'eu' ? 'Gaia / espezialitatea' : 'Temática / especialidad'}
                  </label>
                  <select
                    id="mobile-theme-select"
                    value={selectedThemeGroupId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      onThemeGroupChange(nextId);
                      if (activePlayGame) {
                        launchQuickPractice(activePlayGame.gameType, undefined, nextId);
                      }
                      setMobileControlsOpen(false);
                    }}
                    className="studio-input w-full px-2.5 py-2 text-xs font-bold text-[#1B2A32]"
                  >
                    <option value="all">
                      {lang === 'eu' ? 'Gai guztiak (Mix)' : 'Todas las temáticas'}
                    </option>
                    {BROAD_SPECIALTY_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'eu' ? g.label_eu : g.label_es}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <span className="block text-[11px] font-bold text-[#51646F] mb-1">
                  {lang === 'eu' ? 'Zailtasuna' : 'Dificultad'}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#E9DFCD] rounded-xl">
                  {(['oinarrizkoa', 'ertaina', 'aurreratua'] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setQuickDifficulty(lvl);
                        if (activePlayGame) launchQuickPractice(activePlayGame.gameType, lvl);
                        setMobileControlsOpen(false);
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                        quickDifficulty === lvl
                          ? 'bg-white text-[#1B2A32] shadow-xs'
                          : 'text-[#51646F]'
                      }`}
                    >
                      {t.difficulty[lvl]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {savedGames.length > 0 && (
              <div>
                <label
                  htmlFor="mobile-play-saved"
                  className="block text-[11px] font-bold text-[#51646F] mb-1"
                >
                  {lang === 'eu' ? 'Gordetako partidak' : 'Partidas guardadas'}
                </label>
                <select
                  id="mobile-play-saved"
                  value={
                    savedGames.some((g) => g.id === activePlayGame?.id)
                      ? activePlayGame?.id ?? ''
                      : ''
                  }
                  onChange={(e) => {
                    const found = savedGames.find((g) => g.id === e.target.value);
                    if (found) {
                      onSelectPlayGame(found);
                      setShowPrintSheet(false);
                      setMobileControlsOpen(false);
                    }
                  }}
                  className="studio-input w-full px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">
                    {lang === 'eu' ? '— Ireki gordetakoa —' : '— Abrir guardada —'}
                  </option>
                  {savedGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title} ({g.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F1E8D8]">
              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#E2D9C8] bg-[#FBF7F0] text-xs font-bold text-[#1B2A32] cursor-pointer"
              >
                {progress.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#0D7A82]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#51646F]" aria-hidden="true" />
                )}
                {progress.soundEnabled
                  ? lang === 'eu'
                    ? 'Soinua'
                    : 'Sonido'
                  : lang === 'eu'
                    ? 'Isila'
                    : 'Silencio'}
              </button>

              {activePlayGame && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFocusMode();
                    setMobileControlsOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#1B2A32] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#0D7A82]" aria-hidden="true" />
                  {focusMode
                    ? lang === 'eu'
                      ? 'Irten fokutik'
                      : 'Salir de foco'
                    : lang === 'eu'
                      ? 'Foku modua'
                      : 'Modo foco'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onStartMarathon();
                  setMobileControlsOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#1B2A32] bg-[#F2A922] text-xs font-extrabold text-[#1B2A32] cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'eu' ? 'Maratoia 3×' : 'Maratón 3×'}
              </button>

              {activePlayGame && (
                <>
                  <button
                    type="button"
                    onClick={() => handleShareChallenge()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#7C3AED] bg-[#F3EEFF] text-xs font-extrabold text-[#5B21B6] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {challengeCopied
                      ? lang === 'eu'
                        ? 'Kopiatuta ✓'
                        : '¡Copiado! ✓'
                      : lang === 'eu'
                        ? 'Erronka'
                        : 'Retar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPrintSheet((v) => !v);
                      setMobileControlsOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#1B2A32] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    {showPrintSheet
                      ? lang === 'eu'
                        ? 'Taulara'
                        : 'Al tablero'
                      : lang === 'eu'
                        ? 'Paperean'
                        : 'En papel'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadGamePdf(activePlayGame, {
                        teacher: false,
                        settings: printSettings,
                        lang,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D7A82] text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP ARCADE HEADER (hidden on < lg so mobile stays ultra-compact) */}
      <header
        className={`no-print hidden lg:flex flex-wrap items-center justify-between gap-3 ${
          focusMode
            ? 'max-w-5xl mx-auto pb-2.5 border-b border-[#E2D9C8]'
            : 'pb-3.5 border-b-2 border-[#E2D9C8]'
        }`}
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {!focusMode && (
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? 'Jolastokia' : 'Zona de juego'}
            </h1>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#51646F]">
            <span className="font-display font-extrabold text-[#0D7A82]">
              {lang === 'eu'
                ? `M${rank.level} · ${rank.title_eu}`
                : `Nv.${rank.level} · ${rank.title_es}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#E85D4A] tabular-nums">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              {progress.streakDays} {lang === 'eu' ? 'bolada' : 'racha'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#D97706] tabular-nums">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              {progress.totalPoints} pts
            </span>
            {activeBestTime && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#15805E]">
                  {lang === 'eu' ? 'Errekorra' : 'Récord'} {formatElapsedTime(activeBestTime)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Specialty Theme Selector (1-click customization in Play Zone) */}
          {!focusMode && !isMarathonActive && (
            <div className="flex items-center">
              <label htmlFor="play-theme-select" className="sr-only">
                {lang === 'eu' ? 'Gaia aukeratu' : 'Elegir temática'}
              </label>
              <select
                id="play-theme-select"
                value={selectedThemeGroupId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  onThemeGroupChange(nextId);
                  if (activePlayGame) {
                    launchQuickPractice(activePlayGame.gameType, undefined, nextId);
                  }
                }}
                className="studio-input px-2.5 py-1.5 text-xs font-bold text-[#1B2A32] max-w-[185px] cursor-pointer"
              >
                <option value="all">
                  {lang === 'eu' ? 'Gai guztiak (Mix)' : 'Todas las temáticas'}
                </option>
                {BROAD_SPECIALTY_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {lang === 'eu' ? g.label_eu : g.label_es}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quick Difficulty Segmented Control */}
          <div className="flex items-center gap-0.5 p-1 bg-[#E9DFCD] rounded-xl">
            {(['oinarrizkoa', 'ertaina', 'aurreratua'] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setQuickDifficulty(lvl);
                  if (activePlayGame) launchQuickPractice(activePlayGame.gameType, lvl);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                  quickDifficulty === lvl
                    ? 'bg-white text-[#1B2A32] shadow-xs'
                    : 'text-[#51646F] hover:text-[#1B2A32]'
                }`}
              >
                {t.difficulty[lvl]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              progress.soundEnabled
                ? lang === 'eu'
                  ? 'Soinua itzali'
                  : 'Silenciar sonidos'
                : lang === 'eu'
                  ? 'Soinua piztu'
                  : 'Activar sonidos'
            }
            title={
              progress.soundEnabled
                ? lang === 'eu'
                  ? 'Soinua piztuta'
                  : 'Sonido activado'
                : lang === 'eu'
                  ? 'Isila'
                  : 'Silenciado'
            }
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer"
          >
            {progress.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#0D7A82]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#51646F]" aria-hidden="true" />
            )}
          </button>

          {activePlayGame && (
            <button
              type="button"
              onClick={onToggleFocusMode}
              aria-pressed={focusMode}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                focusMode
                  ? 'bg-[#1B2A32] text-white border-[#1B2A32]'
                  : 'bg-white text-[#1B2A32] border-[#E2D9C8] hover:border-[#1B2A32]'
              }`}
            >
              {focusMode ? (
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-[#0D7A82]" aria-hidden="true" />
              )}
              {focusMode
                ? lang === 'eu'
                  ? 'Irten fokutik (Esc)'
                  : 'Salir de foco (Esc)'
                : lang === 'eu'
                  ? 'Foku modua'
                  : 'Modo foco'}
            </button>
          )}

          {!focusMode && (
            <button
              type="button"
              onClick={onStartMarathon}
              className="tile-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'eu' ? 'Maratoia 3×' : 'Maratón 3×'}
            </button>
          )}

          {activePlayGame && !focusMode && (
            <button
              type="button"
              onClick={() => handleShareChallenge()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-[#7C3AED] bg-[#F3EEFF] text-[#5B21B6] hover:bg-[#EDE9FE] cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              {challengeCopied
                ? lang === 'eu'
                  ? 'Kopiatuta ✓'
                  : '¡Reto copiado! ✓'
                : lang === 'eu'
                  ? 'Erronka bidali'
                  : 'Retar'}
            </button>
          )}

          {activePlayGame && (
            <>
              <button
                type="button"
                onClick={() => launchQuickPractice(activePlayGame.gameType)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'eu' ? 'Berria' : 'Nueva'}
              </button>
              {!focusMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowPrintSheet((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] bg-white text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    {showPrintSheet
                      ? lang === 'eu'
                        ? 'Taulara'
                        : 'Al tablero'
                      : lang === 'eu'
                        ? 'Paperean'
                        : 'En papel'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadGamePdf(activePlayGame, {
                        teacher: false,
                        settings: printSettings,
                        lang,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </header>

      {/* Incoming Shareable Challenge Rival Banner */}
      {incomingChallenge && (
        <div
          role="status"
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} rounded-2xl border-2 border-[#1B2A32] bg-[#F3EEFF] px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-pop-in`}
        >
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#1B2A32]">
            <Target className="w-5 h-5 text-[#7C3AED] shrink-0" aria-hidden="true" />
            <span>
              {lang === 'eu'
                ? 'Lagun batek taula berbera jokatzeko erronka bota dizu!'
                : '¡Te han retado a resolver exactamente este mismo tablero!'}
              {incomingChallenge.challengerTimeSec ? (
                <strong className="ml-2 font-mono text-[#5B21B6]">
                  {lang === 'eu' ? 'Helburua:' : 'Marca a batir:'}{' '}
                  {formatElapsedTime(incomingChallenge.challengerTimeSec)}
                </strong>
              ) : null}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissChallenge}
            aria-label={lang === 'eu' ? 'Itxi' : 'Cerrar aviso'}
            className="text-xs font-bold text-[#5B21B6] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'eu' ? 'Itxi' : 'Ocultar'}
          </button>
        </div>
      )}

      {/* Express Marathon 3x Live Progress Strip OR Final Podium */}
      {marathonRun && !marathonRun.completed && (
        <div
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} rounded-2xl border-2 border-[#1B2A32] bg-[#FEF3C7] px-4 py-3 flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-[#1B2A32]">
              <Zap className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              {lang === 'eu' ? 'Maratoi Espresa 3×' : 'Maratón Exprés 3×'}
            </span>
            <div className="flex items-center gap-1.5">
              {marathonRun.rounds.map((r, idx) => {
                const done = idx < marathonRun.results.length;
                const current = idx === marathonRun.currentRoundIdx;
                const rMeta = getGameMeta(r.gameType);
                return (
                  <span
                    key={r.seed}
                    className={`px-2.5 py-1 rounded-lg border-2 text-[11px] font-extrabold ${
                      done
                        ? 'bg-[#15805E] text-white border-[#1B2A32]'
                        : current
                          ? 'bg-[#1B2A32] text-[#FDE68A] border-[#1B2A32]'
                          : 'bg-white/80 text-[#51646F] border-[#D9C7A3]'
                    }`}
                  >
                    {idx + 1}. {lang === 'eu' ? rMeta.name_eu : rMeta.name_es} {done ? '✓' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onExitMarathon}
            className="text-xs font-bold text-[#92400E] hover:underline cursor-pointer"
          >
            {lang === 'eu' ? 'Maratoia utzi' : 'Salir del maratón'}
          </button>
        </div>
      )}

      {marathonRun?.completed && marathonRun.medalAwarded && (
        <div
          role="status"
          className={`${focusMode ? 'max-w-5xl mx-auto' : ''} tile-card bg-[#FEF3C7] p-6 flex flex-wrap items-center justify-between gap-4 animate-pop-in`}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#1B2A32] text-[#F2A922] border-2 border-[#1B2A32] flex items-center justify-center text-2xl shrink-0">
              {marathonRun.medalAwarded.medal === 'gold'
                ? '🥇'
                : marathonRun.medalAwarded.medal === 'silver'
                  ? '🥈'
                  : '🥉'}
            </div>
            <div>
              <p className="text-xs font-mono font-bold uppercase text-[#92400E]">
                {lang === 'eu' ? 'MARATOI ESPRESA OSATUTA (3/3)' : 'MARATÓN EXPRÉS COMPLETADO (3/3)'}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
                {marathonRun.medalAwarded.medal === 'gold'
                  ? lang === 'eu'
                    ? 'Urrezko Domina!'
                    : '¡Medalla de Oro!'
                  : marathonRun.medalAwarded.medal === 'silver'
                    ? lang === 'eu'
                      ? 'Zilarrezko Domina!'
                      : '¡Medalla de Plata!'
                    : lang === 'eu'
                      ? 'Brontzezko Domina!'
                      : '¡Medalla de Bronce!'}
              </h2>
              <p className="text-sm font-bold text-[#51646F] tabular-nums">
                {formatElapsedTime(marathonRun.medalAwarded.totalElapsedSec)} · +
                {marathonRun.medalAwarded.bonusPoints} pts bonus
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarathonSummary}
              className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#1B2A32] text-white cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {marathonCopied
                ? lang === 'eu'
                  ? 'Kopiatuta! ✓'
                  : '¡Copiado! ✓'
                : lang === 'eu'
                  ? 'Maratoia partekatu'
                  : 'Copiar podio'}
            </button>
            <button
              type="button"
              onClick={onStartMarathon}
              className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#E85D4A] text-white cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'eu' ? 'Beste maratoi bat' : 'Nuevo Maratón 3×'}
            </button>
          </div>
        </div>
      )}

      {themeFallbackNote && (
        <div role="status" className="px-4 py-2.5 bg-[#FEF3C7]/70 border-2 border-[#D97706] rounded-xl text-xs font-bold text-[#92400E]">
          {themeFallbackNote}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-4 bg-white border-2 border-[#B42318] rounded-xl text-sm text-[#B42318]">
          {errorMsg}
        </div>
      )}



      <div className={focusMode ? 'max-w-5xl mx-auto' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
        {/* Desktop Colorful Game Selector Sidebar with Mastery Stars (hidden in Focus Mode) */}
        {!focusMode && (
          <aside className="no-print hidden lg:block lg:col-span-3 space-y-5">
            <div className="tile-card p-4 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-base font-extrabold text-[#1B2A32]">
                  {lang === 'eu' ? '12 jokoak' : 'Los 12 juegos'}
                </h2>
                <span className="text-[11px] font-mono font-bold text-[#D97706] tabular-nums">
                  ★ {Object.values(progress.solvedByType || {}).filter((n) => (n || 0) > 0).length}/12
                </span>
              </div>
              <div className="space-y-1">
                {GAME_CATALOG.map((meta) => {
                  const isCurrent = activePlayGame?.gameType === meta.id;
                  const wins = progress.solvedByType?.[meta.id] || 0;
                  return (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => launchQuickPractice(meta.id)}
                      disabled={meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable}
                      title={meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable ? (lang === 'eu' ? 'Kolokazio berrikusiak falta dira.' : 'Faltan colocaciones revisadas disponibles.') : undefined}
                      style={
                        isCurrent
                          ? { backgroundColor: meta.accentHex, color: '#FFFFFF' }
                          : undefined
                      }
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition-all cursor-pointer ${
                        isCurrent
                          ? 'font-extrabold shadow-sm'
                          : 'text-[#1B2A32] hover:bg-[#FBF7F0] font-semibold'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={
                            isCurrent
                              ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                              : { backgroundColor: meta.softBgHex, color: meta.accentHex }
                          }
                        >
                          <GameMotifIcon type={meta.id} className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{lang === 'eu' ? meta.name_eu : meta.name_es}{meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable ? (lang === 'eu' ? ' · Zain' : ' · Pendiente') : ''}</span>
                      </span>
                      {wins > 0 && (
                        <Star
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isCurrent
                              ? 'text-[#FDE68A] fill-[#FDE68A]'
                              : 'text-[#D97706] fill-[#F2A922]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={launchRandomGame}
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border-2 border-[#E2D9C8] bg-[#FBF7F0] text-xs font-extrabold text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer"
              >
                <Dice5 className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
                {lang === 'eu' ? 'Ausazko partida' : 'Partida aleatoria'}
              </button>
            </div>

            {savedGames.length > 0 && (
              <div className="studio-panel p-4 space-y-2.5">
                <h2 className="font-display text-sm font-extrabold text-[#1B2A32]">
                  {lang === 'eu' ? 'Zure gordetakoak' : 'Tus partidas guardadas'}
                </h2>
                <div className="divide-y divide-[#F1E8D8] max-h-56 overflow-y-auto">
                  {savedGames.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectPlayGame(g);
                        setShowPrintSheet(false);
                      }}
                      className={`w-full py-2 text-left text-xs hover:text-[#0D7A82] cursor-pointer ${
                        activePlayGame?.id === g.id ? 'font-bold text-[#0D7A82]' : 'text-[#1B2A32]'
                      }`}
                    >
                      <div className="truncate">{g.title}</div>
                      <div className="text-[11px] font-mono text-[#51646F]">
                        {t.difficulty[g.difficulty]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Active Tactile Game Arena */}
        <div className={focusMode ? 'w-full' : 'lg:col-span-9'}>
          {!activePlayGame || !activeMeta ? (
            <div className="tile-card p-12 text-center space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
                {lang === 'eu' ? 'Prest jolasteko?' : '¿Listo para jugar?'}
              </h2>
              <p className="text-sm text-[#51646F] max-w-md mx-auto">
                {lang === 'eu'
                  ? 'Hautatu 12 jokoetako bat edo sakatu ausazko jokoa hasteko.'
                  : 'Elige cualquiera de los 12 juegos o pulsa para abrir una partida al azar.'}
              </p>
              <button
                type="button"
                onClick={launchRandomGame}
                className="tile-btn px-6 py-3 bg-[#E85D4A] text-white text-sm font-extrabold hover:bg-[#D64B38] cursor-pointer"
              >
                {lang === 'eu' ? 'Ausazko jokoa hasi' : 'Empezar partida aleatoria'}
              </button>
            </div>
          ) : showPrintSheet ? (
            <div className="space-y-4">
              <div className="no-print tile-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#FBF7F0]">
                <span className="text-xs font-bold text-[#1B2A32]">
                  {lang === 'eu'
                    ? 'Ikaslearen fitxa inprimagarria (soluziorik gabe)'
                    : 'Ficha imprimible para papel (sin respuestas)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-[#1B2A32] text-white hover:bg-[#2C3F4A] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'eu' ? 'Inprimatu orain' : 'Imprimir ahora'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadGamePdf(activePlayGame, {
                        teacher: false,
                        settings: printSettings,
                        lang,
                      })
                    }
                    className="tile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintSheet(false)}
                    className="px-3 py-1.5 rounded-xl border-2 border-[#E2D9C8] bg-white text-xs font-bold text-[#1B2A32] hover:border-[#1B2A32] cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'eu' ? 'Taulara itzuli' : 'Volver al tablero'}
                  </button>
                </div>
              </div>
              <PrintSheetPreview
                game={activePlayGame}
                settings={printSettings}
                teacher={false}
                lang={lang}
              />
            </div>
          ) : (
            <div className="tile-card overflow-hidden">
              <div className="h-2 w-full" style={{ backgroundColor: activeMeta.accentHex }} />
              <div className="p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: activeMeta.softBgHex,
                        color: activeMeta.accentHex,
                      }}
                    >
                      <GameMotifIcon type={activePlayGame.gameType} className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#51646F]">
                        {lang === 'eu' ? activeMeta.name_eu : activeMeta.name_es} ·{' '}
                        {t.difficulty[activePlayGame.difficulty]}
                        {activePlayGame.seed.startsWith('DAILY-')
                          ? lang === 'eu'
                            ? ' · Gaurko erronka (+50)'
                            : ' · Reto del día (+50)'
                          : ''}
                      </p>
                      <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
                        {activePlayGame.title}
                      </h2>
                    </div>
                  </div>
                </div>

                <GameBoardInteractive
                  game={activePlayGame}
                  lang={lang}
                  allowRevealSolutions={true}
                  soundEnabled={progress.soundEnabled}
                  streakDays={progress.streakDays}
                  discoveredWords={discoveredWords}
                  challengerTargetSec={incomingChallenge?.challengerTimeSec}
                  marathonNextLabel={marathonNextLabel}
                  onMarathonNext={marathonNextLabel ? onAdvanceMarathon : undefined}
                  onChallengeFriend={(m) => handleShareChallenge(m)}
                  challengeCopied={challengeCopied}
                  onToggleWordDifficult={onToggleWordDifficult}
                  onSolved={(metrics) => onGameSolved(activePlayGame, metrics)}
                  onPlayAnother={() => launchQuickPractice(activePlayGame.gameType)}
                  onPlayRandom={launchRandomGame}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
