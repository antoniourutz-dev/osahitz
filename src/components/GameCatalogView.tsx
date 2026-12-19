import {extras,type Extra} from '../data/quickMeta';
import {ExtraArt} from './ExtraArt';
import {SectionHeading} from './ui/SectionHeading';
import { GameMark } from './GameMark';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, Dice5, Image, Play, Search, Sparkles, Zap } from 'lucide-react';
import type { CorpusSnapshot, GameType, UILang } from '../types/osasun';
import type { PlayerProgress } from '../storage/playerProgress';
import { LEARNING_GROUPS } from '../utils/learningNavigation';
import { GAME_CATALOG, getGameMeta, LEARNING_SKILLS, type LearningSkill } from '../i18n/translations';
import { GameThumbnail } from './GameThumbnail';
import { SkillBadge } from './ui/OsahitzUI';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  progress?: PlayerProgress;
  loading?: boolean;
  onBack: () => void;
  onStartPlay: (type: GameType) => void;
  onSurprise: () => void;
  onMarathon: () => void;
  onDaily?: () => void;
  onExtra?:(kind:Extra)=>void;
  onOpenVisual?: () => void;
}

const SKILL_ORDER: readonly LearningSkill[] = ['recognition', 'comprehension', 'recall', 'application'];

export function GameCatalogView({
  lang,
  corpus,
  progress,
  loading = false,
  onBack,
  onStartPlay,
  onSurprise,
  onMarathon,
  onDaily,onExtra,
  onOpenVisual,
}: Props) {
  const eu = lang === 'eu';
  const [query,setQuery]=useState('');
  const [short,setShort]=useState(false);
  const [expanded,setExpanded]=useState(()=>{
    try{return localStorage.getItem('osahitz_catalog_view')!== 'compact';}catch{return true;}
  });
  const switchView=()=>{
    setExpanded(!expanded);
    try{localStorage.setItem('osahitz_catalog_view',expanded?'compact':'details');}catch{ /* The current session still works. */ }
  };
  const [skillFilter, setSkillFilter] = useState<LearningSkill | 'all'>('all');

  const renderGameCard = (type: GameType) => {
    const meta = getGameMeta(type);
    const solvedCount = progress?.solvedByType?.[type] || 0;
    const isDaily = type === 'hitz_ezkutua';
    const disabled = loading && type!=='kontsulta';

    return (
      <button
        type="button"
        key={type}
        data-testid={'catalog-' + type}
        disabled={disabled}
        data-game={type} data-skill={meta.skill}
        onClick={() => onStartPlay(type)}
        className="osahitz-game-card group w-full rounded-2xl border border-[#D6DDE0] bg-white p-3.5 text-left flex flex-col gap-3 hover:border-[#0D7A82] disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed"
      >
        <GameMark type={type}/>
        <div className="catalog-art relative overflow-hidden rounded-xl border border-[#E5EAEC]">
          <GameThumbnail kind={type} className="w-full h-24 sm:h-28 block" />
          <span
            className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full game-duration px-2 py-0.5 text-[11px] font-bold shadow-xs tabular-nums"
          >
            <Clock3 className="w-3 h-3" aria-hidden="true" />
            ~{meta.estimatedMin} min
          </span>
          {solvedCount > 0 && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#15805E] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              {solvedCount}
            </span>
          )}
        </div>

        <div className="catalog-copy flex-1 flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="font-display text-base font-extrabold text-[#1B2A32] group-hover:text-[#0D7A82] transition-colors">
              {eu ? meta.name_eu : meta.name_es}
            </strong>
            <SkillBadge skill={meta.skill} lang={lang} />
          </div>
          <span className="catalog-time"><Clock3 size={13}/>~{meta.estimatedMin} min {solvedCount>0&&<><CheckCircle2 size={13}/>{solvedCount}</>}</span>
          <p className="catalog-objective text-xs text-[#51646F] leading-relaxed">
            {eu ? meta.didacticGoal_eu : meta.didacticGoal_es}
          </p>
        </div>

        <div className="catalog-foot pt-2 border-t border-[#EFE6D6] flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#51646F]">
            {solvedCount>0
              ? eu ? `${solvedCount} partida eginda` : `${solvedCount} partidas`
              : type==='kontsulta' ? (eu?'Bakarka edo binaka':'Solo o en pareja')
              : type==='gurutzegrama' ? (eu?'4 · 8 · 10 · 12 · 15 hitz':'4 · 8 · 10 · 12 · 15 palabras')
              : isDaily ? (eu?'Joko librea':'Práctica libre')
              : eu ? 'Maila moldagarria' : 'Dificultad adaptable'}
          </span>
            <span
              className="inline-flex items-center gap-1 font-extrabold"
              style={{ color: meta.accentHex }}
            >
              {eu ? 'Jokatu' : 'Jugar'}
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
        </div>
      </button>
    );
  };

  const normalize=(text:string)=>text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const search=normalize(query.trim());
  const quick=extras.filter(g=>(skillFilter==='all'||g.skill===skillFilter)&&(!search||normalize([g.name_eu,g.name_es,g.tagline_eu,g.tagline_es].join(' ')).includes(search)));
  const quickCards=quick.map(g=><button key={g.id} type="button" onClick={()=>onExtra?.(g.id)} data-testid={'catalog-'+g.id} data-game={g.id} data-skill={g.skill}
    className="osahitz-game-card group w-full rounded-2xl bg-white p-3.5 text-left flex flex-col gap-3">
    <span className="game-mark extra-mark" data-skill={g.skill}>{g.id==='soup'?<Search/>:<Image/>}</span>
    <div className="catalog-art"><ExtraArt kind={g.id}/><span className="game-duration">1 min</span></div>
    <div className="catalog-copy flex-1 flex flex-col gap-1.5 min-w-0">
      <div className="flex flex-wrap items-center gap-1.5"><strong className="font-display text-base font-extrabold">{eu?g.name_eu:g.name_es}</strong><SkillBadge skill={g.skill} lang={lang}/></div>
      <span className="catalog-time"><Clock3 size={13}/>1 min</span>
      <p className="catalog-objective text-xs text-[#51646F]">{eu?g.tagline_eu:g.tagline_es}</p>
    </div>
    <div className="catalog-foot pt-2 border-t border-[#EFE6D6] flex items-center justify-between gap-2 text-xs">
      <span>{eu?'Joko librea':'Práctica libre'}</span><b className="inline-flex items-center gap-1">{eu?'Jokatu':'Jugar'}<ArrowRight size={14}/></b>
    </div></button>);
  const filtered=GAME_CATALOG.filter(g=>
    (!search||normalize([g.name_eu,g.name_es,g.tagline_eu,g.tagline_es,g.didacticGoal_eu,g.didacticGoal_es,
      g.id==='kontsulta'?'harrera erizaintza medikuntza pazientea telefonoa fisioterapia recepción enfermería consulta médico citas binaka lankideak':'',
      g.id==='gurutzegrama'?'mini 2+2 4 hitz 4 palabras':''].join(' ')).includes(search))&&
    (skillFilter==='all'||g.skill===skillFilter)&&(!short||g.estimatedMin<=5)
  );
  const matchCount=filtered.length+quick.length;
  return (
    <div data-testid="learning-catalog" data-expanded={expanded} className="max-w-5xl mx-auto space-y-6 pb-12">
      <SectionHeading section="catalog" title={eu?'Joko guztiak':'Todos los juegos'} onBack={onBack} backLabel={eu?'Hasiera':'Inicio'}
        description={eu?'Aukeratu jokoa, trebetasuna edo duzun denbora.':'Elige qué practicar o busca una partida que encaje en tu tiempo.'}>
        <button type="button" data-testid="catalog-density" aria-pressed={expanded} onClick={switchView}>
          {expanded?(eu?'Trinkoa':'Compacto'):(eu?'Xehetasunak':'Detalles')}
        </button>
      </SectionHeading>

      {/* Spotlight quick-launch modes */}
      <section
        data-testid="catalog-quick-modes"
        aria-label={eu ? 'Sarbide azkarrak' : 'Modos rápidos'}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <button
          type="button"
          data-testid="catalog-quick-daily"
          onClick={onDaily ?? (() => onStartPlay('hitz_ezkutua'))}
          className="osahitz-game-card osahitz-hero-daily rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-[#0D7A82] text-white flex items-center justify-center shrink-0">
            <Play className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm font-extrabold text-[#1B2A32]">
              {eu ? 'Eguneko erronka' : 'Reto diario'}
            </strong>
            <span className="block text-xs text-[#31545B]">
              {onDaily?(eu?'5 proba · 3–5 min':'5 pruebas · 3–5 min'):eu ? 'Hitz Ezkutua · ~3 min' : 'Palabra oculta · ~3 min'}
            </span>
          </span>
        </button>

        <button
          type="button"
          data-testid="catalog-quick-surprise"
          disabled={loading}
          onClick={onSurprise}
          className="osahitz-game-card rounded-2xl border border-[#BCDDE0] bg-white p-3.5 text-left flex items-center gap-3 hover:border-[#0D7A82] disabled:opacity-60 cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-[#E6F5F6] text-[#0D7A82] flex items-center justify-center shrink-0">
            <Dice5 className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm font-extrabold text-[#1B2A32]">
              {eu ? 'Ausazko partida' : 'Partida aleatoria'}
            </strong>
            <span className="block text-xs text-[#51646F]">
              {eu ? 'Jardun azkarra segundotan' : 'Empieza al instante'}
            </span>
          </span>
        </button>

        <button
          type="button"
          data-testid="catalog-quick-marathon"
          disabled={loading}
          onClick={onMarathon}
          className="osahitz-game-card rounded-2xl border border-[#E5C77B] bg-[#FFFBEB] p-3.5 text-left flex items-center gap-3 hover:border-[#B45309] disabled:opacity-60 cursor-pointer"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm font-extrabold text-[#1B2A32]">
              {eu ? 'Maratoi espresa' : 'Maratón exprés'}
            </strong>
            <span className="block text-xs text-[#51646F]">
              {eu ? '3 txanda jarraian' : '3 rondas seguidas'}
            </span>
          </span>
        </button>

        {onOpenVisual && (
          <button
            type="button"
            data-testid="catalog-visual"
            onClick={onOpenVisual}
            className="osahitz-game-card rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6] p-3.5 text-left flex items-center gap-3 hover:border-[#0D7A82] cursor-pointer"
          >
            <span className="w-11 h-11 rounded-xl bg-white text-[#0D7A82] flex items-center justify-center shrink-0">
              <Image className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm font-extrabold text-[#1B2A32]">
                {eu ? 'Iruditegia eta atlasa' : 'Visual y atlas'}
              </strong>
              <span className="block text-xs text-[#31545B]">
                {eu ? 'Irudiak eta anatomia' : 'Imágenes y anatomía'}
              </span>
            </span>
          </button>
        )}
      </section>

      <label className="catalog-search">
        <Search size={19}/>
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
          aria-label={eu?'Bilatu jokoa':'Buscar juego'} placeholder={eu?'Bilatu jokoa edo helburua':'Busca juego u objetivo · EU / ES'}/>
      </label>
      {/* Pedagogical skill filters — wrapped cleanly inside 320px+ viewports */}
      <div
        data-testid="catalog-skill-filter"
        role="group"
        aria-label={eu ? 'Iragazi trebetasunaren arabera' : 'Filtrar por destreza pedagógica'}
        className="flex flex-wrap gap-2"
      >
        <select className="skill-select" aria-label={eu?'Trebetasuna':'Destreza'} value={skillFilter} onChange={e=>setSkillFilter(e.target.value as LearningSkill|'all')}>
          <option value="all">{eu?'Trebetasun guztiak':'Todas las destrezas'}</option>
          {SKILL_ORDER.map(skill=><option key={skill} value={skill}>{eu?LEARNING_SKILLS[skill].label_eu:LEARNING_SKILLS[skill].label_es}</option>)}
        </select>
        <button type="button" className="skill-all" aria-pressed={skillFilter==='all'} onClick={()=>setSkillFilter('all')}>
          {eu?'Guztiak':'Todas'} ({GAME_CATALOG.length+extras.length})
        </button>
        {SKILL_ORDER.map((skill) => (
          <button
            type="button"
            key={skill}
            data-testid={'skill-filter-' + skill}
            aria-pressed={skillFilter === skill}
            onClick={() => setSkillFilter(skill)}
            className={`min-h-11 shrink-0 px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              skillFilter === skill
                ? 'bg-[#0D7A82] text-white border-[#0D7A82]'
                : 'bg-white border-[#D6DDE0] text-[#31545B] hover:border-[#0D7A82]'
            }`}
          >
            {eu ? LEARNING_SKILLS[skill].label_eu : LEARNING_SKILLS[skill].label_es}
          </button>
        ))}
        <button type="button" className="quick-time" aria-pressed={short} onClick={()=>setShort(v=>!v)}>
          <Clock3 size={15}/> ≤ 5 min
        </button>
      </div>

      {skillFilter !== 'all'||short||search ? (
        <section data-testid="catalog-skill-results" className="space-y-3">
          <div className="rounded-xl border border-[#E5EAEC] bg-[#FBF7F0] px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#51646F]">
            <Sparkles className="w-4 h-4 text-[#0D7A82] shrink-0" aria-hidden="true" />
            <span role="status">{matchCount===0?(eu?'Ez dago emaitzarik':'Sin resultados'):`${matchCount} ${eu?'joko':matchCount===1?'juego':'juegos'}`}
              {skillFilter!=='all'&&' · '+(eu?LEARNING_SKILLS[skillFilter].desc_eu:LEARNING_SKILLS[skillFilter].desc_es)}</span>
            <button type="button" className="ml-auto min-h-11 underline" onClick={()=>{setShort(false);setSkillFilter('all');setQuery('');}}>
              {eu?'Garbitu iragazkiak':'Quitar filtros'}
            </button>
          </div>
          <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickCards}{filtered.map(g=>renderGameCard(g.id))}
          </div>
        </section>
      ) : (
        <div className="catalog-groups space-y-8">
          {LEARNING_GROUPS.map((group) => (
            <section
              key={group.id}
              data-testid={'learning-group-' + group.id}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2D9C8] pb-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#1B2A32]">
                    {eu ? group.title_eu : group.title_es}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#51646F]">
                    {eu ? group.description_eu : group.description_es}
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#51646F] tabular-nums">
                  {group.games.length+(group.id==='words'?extras.length:0)} {eu ? 'joko' : 'juegos'}
                </span>
              </div>
              <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.id==='words'&&quickCards}{group.games.map(renderGameCard)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
