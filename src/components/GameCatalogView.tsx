import {SignGame} from './SignGame';
import {extras,type Extra} from '../data/quickMeta';
import {ExtraArt} from './ExtraArt';
import {SectionHeading} from './ui/SectionHeading';
import { GameMark } from './GameMark';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, Dice5, Image, Play, Search, Zap } from 'lucide-react';
import type { CorpusSnapshot, GameType, UILang } from '../types/osasun';
import type { PlayerProgress } from '../storage/playerProgress';
import { GAME_CATALOG, getGameMeta } from '../i18n/translations';
import { GameThumbnail } from './GameThumbnail';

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


export function GameCatalogView({
  lang,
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
  const [expanded,setExpanded]=useState(()=>{
    try{return localStorage.getItem('osahitz_catalog_view')!== 'compact';}catch{return true;}
  });
  const switchView=()=>{
    setExpanded(!expanded);
    try{localStorage.setItem('osahitz_catalog_view',expanded?'compact':'details');}catch{ /* The current session still works. */ }
  };

  const [signs,showSigns]=useState(false);
  if(signs)return <SignGame back={()=>{showSigns(false);window.scrollTo(0,0);}}/>;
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
          </div>
          <span className="catalog-time"><Clock3 size={13}/>~{meta.estimatedMin} min {solvedCount>0&&<><CheckCircle2 size={13}/>{solvedCount}</>}</span>
          <p className="catalog-objective text-xs text-[#51646F] leading-relaxed">
            {type==='kontsulta' ? (eu ? meta.didacticGoal_eu : meta.didacticGoal_es)
              : (eu ? meta.tagline_eu : meta.tagline_es)}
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

  const quickCards=extras.map(g=><button key={g.id} type="button" onClick={()=>onExtra?.(g.id)} data-testid={'catalog-'+g.id} data-game={g.id} data-skill={g.skill}
    className="osahitz-game-card group w-full rounded-2xl bg-white p-3.5 text-left flex flex-col gap-3">
    <span className="game-mark extra-mark" data-skill={g.skill}>{g.id==='soup'?<Search/>:<Image/>}</span>
    <div className="catalog-art"><ExtraArt kind={g.id}/><span className="game-duration">1 min</span></div>
    <div className="catalog-copy flex-1 flex flex-col gap-1.5 min-w-0">
      <div className="flex flex-wrap items-center gap-1.5"><strong className="font-display text-base font-extrabold">{eu?g.name_eu:g.name_es}</strong></div>
      <span className="catalog-time"><Clock3 size={13}/>1 min</span>
      <p className="catalog-objective text-xs text-[#51646F]">{eu?g.tagline_eu:g.tagline_es}</p>
    </div>
    <div className="catalog-foot pt-2 border-t border-[#EFE6D6] flex items-center justify-between gap-2 text-xs">
      <span>{eu?'Joko librea':'Práctica libre'}</span><b className="inline-flex items-center gap-1">{eu?'Jokatu':'Jugar'}<ArrowRight size={14}/></b>
    </div></button>);
  return (
    <div data-testid="learning-catalog" data-expanded={expanded} className="max-w-5xl mx-auto space-y-6 pb-12">
      <SectionHeading section="catalog" title={eu?'Joko guztiak':'Todos los juegos'} onBack={onBack} backLabel={eu?'Hasiera':'Inicio'}
        description={eu?'Aukeratu jokoa eta jokatu nahi adina aldiz.':'Elige un juego y repite tantas veces como quieras.'}>
        <button type="button" data-testid="catalog-density" aria-pressed={expanded} onClick={switchView}>
          {expanded?(eu?'Trinkoa':'Compacto'):(eu?'Xehetasunak':'Detalles')}
        </button>
      </SectionHeading>

      <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {GAME_CATALOG.filter(game=>game.id==='gurutzegrama').map(game=>renderGameCard(game.id))}
        {quickCards}
        {GAME_CATALOG.filter(game=>game.id!=='gurutzegrama').map(game=>renderGameCard(game.id))}
        <button type="button" className="osahitz-game-card w-full text-left cursor-pointer bg-white" data-testid="catalog-signs" data-game="signs"
          onClick={()=>{showSigns(true);window.scrollTo(0,0);}}>
          <span className="game-mark extra-mark" data-skill="comprehension"><CheckCircle2/></span>
          <div className="catalog-art sign-art" aria-hidden="true"><b>✚ HARRERA</b></div>
          <div className="catalog-copy space-y-1"><strong>Ondo idatzita?</strong>
            <span className="catalog-time"><Clock3 size={13}/>2 min</span>
            <p className="catalog-objective text-sm">Irakurri osasun-zentroko kartelak eta bilatu akatsak.</p>
          </div>
          <div className="catalog-foot border-t pt-2 flex justify-between text-xs"><span>5 kartel · 2 min</span><b>Jokatu →</b></div>
        </button>
      </div>

      <h2 className="font-display text-xl font-bold">{eu?'Beste aukera batzuk':'Otras opciones'}</h2>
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
              {eu ? 'Jokoa gure esku' : 'Empieza al instante'}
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

    </div>
  );
}
