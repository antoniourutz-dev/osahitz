import { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Dice5,
  Flame,
  Layers,
  Lock,
  Play,
  Search,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import type {
  AppSection,
  CorpusSnapshot,
  GameInstance,
  GameType,
  MagazineIssue,
  UILang,
} from '../types/osasun';
import type { PlayerProgress } from '../storage/playerProgress';
import {
  buildLast30DaysActivity,
  evaluatePlayerAchievements,
  formatElapsedTime,
  getDailyChallengeSpec,
  getPlayerRank,
  getTodayIsoDate,
} from '../storage/playerProgress';
import { GAME_CATALOG, getGameMeta, type GameMood } from '../i18n/translations';
import {
  filterDiscoveredWords,
  type DiscoveredWordRecord,
} from '../storage/discoveredWords';
import { GameMotifIcon } from './GameMotifIcon';
import { hasVerbCircuitMaterial } from '../utils/boardInteractions';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  games: GameInstance[];
  magazines: MagazineIssue[];
  progress: PlayerProgress;
  discoveredWords: DiscoveredWordRecord[];
  onNavigate: (section: AppSection) => void;
  onStartGenerator: (gameType: GameType) => void;
  onStartPlay: (gameType: GameType) => void;
  onStartDailyChallenge: () => void;
  onStartSurpriseGame: () => void;
  onStartMarathon: () => void;
  onPracticeDiscoveredWords: (onlyDifficult?: boolean) => void;
  onToggleWordDifficult: (code: string) => void;
}

const HERO_ART_SRC = '/src/assets/images/puzzle_arcade_hero_1796369279702.jpg';

export function HomeView({
  lang,
  corpus,
  games,
  magazines,
  progress,
  discoveredWords,
  onNavigate,
  onStartGenerator,
  onStartPlay,
  onStartDailyChallenge,
  onStartSurpriseGame,
  onStartMarathon,
  onPracticeDiscoveredWords,
  onToggleWordDifficult,
}: Props) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [moodFilter, setMoodFilter] = useState<GameMood | 'all'>('all');
  const [passportTab, setPassportTab] = useState<'badges' | 'album'>('badges');
  const [albumQuery, setAlbumQuery] = useState('');
  const [onlyDifficultAlbum, setOnlyDifficultAlbum] = useState(false);
  const [albumLimit, setAlbumLimit] = useState(48);

  const verbCircuitAvailable = hasVerbCircuitMaterial(corpus);
  const difficultCount = discoveredWords.filter((w) => w.difficult).length;

  const daily = getDailyChallengeSpec();
  const dailyMeta = getGameMeta(daily.gameType);
  const dailyDone = progress.dailyCompletedDate === getTodayIsoDate();
  const rank = getPlayerRank(progress.totalPoints);
  const conqueredTypesCount = Object.values(progress.solvedByType || {}).filter(
    (n) => (n || 0) > 0
  ).length;
  const activityDays = buildLast30DaysActivity(progress.playedDates || []);
  const achievements = evaluatePlayerAchievements(progress);
  const unlockedAchievements = achievements.filter((a) => a.unlocked).length;

  const visibleGames =
    moodFilter === 'all'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((g) => g.mood === moodFilter);

  const moodTabs: { id: GameMood | 'all'; label_eu: string; label_es: string }[] = [
    { id: 'all', label_eu: 'Guztiak (12)', label_es: 'Todos (12)' },
    { id: 'letters', label_eu: 'Letrak', label_es: 'Letras' },
    { id: 'logic', label_eu: 'Logika', label_es: 'Lógica' },
    { id: 'visual', label_eu: 'Bisualak', label_es: 'Visual' },
    { id: 'speed', label_eu: 'Azkarra', label_es: 'Velocidad' },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* JOYFUL GAME-FIRST HERO + DAILY CHALLENGE SHOWCASE */}
      <section className="pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Punchy Playful Invitation + Live Rank & Mastery Bar */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6 py-1">
            <div className="space-y-4">
              <p className="text-sm font-bold text-[#E85D4A]">
                {lang === 'eu'
                  ? '12 hitz-joko bizi · Euskara eta gaztelania · Pantailan eta paperean'
                  : '12 pasatiempos interactivos · Euskera y castellano · En pantalla y en papel'}
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#1B2A32] leading-[1.06] tracking-tight max-w-2xl">
                {lang === 'eu'
                  ? 'Jolastu hitzekin, aktibatu burua eta gainditu zure errekorra'
                  : 'Juega con palabras, engancha tu racha y supera cada reto'}
              </h1>

              <p className="text-base sm:text-lg text-[#51646F] leading-relaxed max-w-xl">
                {lang === 'eu'
                  ? 'Gurutzegramak, 4×4 konexioak, El Rosco, sudokuak eta konstelazioak: ukitu fitxak, kateatu konboak eta bildu 12 izar guztiak.'
                  : 'Crucigramas, conexiones 4×4, El Rosco giratorio, sudokus táctiles y constelaciones: encadena combos, sube de rango y consigue las 12 estrellas.'}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartDailyChallenge}
                  className="tile-btn inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-extrabold bg-[#E85D4A] text-white hover:bg-[#D64B38] whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  {dailyDone
                    ? lang === 'eu'
                      ? 'Gaurko erronka berriro jokatu'
                      : 'Rejugar el reto de hoy'
                    : lang === 'eu'
                      ? 'Gaurko erronka jokatu'
                      : 'Jugar el reto de hoy'}
                </button>

                <button
                  type="button"
                  onClick={onStartMarathon}
                  className="tile-btn inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-extrabold bg-[#F2A922] text-[#1B2A32] hover:bg-[#E59B14] whitespace-nowrap cursor-pointer"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  {lang === 'eu' ? 'Maratoi Espresa 3×' : 'Maratón Exprés 3×'}
                </button>

                <button
                  type="button"
                  onClick={onStartSurpriseGame}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border-2 border-[#E2D9C8] bg-white text-sm font-extrabold text-[#1B2A32] hover:border-[#1B2A32] whitespace-nowrap cursor-pointer"
                >
                  <Dice5 className="w-4 h-4 text-[#0D7A82]" aria-hidden="true" />
                  {lang === 'eu' ? 'Ausazkoa' : '¡Sorpréndeme!'}
                </button>
              </div>

              {/* Clean Player Rank, XP Progress & Streak Strip (Zero-Pill Discipline) */}
              <div className="pt-4 border-t-2 border-[#E2D9C8] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                    <span className="font-display font-extrabold text-[#1B2A32]">
                      {lang === 'eu'
                        ? `Maila ${rank.level} · ${rank.title_eu}`
                        : `Nivel ${rank.level} · ${rank.title_es}`}
                    </span>
                    <span aria-hidden="true" className="text-[#C8BDA9]">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#E85D4A] tabular-nums">
                      <Flame className="w-4 h-4" aria-hidden="true" />
                      {progress.streakDays} {lang === 'eu' ? 'bolada' : 'racha'}
                    </span>
                    <span aria-hidden="true" className="text-[#C8BDA9]">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#1B2A32] tabular-nums">
                      <Trophy className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                      {progress.totalPoints} pts
                    </span>
                    <span aria-hidden="true" className="text-[#C8BDA9]">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#51646F] tabular-nums">
                      <Star className="w-4 h-4 text-[#F2A922] fill-[#F2A922]" aria-hidden="true" />
                      {conqueredTypesCount}/12
                    </span>
                  </div>

                  <a
                    href="#player-passport"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0D7A82] hover:underline tabular-nums"
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'eu'
                      ? `Pasaportea · ${unlockedAchievements}/8 lorpen`
                      : `Pasaporte · ${unlockedAchievements}/8 logros`}
                  </a>
                </div>

                {/* Slim XP Progress Bar */}
                <div className="h-2 bg-[#E9DFCD] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(6, rank.pctToNext)}%`,
                      backgroundColor: rank.accentHex,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Daily Challenge Tactile Visual Card */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={onStartDailyChallenge}
              className="tile-card tile-card-hover group relative w-full h-full min-h-[300px] lg:min-h-[370px] overflow-hidden text-left cursor-pointer block"
            >
              {!heroImgFailed ? (
                <img
                  src={HERO_ART_SRC}
                  alt={
                    lang === 'eu'
                      ? 'Egurrezko letra-fitxak eta koloretako hexagono-jokoak mahai argitsu batean'
                      : 'Fichas de letras de madera y piezas geométricas de colores sobre una mesa soleada'
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0D7A82] via-[#15805E] to-[#F2A922] flex items-center justify-center">
                  <GameMotifIcon type={daily.gameType} className="w-24 h-24 text-white/30" />
                </div>
              )}

              {/* Measured readability scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B2A32]/95 via-[#1B2A32]/45 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#FDE68A]">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'eu'
                      ? `GAURKO ERRONKA #${daily.challengeNumber}`
                      : `RETO DEL DÍA #${daily.challengeNumber}`}
                  </span>
                  <span className="font-bold">
                    {dailyDone
                      ? lang === 'eu'
                        ? 'Osatuta ✓'
                        : 'Completado ✓'
                      : '+50 pts bonus'}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                      {lang === 'eu' ? dailyMeta.name_eu : dailyMeta.name_es}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/85 line-clamp-2">
                      {lang === 'eu' ? dailyMeta.tagline_eu : dailyMeta.tagline_es}
                    </p>
                  </div>
                  <span
                    className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center border-2 border-white/85 text-white"
                    style={{ backgroundColor: dailyMeta.accentHex }}
                    aria-hidden="true"
                  >
                    <GameMotifIcon type={daily.gameType} className="w-6 h-6" />
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* PLAYFUL 12-GAME ARCADE GRID WITH MOOD FILTERS & MASTERY STARS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? '12 joko zure zain' : '12 juegos listos para engancharte'}
            </h2>
            <p className="text-sm text-[#51646F]">
              {lang === 'eu'
                ? 'Iragazi umorearen arabera, bildu izar guztiak eta gainditu zure denbora.'
                : 'Filtra por estilo de partida, desbloquea las 12 estrellas y bate tus tiempos.'}
            </p>
          </div>

          {/* Interactive Mood Filter Bar */}
          <div
            role="group"
            aria-label={lang === 'eu' ? 'Joko motaren iragazkia' : 'Filtrar por estilo de juego'}
            className="flex flex-wrap items-center gap-1 p-1 bg-[#E9DFCD] rounded-xl"
          >
            {moodTabs.map((tab) => {
              const active = moodFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMoodFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#1B2A32] shadow-xs'
                      : 'text-[#51646F] hover:text-[#1B2A32]'
                  }`}
                >
                  {lang === 'eu' ? tab.label_eu : tab.label_es}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visibleGames.map((meta) => {
            const wins = progress.solvedByType?.[meta.id] || 0;
            const bestSec = progress.bestTimeByType?.[meta.id];
            return (
              <article
                key={meta.id}
                className="tile-card tile-card-hover overflow-hidden flex flex-col justify-between"
              >
                {/* Thin vibrant signature top color edge */}
                <div className="h-1.5 w-full" style={{ backgroundColor: meta.accentHex }} />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className="w-12 h-12 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: meta.softBgHex, color: meta.accentHex }}
                      >
                        <GameMotifIcon type={meta.id} className="w-6 h-6" />
                      </div>
                      <div className="text-right font-mono text-xs tabular-nums">
                        {wins > 0 ? (
                          <span className="inline-flex items-center gap-1 font-extrabold text-[#D97706]">
                            <Star className="w-3.5 h-3.5 fill-[#F2A922] text-[#D97706]" aria-hidden="true" />
                            {wins}
                            {bestSec ? ` · ${formatElapsedTime(bestSec)}` : ''}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#51646F]">#{meta.number}</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-extrabold text-[#1B2A32]">
                        {lang === 'eu' ? meta.name_eu : meta.name_es}
                      </h3>
                      <p className="text-xs font-medium text-[#51646F] mt-0.5">
                        {lang === 'eu' ? meta.name_es : meta.name_eu}
                      </p>
                    </div>

                    <p className="text-sm text-[#51646F] leading-snug">
                      {lang === 'eu' ? meta.tagline_eu : meta.tagline_es}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F1E8D8]">
                    <button
                      type="button"
                      onClick={() => onStartPlay(meta.id)}
                      disabled={meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable}
                      title={meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable ? (lang === 'eu' ? 'Kolokazio berrikusiak falta dira.' : 'Faltan colocaciones revisadas disponibles.') : undefined}
                      className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                      style={{ backgroundColor: meta.accentHex }}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      {meta.id === 'aditz_zirkuitua' && !verbCircuitAvailable ? (lang === 'eu' ? 'Materiala falta da' : 'Material pendiente') : lang === 'eu' ? 'Jolastu' : 'Jugar'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartGenerator(meta.id)}
                      className="text-xs font-bold text-[#51646F] hover:text-[#1B2A32] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'eu' ? 'Pertsonalizatu →' : 'Personalizar →'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* PLAYER PASSPORT: 30-DAY STREAK CALENDAR + 8 UNLOCKABLE ACHIEVEMENTS */}
      <section id="player-passport" className="tile-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[#F1E8D8]">
          <div className="space-y-1">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">
              {lang === 'eu' ? 'Jokalariaren pasaportea' : 'Pasaporte del jugador'}
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#1B2A32]">
              {lang === 'eu'
                ? 'Azken 30 egunak eta lorpen-bilduma'
                : 'Tu racha de 30 días y medallero'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#51646F] tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Award className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
                {unlockedAchievements}/8 {lang === 'eu' ? 'lorpen' : 'logros'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Zap className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                {progress.marathonsCompleted || 0} {lang === 'eu' ? 'maratoi' : 'maratones'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#1B2A32]">
                <Flame className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                {lang === 'eu'
                  ? `Konbo max ×${progress.bestCombo || 0}`
                  : `Mejor combo ×${progress.bestCombo || 0}`}
              </span>
            </div>

            <div
              role="group"
              aria-label={lang === 'eu' ? 'Pasaportearen atalak' : 'Secciones del pasaporte'}
              className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D6]"
            >
              <button
                type="button"
                aria-pressed={passportTab === 'badges'}
                onClick={() => setPassportTab('badges')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  passportTab === 'badges'
                    ? 'bg-white text-[#1B2A32] shadow-xs'
                    : 'text-[#51646F] hover:text-[#1B2A32]'
                }`}
              >
                {lang === 'eu' ? 'Bolada eta lorpenak' : 'Racha y logros'}
              </button>
              <button
                type="button"
                aria-pressed={passportTab === 'album'}
                onClick={() => setPassportTab('album')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  passportTab === 'album'
                    ? 'bg-white text-[#0D7A82] shadow-xs'
                    : 'text-[#51646F] hover:text-[#1B2A32]'
                }`}
              >
                {lang === 'eu'
                  ? `Hitz-bilduma (${discoveredWords.length})`
                  : `Álbum de palabras (${discoveredWords.length})`}
              </button>
            </div>
          </div>
        </div>

        {passportTab === 'badges' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 30-Day Activity Heatmap */}
          <div className="lg:col-span-4 rounded-2xl border-2 border-[#E2D9C8] bg-[#FBF7F0] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-[#1B2A32]">
                <Calendar className="w-4 h-4 text-[#0D7A82]" aria-hidden="true" />
                {lang === 'eu' ? '30 eguneko egutegia' : 'Últimos 30 días'}
              </span>
              <span className="text-[11px] font-mono font-bold text-[#51646F] tabular-nums">
                {activityDays.filter((d) => d.active).length}/30
              </span>
            </div>

            <div
              className="grid grid-cols-10 gap-1.5"
              role="list"
              aria-label={lang === 'eu' ? 'Azken 30 egunetako jarduera' : 'Actividad de los últimos 30 días'}
            >
              {activityDays.map((slot) => (
                <div
                  key={slot.dateStr}
                  role="listitem"
                  title={`${slot.dateStr}${slot.active ? ' ✓' : ''}`}
                  className={`aspect-square rounded-lg border-2 flex items-center justify-center font-mono text-[10px] font-bold tabular-nums transition-colors ${
                    slot.active
                      ? 'bg-[#15805E] border-[#1B2A32] text-white'
                      : slot.isToday
                        ? 'bg-[#FEF3C7] border-[#D97706] text-[#1B2A32]'
                        : 'bg-white border-[#E2D9C8] text-[#82939C]'
                  }`}
                >
                  {slot.dayNum}
                </div>
              ))}
            </div>

            <p className="text-xs text-[#51646F] leading-snug">
              {lang === 'eu'
                ? 'Osatu gutxienez joko bat egunero laukitxoa berdez pizteko eta bolada mantentzeko.'
                : 'Resuelve al menos una partida cada día para encender tu calendario en verde.'}
            </p>
          </div>

          {/* Right: 8 Collectible Achievements Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-2 transition-all ${
                  ach.unlocked
                    ? 'bg-white border-[#1B2A32] shadow-[0_3px_0_0_#1B2A32]'
                    : 'bg-[#FBF7F0]/70 border-[#E2D9C8] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="w-8 h-8 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0"
                    style={
                      ach.unlocked
                        ? { backgroundColor: ach.accentHex, color: '#FFFFFF' }
                        : { backgroundColor: '#EFE6D6', color: '#82939C', borderColor: '#D6CCBA' }
                    }
                  >
                    {ach.unlocked ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="font-mono text-[11px] font-extrabold text-[#51646F] tabular-nums">
                    {ach.progressLabel}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#1B2A32]">
                    {lang === 'eu' ? ach.title_eu : ach.title_es}
                  </h3>
                  <p className="text-xs text-[#51646F] leading-snug mt-0.5">
                    {lang === 'eu' ? ach.desc_eu : ach.desc_es}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search
                  className="w-4 h-4 text-[#51646F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={albumQuery}
                  onChange={(e) => { setAlbumQuery(e.target.value); setAlbumLimit(48); }}
                  aria-label={lang === 'eu' ? 'Bilatu bildumako hitzak' : 'Buscar en tu álbum de palabras'}
                  placeholder={
                    lang === 'eu'
                      ? 'Bilatu euskaraz, gaztelaniaz edo arloz...'
                      : 'Buscar por palabra, traducción o especialidad...'
                  }
                  className="studio-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="album-difficult-filter"
                  aria-pressed={onlyDifficultAlbum}
                  onClick={() => { setOnlyDifficultAlbum((v) => !v); setAlbumLimit(48); }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    onlyDifficultAlbum
                      ? 'bg-[#FEF3C7] border-[#1B2A32] text-[#92400E]'
                      : 'bg-white border-[#E2D9C8] text-[#51646F] hover:border-[#1B2A32] hover:text-[#1B2A32]'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      onlyDifficultAlbum
                        ? 'fill-[#F2A922] text-[#D97706]'
                        : 'text-[#D97706]'
                    }`}
                    aria-hidden="true"
                  />
                  {lang === 'eu'
                    ? `Zailak bakarrik (${difficultCount})`
                    : `Solo difíciles (${difficultCount})`}
                </button>

                {((onlyDifficultAlbum && difficultCount >= 1) ||
                  (!onlyDifficultAlbum && discoveredWords.length >= 4)) && (
                  <button
                    type="button"
                    onClick={() => onPracticeDiscoveredWords(onlyDifficultAlbum)}
                    className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#0D7A82] text-white hover:bg-[#095C63] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    {onlyDifficultAlbum
                      ? lang === 'eu'
                        ? 'Zailak errepasatu'
                        : 'Practicar difíciles'
                      : lang === 'eu'
                        ? 'Errepasatu nire hitzak'
                        : 'Practicar mis palabras'}
                  </button>
                )}
              </div>
            </div>

            {discoveredWords.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#D6CCBA] bg-[#FBF7F0] p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-display text-base font-extrabold text-[#1B2A32]">
                    {lang === 'eu'
                      ? 'Zure hitz-bilduma estreinatzeko prest!'
                      : '¡Tu álbum de palabras está listo para estrenarse!'}
                  </p>
                  <p className="text-xs text-[#51646F]">
                    {lang === 'eu'
                      ? 'Partida bat %100ean osatzen duzun bakoitzean, ebatzitako hitzak hemen gordeko dira automatikoki.'
                      : 'Cada vez que resuelvas una partida, los términos dominados se añadirán automáticamente a tu colección personal.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartDailyChallenge}
                  className="tile-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-[#E85D4A] text-white hover:bg-[#D64B38] cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  {lang === 'eu' ? 'Lehen partida jokatu' : 'Jugar primera partida'}
                </button>
              </div>
            ) : (
              (() => {
                const matched = filterDiscoveredWords(
                  discoveredWords,
                  albumQuery,
                  'all',
                  onlyDifficultAlbum
                );
                return matched.length === 0 ? (
                  <p className="text-xs text-[#51646F] py-3">
                    {onlyDifficultAlbum && difficultCount === 0
                      ? lang === 'eu'
                        ? 'Oraindik ez duzu hitz zailik markatu. Sakatu izarra (☆) edozein hitzetan edo partida amaieran.'
                        : 'Todavía no has marcado ninguna palabra difícil. Pulsa la estrella (☆) en cualquier ficha o al acabar una partida.'
                      : lang === 'eu'
                        ? 'Ez da bat datorren hitzik aurkitu zure bilduman.'
                        : 'Ninguna palabra de tu álbum coincide con esa búsqueda.'}
                  </p>
                ) : (
                  <>
                  <p role="status" className="text-xs text-[#52626D]">{Math.min(albumLimit, matched.length)} / {matched.length} {lang === 'eu' ? 'hitz' : 'palabras'}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
                    {matched.slice(0, albumLimit).map((w) => (
                      <div
                        key={w.code}
                        className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-1.5 transition-colors ${
                          w.difficult
                            ? 'border-[#D97706] bg-[#FFFBEB]'
                            : 'border-[#1B2A32] bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-[#1B2A32] truncate">
                            {w.lemma_eu}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[10px] font-extrabold text-[#15805E] tabular-nums">
                              ×{w.timesSolved}
                            </span>
                            <button
                              type="button"
                              aria-pressed={Boolean(w.difficult)}
                              aria-label={
                                w.difficult
                                  ? lang === 'eu'
                                    ? `${w.lemma_eu} zailen zerrendatik kendu`
                                    : `Quitar ${w.lemma_eu} de difíciles`
                                  : lang === 'eu'
                                    ? `${w.lemma_eu} zail gisa markatu`
                                    : `Marcar ${w.lemma_eu} como difícil`
                              }
                              onClick={() => onToggleWordDifficult(w.code)}
                              className="p-0.5 rounded-md hover:bg-[#FEF3C7] cursor-pointer"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  w.difficult
                                    ? 'fill-[#F2A922] text-[#D97706]'
                                    : 'text-[#82939C] hover:text-[#D97706]'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-[#0D7A82]">{w.meaning_es}</p>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F1E8D8] text-[10px] font-mono text-[#51646F]">
                          <span className="truncate">{w.specialty}</span>
                          <span className="truncate max-w-[92px] shrink-0" title={w.code}>
                            {w.code}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {matched.length > albumLimit && <button type="button" onClick={() => setAlbumLimit((value) => value + 48)}
                    className="min-h-10 text-sm font-bold text-[#0E4D52] underline">{lang === 'eu' ? 'Hitz gehiago erakutsi' : 'Mostrar más palabras'}</button>}
                  </>
                );
              })()
            )}
          </div>
        )}
      </section>

      {/* QUIET CREATOR & PRINT LOUNGE STRIP */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        <div className="studio-panel p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <Layers className="w-5 h-5 text-[#0D7A82]" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? 'Zure neurrira sortu' : 'Crea tus propias partidas'}
            </h3>
            <p className="text-sm text-[#51646F]">
              {lang === 'eu'
                ? 'Aukeratu gaiak, zailtasuna eta editatu pistak PDF edo Word fitxak deskargatzeko.'
                : 'Elige temas, ajusta el nivel, edita pistas y descarga fichas listas en PDF o Word.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('generator')}
            className="text-sm font-extrabold text-[#0D7A82] hover:underline text-left cursor-pointer"
          >
            {lang === 'eu' ? 'Tailerrera joan →' : 'Abrir el taller →'}
          </button>
        </div>

        <div className="studio-panel p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <BookOpen className="w-5 h-5 text-[#E85D4A]" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? 'Aldizkariak eta kuadernoak' : 'Revistas y cuadernos'}
            </h3>
            <p className="text-sm text-[#51646F]">
              {lang === 'eu'
                ? `${games.length} partida gordeta eta ${magazines.length} aldizkari inprimatzeko prest.`
                : `${games.length} partidas en tu colección y ${magazines.length} revistas listas para imprimir.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('magazine')}
            className="text-sm font-extrabold text-[#E85D4A] hover:underline text-left cursor-pointer"
          >
            {lang === 'eu' ? 'Aldizkaria muntatu →' : 'Montar una revista →'}
          </button>
        </div>

        <div className="studio-panel p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <Sparkles className="w-5 h-5 text-[#7C3AED]" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-[#1B2A32]">
              {lang === 'eu' ? 'Hiztegia eta Oposik' : 'Vocabulario y Oposik'}
            </h3>
            <p className="text-sm text-[#51646F]">
              {corpus.sourceMode === 'demo'
                ? lang === 'eu'
                  ? 'Orain demo bildumarekin jolasten ari zara; konektatu Oposik nahi duzunean.'
                  : 'Ahora juegas con la colección demo; conecta tu base Oposik cuando quieras.'
                : lang === 'eu'
                  ? `${corpus.entries.filter((e) => e.editorial_state !== 'blocked' && e.status === 'published').length} hitz aktibo Oposik datu-basetik (irakurtzeko soilik).`
                  : `${corpus.entries.filter((e) => e.editorial_state !== 'blocked' && e.status === 'published').length} palabras activas conectadas desde Oposik (solo lectura).`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vocabulary')}
            className="text-sm font-extrabold text-[#7C3AED] hover:underline text-left cursor-pointer"
          >
            {lang === 'eu' ? 'Hiztegia kudeatu →' : 'Gestionar vocabulario →'}
          </button>
        </div>
      </section>
    </div>
  );
}
