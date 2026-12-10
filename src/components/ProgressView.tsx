import { useMemo, useState } from 'react';
import { Award, Calendar, CheckCircle2, Flame, Lock, Play, RotateCcw, Search, Star, Zap } from 'lucide-react';
import type { UILang } from '../types/osasun';
import { buildLast30DaysActivity, evaluatePlayerAchievements, getPlayerRank, type PlayerProgress } from '../storage/playerProgress';
import { filterDiscoveredWords, type DiscoveredWordRecord } from '../storage/discoveredWords';
import { evaluateSpacedReview, type SrsStore } from '../storage/spacedRepetition';
interface Props {
  lang:UILang;progress:PlayerProgress;discoveredWords:DiscoveredWordRecord[];
  srsStore?:SrsStore;
  onStartDailyChallenge:()=>void;onPracticeDiscoveredWords:(onlyDifficult?:boolean)=>void;onStartSpacedReview?:()=>void;onToggleWordDifficult:(code:string)=>void;
}
export function ProgressView({lang,progress,discoveredWords,srsStore={},onStartDailyChallenge,onPracticeDiscoveredWords,onStartSpacedReview,onToggleWordDifficult}:Props){
  const [passportTab,setPassportTab]=useState<'badges'|'album'>('badges');
  const [albumQuery,setAlbumQuery]=useState('');
  const [onlyDifficultAlbum,setOnlyDifficultAlbum]=useState(false);
  const [albumLimit,setAlbumLimit]=useState(48);
  const difficultCount=discoveredWords.filter(w=>w.difficult).length;
  const activityDays=buildLast30DaysActivity(progress.playedDates||[]);
  const achievements=evaluatePlayerAchievements(progress);
  const unlockedAchievements=achievements.filter(a=>a.unlocked).length;
  const rank=getPlayerRank(progress.totalPoints);
  const reviewSummary=useMemo(()=>evaluateSpacedReview(srsStore,discoveredWords),[srsStore,discoveredWords]);
  return <div data-testid="learning-progress" className="max-w-5xl mx-auto space-y-5 pb-12">
    <header className="space-y-2"><h1 className="font-display text-3xl font-extrabold">{lang==='eu'?'Nire aurrerapena':'Mi progreso'}</h1><p className="text-sm text-[#51646F]">{lang==='eu'?'Zure hiztegia, errepaso espaziatua eta ikasteko ohitura.':'Tu vocabulario, repaso espaciado y hábito de aprendizaje.'}</p></header>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[[lang==='eu'?'Hitzak':'Palabras',discoveredWords.length],[lang==='eu'?'Amaitutako partidak':'Partidas completadas',progress.totalSolved],[lang==='eu'?'Bolada':'Racha',progress.streakDays],[lang==='eu'?'Puntuak':'Puntos',progress.totalPoints]].map(([label,n])=><div key={label} className="rounded-2xl border border-[#D6DDE0] bg-white p-4"><p className="text-xs text-[#51646F]">{label}</p><p className="font-display text-2xl font-extrabold tabular-nums">{n}</p></div>)}
    </div>
    <p className="text-sm font-semibold text-[#0D7A82]">{lang==='eu'?'Maila':'Nivel'} {rank.level} · {lang==='eu'?rank.title_eu:rank.title_es}</p>
    {discoveredWords.length>0&&(
      <section data-testid="spaced-review-panel" className="rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6]/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#095C63]">{lang==='eu'?'Errepaso espaziatua':'Repaso espaciado'}</p>
          <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
            {reviewSummary.dueWords.length>0
              ? (lang==='eu'?`${reviewSummary.dueWords.length} hitz gaur errepasatzeko`:`${reviewSummary.dueWords.length} palabras recomendadas hoy`)
              : (lang==='eu'?'Eguneko errepasoa eguneratuta dago':'Tu repaso diario está al día')}
          </h2>
          <p className="text-xs text-[#31545B] tabular-nums">
            {lang==='eu'
              ? `Finkatuta: ${reviewSummary.masteredCount} · Ikasten: ${reviewSummary.learningCount} · Errepikakorrak: ${reviewSummary.recurrentWords.length}`
              : `Consolidadas: ${reviewSummary.masteredCount} · En práctica: ${reviewSummary.learningCount} · Recurrentes: ${reviewSummary.recurrentWords.length}`}
          </p>
          {reviewSummary.recurrentWords.length>0&&(
            <p className="text-xs text-[#51646F]">
              <strong>{lang==='eu'?'Indartzeko hitzak: ':'Términos a reforzar: '}</strong>
              {reviewSummary.recurrentWords.slice(0,5).map(w=>w.lemma_eu).join(' · ')}
            </p>
          )}
        </div>
        {onStartSpacedReview&&(reviewSummary.dueWords.length>=1||discoveredWords.length>=1)&&(
          <button type="button" data-testid="start-spaced-review" onClick={onStartSpacedReview} className="tile-btn min-h-11 inline-flex items-center gap-2 bg-[#0D7A82] text-white px-4 py-2 text-xs sm:text-sm font-bold hover:bg-[#095C63] cursor-pointer">
            <RotateCcw className="w-4 h-4" aria-hidden="true"/>
            {lang==='eu'?'Errepaso saioa hasi':'Iniciar repaso'}
          </button>
        )}
      </section>
    )}
      <section id="player-passport" className="tile-card p-3 sm:p-7 space-y-5 min-w-0">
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
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE6D6] max-w-full"
            >
              <button
                type="button"
                aria-pressed={passportTab === 'badges'}
                onClick={() => setPassportTab('badges')}
                className={`min-h-11 px-2 sm:px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-normal ${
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
                className={`min-h-11 px-2 sm:px-3 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-normal tabular-nums ${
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
                        : 'bg-white border-[#E2D9C8] text-[#51646F]'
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
                    : 'bg-[#FBF7F0]/70 border-[#E2D9C8] opacity-90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="w-8 h-8 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0"
                    style={
                      ach.unlocked
                        ? { backgroundColor: ach.accentHex, color: '#FFFFFF' }
                        : { backgroundColor: '#EFE6D6', color: '#51646F', borderColor: '#D6CCBA' }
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
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] max-w-md">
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
              <div className="rounded-2xl border-2 border-dashed border-[#D6CCBA] bg-[#FBF7F0] p-3 sm:p-6 flex flex-wrap items-center justify-between gap-4">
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


  </div>;
}
