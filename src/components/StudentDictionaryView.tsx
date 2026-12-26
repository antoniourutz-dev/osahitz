import {studyOptions} from '../data/lexicon/origin';
import {variants} from '../data/lexicon/answers';
import {Thumbnail} from './Pictures';
import {SectionHeading} from './ui/SectionHeading';
import {Training,type PracticeResult} from './Training';
import {practiceEligible} from '../data/training';
import { publicSourceText } from '../utils/publicText';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Image, Search, SlidersHorizontal, X } from 'lucide-react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { searchLexiko } from '../data/lexikoCore';
import { buildDictionaryResources, type DictionaryResource } from '../data/dictionaryResources';
import { filterEligibleEntries } from '../data/oposikAdapter';
import { STUDY_AREAS, areaForSpecialty } from '../data/studyAreas';
import { visualCards, visualNormalize, isServier, isServierDrive, isAnnotatedVisual } from '../data/visualLexicon';
import { StudyScopeSelect, scopeLabel } from './StudyScopeSelect';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  savedCodes: string[];
  onToggleSaved: (code: string) => void;
  onPracticeSpecialty: (codes: string[]) => void;
  onOpenVisual?:(search:string)=>void;
  onOpenVisualTerm?: (lemma:string, search:string) => void;
  onPracticeResult?:PracticeResult;
  onPracticeEntry?: (entryCode: string) => void;
  excludedCodes?: string[];
  initialEntryCode?: string;
  initialQuery?: string;
  onReturnDaily?:()=>void;
}

function ResourceGroup({ items, eu, kind }: { items: DictionaryResource[]; eu: boolean; kind: 'examples' | 'collocations' }) {
  if (!items.length) return null;
  return <details data-testid={'dictionary-'+kind} className="text-xs text-[#51646F]">
    <summary className="cursor-pointer font-semibold min-h-8 py-1">{kind==='examples'?(eu?'Erabilera-adibideak':'Ejemplos de uso'):(eu?'Hitz-elkarketak':'Colocaciones')} ({items.length})</summary>
    <ul className="space-y-2">
      {items.map(({item,related,senseMeaning,sources}) => <li key={item.id} data-item-code={item.id} className="rounded-lg bg-[#F1F5F5] p-2">
        <p lang="eu" className="font-medium text-[#1B2A32]">{item.text_eu}</p>
        <p lang="es">{item.text_es}</p>
        {senseMeaning&&<p className="mt-1">{eu?'Adiera':'Acepción'}: {senseMeaning}</p>}
        {related&&<p className="mt-1">{eu?'Lotutako erabilera':'Uso relacionado'}</p>}
        {sources.map((source,i)=><p key={i} className="mt-1 text-[11px] [overflow-wrap:anywhere]">{source.url?<a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">{publicSourceText(source.title)}</a>:publicSourceText(source.title)}{source.locus?' · '+publicSourceText(source.locus):''}</p>)}
      </li>)}
    </ul>
  </details>;
}

export function StudentDictionaryView({ lang, corpus, savedCodes, onToggleSaved, onPracticeSpecialty, onOpenVisual, onOpenVisualTerm, onPracticeEntry, onPracticeResult, excludedCodes = [], initialEntryCode, initialQuery, onReturnDaily }: Props) {
  const eu = lang === 'eu';
  const [focusedEntryCode, setFocusedEntryCode] = useState(initialEntryCode);
  const [query, setQuery] = useState(() => corpus.entries.find(e => e.code === initialEntryCode)?.lemma_eu || initialQuery || '');
  const changeQuery = (value: string) => { setFocusedEntryCode(undefined); setQuery(value); };
  const [specialty, setSpecialty] = useState('all');
  const [searchLanguage, setSearchLanguage] = useState<'both' | 'eu' | 'es'>('both');
  const [sortOrder, setSortOrder] = useState<'relevance' | 'az' | 'za'>('relevance');
  const [format,setFormat]=useState<'all'|'expression'|'dialogue'>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyVisual, setOnlyVisual] = useState(false);
  const [onlyEnriched, setOnlyEnriched] = useState(false);
  const [page, setPage] = useState(1);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const filterButton=useRef<HTMLButtonElement>(null);
  const resultsRef=useRef<HTMLDivElement>(null);
  const queryInput = useRef<HTMLInputElement>(null);
  const filterCount=Number(format!=='all')+Number(specialty!=='all')+Number(onlySaved)+Number(onlyVisual)+Number(onlyEnriched)+Number(searchLanguage!=='both')+Number(sortOrder!=='relevance');
  const hasFilters=Boolean(query||filterCount);
  const resetAdvanced=()=>{setFocusedEntryCode(undefined);setSpecialty('all');setFormat('all');setOnlySaved(false);setOnlyVisual(false);setOnlyEnriched(false);setSearchLanguage('both');setSortOrder('relevance');setPage(1);};
  const closeFilters=()=>{setFiltersOpen(false);filterButton.current?.focus();};
  const chooseExample=(value:string)=>{changeQuery(value);setFiltersOpen(false);queryInput.current?.focus();};
  const resetFilters = () => {
    changeQuery(''); setSpecialty('all'); setFormat('all'); setOnlySaved(false); setOnlyVisual(false); setOnlyEnriched(false); setSearchLanguage('both'); setSortOrder('relevance'); setPage(1);
    queryInput.current?.focus();
  };
  const counts = useMemo(() => Object.fromEntries(STUDY_AREAS.map((area) => [area.id, filterEligibleEntries(corpus, { study:true, selectedGroupIds: [area.id] }).entries.length])), [corpus]);
  const illustrations = useMemo(() => new Map(visualCards(corpus,'mixed').map((card) => [card.code, card])), [corpus]);
  const resourcesByEntry = useMemo(() => buildDictionaryResources(corpus, excludedCodes), [corpus, excludedCodes]);
  const families=useMemo(()=>{
    const map=new Map<string,CorpusSnapshot['entries']>();
    for(const entry of corpus.entries){
      const anchor=entry.metadata?.anchor;
      if(typeof anchor==='string'&&entry.metadata?.expression){
        const related=map.get(anchor)??[];
        related.push(entry);
        map.set(anchor,related);
      }
    }
    return map;
  },[corpus.entries]);
  const restrictCodes = useMemo(() => {
    if (format==='all'&&!onlyVisual && !onlyEnriched) return undefined;
    const valid = new Set<string>();
    for (const entry of corpus.entries) {
      if(format==='expression'&&!entry.metadata?.expression)continue;
      if(format==='dialogue'&&!entry.metadata?.dialogue)continue;
      const card = illustrations.get(entry.code);
      const hasVisual = Boolean(card && visualNormalize(card.eu) === visualNormalize(entry.lemma_eu) && visualNormalize(card.es) === visualNormalize(entry.meaning_es));
      const res = resourcesByEntry.get(entry.code);
      const hasEnriched = Boolean(entry.metadata?.dialogue||entry.metadata?.examplePair||families.has(entry.code)||res && (res.examples.length > 0 || res.collocations.length > 0 || res.consultations > 0));
      if ((!onlyVisual || hasVisual) && (!onlyEnriched || hasEnriched)) valid.add(entry.code);
    }
    return valid;
  }, [corpus.entries, illustrations, resourcesByEntry, onlyVisual, onlyEnriched, format, families]);
  const result = useMemo(() => searchLexiko(corpus, {
    query,
    entryCode: focusedEntryCode,
    studyScopes: [specialty],
    searchLanguage,
    savedCodes: onlySaved ? savedCodes : undefined,
    restrictCodes,
    sortOrder,
    page,
    pageSize: 24,
  }), [corpus, query, specialty, searchLanguage, page, onlySaved, savedCodes, focusedEntryCode, restrictCodes, sortOrder]);
  const savedSet = useMemo(() => new Set(savedCodes), [savedCodes]);
  const shown = result.items;
  const dialog=useRef<HTMLDialogElement>(null);
  const [practicing,setPracticing]=useState(false);
  const eligibleCodes=useMemo(()=>new Set(filterEligibleEntries(corpus,{excludedCodes,...studyOptions(corpus)}).entries.map(e=>e.code)),[corpus,excludedCodes]);
  const selection=useMemo(()=>{
    return shown.map(item=>item.entry).filter(e=>eligibleCodes.has(e.code)&&practiceEligible(e)).slice(0,5);
  },[eligibleCodes,shown]);
  const pages = result.totalPages;
  const currentPage = result.page;
  const total = result.total;

  useEffect(() => { setPage(1); }, [query, specialty, searchLanguage, onlySaved, onlyVisual, onlyEnriched, sortOrder,format]);
  const prevInitialQuery = useRef(initialQuery);
  useEffect(() => {
    if (initialEntryCode) {
      setFocusedEntryCode(initialEntryCode);
      setQuery(corpus.entries.find(e => e.code === initialEntryCode)?.lemma_eu || '');
    }
  }, [initialEntryCode, corpus.entries]);
  useEffect(() => {
    if (initialQuery !== prevInitialQuery.current) {
      prevInitialQuery.current = initialQuery;
      if (initialQuery !== undefined) {
        setFocusedEntryCode(undefined);
        setQuery(initialQuery);
      }
    }
  }, [initialQuery]);

  return (
    <div data-testid="student-dictionary" className="space-y-3 sm:space-y-4 pb-12">
      {onReturnDaily&&<button className="lex-back" type="button" onClick={onReturnDaily}><ChevronLeft size={17}/>{eu?'Itzuli eguneko erronkara':'Volver al reto diario'}</button>}
      <SectionHeading section="dictionary" title={eu?'Osasun Hiztegia':'Diccionario sanitario'}
        description={eu?'Bilatu bi hizkuntzetan eta gorde berrikusi nahi dituzun hitzak.':'Busca en los dos idiomas y guarda las palabras que quieras repasar.'}>
        {onOpenVisual&&<button data-testid="dictionary-visual" type="button" aria-label={eu?'Iruditegia':'Diccionario visual'} onClick={()=>onOpenVisual(query)}><Image className="w-4 h-4" aria-hidden="true"/><span>{eu?'Iruditegia':'Diccionario visual'}</span></button>}
      </SectionHeading>
      <div className="lex-head">
      <section aria-label={eu?'Hiztegiaren bilaketa':'Búsqueda del diccionario'} className="space-y-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="lexiko-query" className="sr-only">{eu?'Bilatu hitza edo esanahia':'Buscar palabra o significado'}</label>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#52626D] pointer-events-none" aria-hidden="true"/>
            <input ref={queryInput} id="lexiko-query" type="search" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
              value={query} onChange={event=>changeQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();setFiltersOpen(false);}}}
              aria-describedby="lexiko-search-help"
              placeholder={eu?'Bilatu · EU/ES':'Buscar · EU/ES'}
              className="lexiko-search-input studio-input w-full min-h-11 pl-9 pr-11 py-2 text-base"/>
            {query&&<button type="button" aria-label={eu?'Bilaketa garbitu':'Borrar búsqueda'} onClick={()=>{changeQuery('');queryInput.current?.focus();}} className="absolute right-0 top-0 h-full min-w-11 flex justify-center items-center text-[#52626D] cursor-pointer"><X className="w-4 h-4" aria-hidden="true"/></button>}
          </div>
          <button ref={filterButton} type="button" data-testid="dictionary-filter-toggle" aria-expanded={filtersOpen} aria-controls="dictionary-filters" aria-label={(eu?'Iragazkiak':'Filtros')+(filterCount?' ('+filterCount+')':'')}
            onClick={()=>setFiltersOpen(v=>!v)} className={'shrink-0 min-h-11 min-w-11 rounded-xl border flex items-center justify-center gap-1.5 px-2.5 sm:px-3 text-xs font-bold cursor-pointer '+(filtersOpen||filterCount?'bg-[#E6F5F6] border-[#0D7A82] text-[#095C63]':'bg-white border-[#D6DDE0] text-[#51646F]')}>
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true"/><span className="hidden min-[360px]:inline">{eu?'Iragazkiak':'Filtros'}</span>{filterCount>0&&<span className="tabular-nums">{filterCount}</span>}
          </button>
        </div>
        <p id="lexiko-search-help" className="sr-only">{eu?'Bilatu euskaraz eta gaztelaniaz. Erabili iragazkiak hizkuntza edo arloa hautatzeko; * eta ? komodinak onartzen dira.':'Busca en euskera y castellano. Usa filtros para elegir idioma o especialidad; se admiten los comodines * y ?.'}</p>

        <div className="lex-shortcuts" style={{flexWrap:'wrap'}}>
          {families.size>0&&<>
            <button type="button" aria-pressed={format==='expression'} onClick={()=>setFormat(format==='expression'?'all':'expression')}>{eu?'Esamoldeak':'Expresiones'}</button>
            <button type="button" aria-pressed={format==='dialogue'} onClick={()=>setFormat(format==='dialogue'?'all':'dialogue')}>{eu?'Elkarrizketak':'Diálogos'}</button>
          </>}
          <button type="button" aria-pressed={onlySaved} onClick={()=>setOnlySaved(v=>!v)}><Bookmark size={15}/>{eu?'Gordetakoak':'Guardadas'}</button>
          <button type="button" aria-pressed={onlyVisual} onClick={()=>setOnlyVisual(v=>!v)}><Image size={15}/>{eu?'Irudidunak':'Con imagen'}</button>
          <button type="button" aria-pressed={onlyEnriched} onClick={()=>setOnlyEnriched(v=>!v)}>{eu?'Erabilera':'En contexto'}</button>
        </div>
        <div id="dictionary-filters" data-testid="dictionary-filters" hidden={!filtersOpen} className="rounded-2xl border border-[#D6DDE0] bg-white p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">{eu?'Bilaketa zehaztu':'Afinar búsqueda'}</h2>
            <button type="button" className="min-h-11 min-w-11 flex items-center justify-center text-[#51646F] cursor-pointer" aria-label={eu?'Iragazkiak itxi':'Cerrar filtros'} onClick={closeFilters}><X className="w-5 h-5" aria-hidden="true"/></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <fieldset className="space-y-1.5 min-w-0">
              <legend className="sr-only">Bilaketaren hizkuntza / Idioma de búsqueda</legend>
              <p aria-hidden="true" className="text-xs font-bold">{eu?'Bilaketaren hizkuntza':'Idioma de búsqueda'}</p>
              <div className="inline-flex max-w-full rounded-xl border border-[#E2D9C8] bg-[#F3EBDD] p-1">
                {([
                  ['eu','EU','Euskara / Euskera'],
                  ['es','ES','Gaztelania / Castellano'],
                  ['both','EU/ES','Bi hizkuntzak / Ambos idiomas'],
                ] as const).map(([value,label,title])=><label key={value} className="cursor-pointer">
                  <input type="radio" name="lexiko-search-language" value={value} checked={searchLanguage===value} onChange={()=>setSearchLanguage(value)} aria-label={title} className="peer sr-only"/>
                  <span className="flex min-h-11 min-w-12 items-center justify-center rounded-lg px-3 text-xs font-bold text-[#52626D] peer-checked:bg-[#0E4D52] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0D7A82]">{label}</span>
                </label>)}
              </div>
            </fieldset>
            <StudyScopeSelect lang={lang} corpus={corpus} value={specialty} onChange={setSpecialty} counts={counts}/>
            <div className="min-w-0">
              <label htmlFor="lexiko-sort" className="block text-xs font-bold mb-1">{eu?'Ordenatu':'Ordenar'}</label>
              <select id="lexiko-sort" data-testid="dictionary-sort" value={sortOrder} onChange={e=>setSortOrder(e.target.value as 'relevance'|'az'|'za')} className="studio-input min-h-11 w-full min-w-0 px-3 py-2 text-xs font-semibold">
                <option value="relevance">{eu?'Garrantziaren arabera':'Por relevancia'}</option>
                <option value="az">A → Z</option>
                <option value="za">Z → A</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold cursor-pointer"><input type="checkbox" checked={onlySaved} onChange={event=>setOnlySaved(event.target.checked)}/>{eu?'Gordetako hitzak bakarrik':'Solo palabras guardadas'} ({savedCodes.length})</label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold cursor-pointer"><input type="checkbox" data-testid="dictionary-only-visual" checked={onlyVisual} onChange={event=>setOnlyVisual(event.target.checked)}/>{eu?'Irudia dutenak bakarrik':'Solo con ilustración'}</label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold cursor-pointer"><input type="checkbox" data-testid="dictionary-only-enriched" checked={onlyEnriched} onChange={event=>setOnlyEnriched(event.target.checked)}/>{eu?'Adibide edo elkarrizketadunak':'Con ejemplos o diálogos'}</label>
          </div>
          <details className="text-xs text-[#52626D] border-t border-[#E5EAEC] pt-1">
            <summary className="min-h-11 flex items-center font-semibold cursor-pointer">{eu?'Bilaketa aurreratua (*, ?, « »)':'Búsqueda avanzada (*, ?, « »)'}</summary>
            <div className="flex flex-wrap gap-2 pb-2">
              {[
                ['osas*',eu?'hasiera':'empieza por'],
                ['*tze',eu?'amaiera':'termina en'],
                ['*odol*',eu?'barnean':'contiene'],
                ['h?tz',eu?'letra bakarra':'una letra'],
                ['"azkura"',eu?'zehazki':'exacta'],
              ].map(([example,label])=><button type="button" key={example} onClick={()=>chooseExample(example)} className="min-h-11 rounded-lg border border-[#D6DDE0] px-2 hover:bg-[#F3EBDD]"><code className="font-bold">{example}</code> · {label}</button>)}
            </div>
            <p>{eu?'*: edozein letra multzo; ?: letra bakarra. Komodinak hitzetan eta itzulpenetan soilik.':'*: cualquier grupo de letras; ?: una letra. Comodines solo en términos y traducciones.'}</p>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAEC] pt-2">
            {filterCount>0&&<button type="button" onClick={resetAdvanced} className="min-h-11 text-xs font-bold text-[#0D7A82] underline cursor-pointer">{eu?'Garbitu iragazkiak':'Limpiar filtros'}</button>}
            <button type="button" data-testid="dictionary-show-results" onClick={closeFilters} className="ml-auto min-h-11 rounded-xl bg-[#0D7A82] text-white px-4 font-bold text-sm cursor-pointer">{eu?'Emaitzak ikusi':'Ver resultados'} ({total})</button>
          </div>
          <button type="button" onClick={()=>onPracticeSpecialty([specialty])} className="text-xs text-[#0D7A82] font-semibold min-h-11 hover:underline cursor-pointer">{eu?'Arlo honetako gurutzegrama':'Crucigrama de este ámbito'} →</button>
        </div>
        {(specialty!=='all'||searchLanguage!=='both'||sortOrder!=='relevance')&&<div data-testid="dictionary-active-filters" className="flex flex-wrap gap-1.5 text-xs">
          {specialty!=='all'&&<button type="button" onClick={()=>setSpecialty('all')} className="max-w-full min-h-9 rounded-lg bg-[#E6F5F6] text-[#095C63] px-2 py-1 flex gap-1 items-center text-left" aria-label={(eu?'Arloa kendu: ':'Quitar ámbito: ')+scopeLabel(specialty,corpus,lang)}><span className="min-w-0 break-words">{scopeLabel(specialty,corpus,lang)}</span><X className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/></button>}
          {searchLanguage!=='both'&&<button type="button" onClick={()=>setSearchLanguage('both')} aria-label={eu?'Hizkuntza-iragazkia kendu':'Quitar filtro de idioma'} className="min-h-9 rounded-lg bg-[#E6F5F6] text-[#095C63] px-2 flex gap-1 items-center">{searchLanguage.toUpperCase()}<X className="w-3.5 h-3.5" aria-hidden="true"/></button>}
          {sortOrder!=='relevance'&&<button type="button" onClick={()=>setSortOrder('relevance')} aria-label={eu?'Ordena berrezarri':'Restablecer orden'} className="min-h-9 rounded-lg bg-[#E6F5F6] text-[#095C63] px-2 flex gap-1 items-center">{sortOrder==='az'?'A→Z':'Z→A'}<X className="w-3.5 h-3.5" aria-hidden="true"/></button>}
        </div>}
      </section>
      </div>
      <dialog ref={dialog} className="lex-practice" aria-label={eu?'Hiztegiko praktika':'Práctica del diccionario'} onClose={()=>setPracticing(false)}>
        <button type="button" className="lex-back" onClick={()=>dialog.current?.close()}><ChevronLeft size={17}/>{eu?'Itzuli emaitzetara':'Volver a los resultados'}</button>
        {practicing&&<Training onPracticeResult={onPracticeResult} lang={lang} corpus={corpus} session={null} selection={selection}/>}
      </dialog>
      <div ref={resultsRef} data-testid="dictionary-results-count" className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#51646F]">
        <p role="status" aria-live="polite" className="font-semibold tabular-nums">{total.toLocaleString(lang==='eu'?'eu-ES':'es-ES')} {eu?'emaitza':total===1?'resultado':'resultados'} {corpus.sourceMode==='demo'?'· DEMO':''}</p>
        {!!selection.length&&<button type="button" className="lex-start" data-testid="practice-results" onClick={()=>{setPracticing(true);dialog.current?.showModal();}}>
          {eu?'Praktikatu':'Practicar'} · {selection.length} <ChevronRight size={16}/>
        </button>}
        {query&&filterCount>0&&<button type="button" onClick={resetFilters} className="text-xs font-bold text-[#0D7A82] min-h-8 cursor-pointer">{eu?'Garbitu dena':'Limpiar todo'}</button>}
      </div>
      {corpus.sourceMode==='demo'&&<p role="status" className="text-xs text-[#92400E]">{eu?'Erakustaldi-datuak':'Datos de demostración'} · {eu?'Konektatu hiztegi osoa ikusteko.':'Conecta para ver el diccionario completo.'}</p>}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-[#D6DDE0] bg-white p-5 text-center space-y-2">
          <Search className="w-8 h-8 text-[#51646F] mx-auto" aria-hidden="true" />
          <h2 className="font-bold">{eu ? 'Ez da hitzik aurkitu' : 'No se encontraron términos'}</h2>
          <p className="text-sm text-[#52626D]">{onlySaved && savedCodes.length === 0 ? (eu ? 'Gorde hitzak fitxetako laster-markarekin.' : 'Guarda palabras pulsando el marcador de cada ficha.') : (eu ? 'Aldatu bilaketa, hizkuntza edo arloa.' : 'Prueba otra palabra, idioma o ámbito.')}</p>
          {hasFilters && <button type="button" onClick={resetFilters} className="min-h-10 font-bold text-[#0E4D52] underline">{eu ? 'Garbitu iragazkiak' : 'Limpiar filtros'}</button>}
        </div>
      ) : (
        <section aria-label={eu ? 'Bilaketaren emaitzak' : 'Resultados del diccionario'} data-testid="dictionary-results" className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-3">
          {shown.map(({ entry, senses, specialties: tags }) => {
            const saved = savedSet.has(entry.code);
            const areas = STUDY_AREAS.filter((area) => tags.some((tag) => areaForSpecialty(tag.code)?.id === area.id));
            const illustration = illustrations.get(entry.code);
            const showImage = illustration && visualNormalize(illustration.eu) === visualNormalize(entry.lemma_eu) &&
              visualNormalize(illustration.es) === visualNormalize(entry.meaning_es);
            const resources = resourcesByEntry.get(entry.code);
            const dialogue=entry.metadata?.dialogue;
            const example=entry.metadata?.examplePair;
            const related=families.get(entry.code);
            const equivalents=variants(entry);
            return (
              <article key={entry.code} data-testid="dictionary-entry" data-entry-code={entry.code} className="rounded-2xl border border-[#D6DDE0] bg-white p-3 sm:p-4 space-y-2 min-w-0 [overflow-wrap:anywhere]">
                <div className="flex items-start gap-3">
                  {showImage && <Thumbnail src={illustration.src} alt="" width={48} height={48} loading="lazy" decoding="async"
                    className="w-12 h-12 shrink-0 rounded-lg bg-[#F1F5F5] p-1.5 object-contain" />}
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-extrabold text-[#1B2A32] break-words" lang="eu">{entry.lemma_eu}</h2>
                    <p className="font-semibold text-sm text-[#0D7A82] break-words" lang="es">{entry.meaning_es || '—'}</p>
                  </div>
                  <button type="button" onClick={() => onToggleSaved(entry.code)}
                    aria-pressed={saved} aria-label={saved ? (eu ? 'Kendu gordetako hitza' : 'Quitar de guardadas') : (eu ? 'Gorde hitza' : 'Guardar palabra')}
                    className="ml-auto shrink-0 min-w-11 min-h-11 flex items-center justify-center rounded-lg border border-[#E2D9C8] hover:bg-[#F3EBDD] cursor-pointer">
                    {saved ? <BookmarkCheck className="w-5 h-5 text-[#0D7A82]" aria-hidden="true" /> : <Bookmark className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>
                <div className="pt-1">
                  <p className="text-sm text-[#1B2A32]" lang="eu">{entry.definition_eu.trim() || (eu ? 'Azalpena ez dago erabilgarri.' : 'Definición aún no disponible.')}</p>
                   {!!entry.metadata?.referenceOnly&&!entry.metadata.linguisticPair&&<p className="mt-1 text-xs text-[#745309]">{eu?'Kontsultarako soilik':typeof entry.metadata.holdReason==='string'?entry.metadata.holdReason:'Solo consulta · pendiente de revisión'}</p>}
                  {!!entry.metadata?.linguisticPair&&<p className="mt-1 text-xs text-[#095C63]">
                    {entry.metadata.reviewUse==='education'?(eu?'Ikasteko definizioa':'Definición para practicar vocabulario'):entry.metadata.referenceOnly?(eu?'Ordaina berrikusita · definizioa berrikusteke':'Equivalencia revisada · definición pendiente'):
                      (eu?'Hizkuntza-berrikuspena · Hitz loturak':'Revisión lingüística · Hitz loturak')}
                  </p>}
                  {!!equivalents.length&&<p className="text-sm mt-2 text-[#095C63]">{eu?'Adiera honetako beste formak':'Otras formas para esta acepción'} · {equivalents.join(' / ')}</p>}
                  {Array.isArray(example)&&<div className="mt-2 border-l-2 border-[#0D7A82] pl-3 text-sm"><p lang="eu">{example[0]}</p><p className="text-[#51646F]" lang="es">{example[1]}</p></div>}
                  {Array.isArray(dialogue)&&<div className="mt-3 space-y-2 rounded-xl bg-[#F1F7F6] p-3 text-sm">
                    <p className="font-bold text-xs text-[#095C63]">{eu?'Elkarrizketa':'Diálogo'} · {dialogue[0]}</p>
                    <p lang="eu">{dialogue[1]}</p>
                    <details><summary className="py-2 cursor-pointer text-[#095C63] font-semibold">{eu?'Ikusi erantzuna eta itzulpena':'Ver respuesta y traducción'}</summary>
                      <p lang="eu" className="font-medium">{dialogue[3]}</p>
                      <div lang="es" className="mt-2 border-t border-[#C7DAD8] pt-2 text-[#51646F]"><p>{dialogue[2]}</p><p>{dialogue[4]}</p></div>
                    </details>
                  </div>}
                  {related&&<details className="mt-1 text-sm"><summary className="py-2 font-semibold cursor-pointer text-[#095C63]">{eu?'Lotutako esamoldeak':'Expresiones relacionadas'} ({related.length})</summary>
                    <ul>{related.map(item=><li className="border-t border-[#E6EFEE] py-2" key={item.code}>
                      <button type="button" lang="eu" className="text-left text-[#095C63] underline" onClick={()=>{resetFilters();changeQuery(item.lemma_eu);setFocusedEntryCode(item.code);}}>{item.lemma_eu}</button>
                      <p lang="es">{item.meaning_es}</p></li>)}</ul>
                  </details>}
                  {showImage && onOpenVisualTerm && (
                    <button type="button" onClick={() => onOpenVisualTerm(`"${entry.lemma_eu}"`,query)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#0D7A82] hover:underline cursor-pointer">
                      <Image className="w-3.5 h-3.5" aria-hidden="true" />
                      {eu ? 'Ikusi Iruditegian →' : 'Ver en diccionario visual →'}
                    </button>
                  )}
                  {showImage && isServier(illustration) && <p className="text-[11px] text-[#51646F] mt-1"><a href={illustration.sourcePage||'https://smart.servier.com/'} target="_blank" rel="noreferrer" className="underline">Servier Medical Art</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY 4.0</a>{isServierDrive(illustration)?(eu?' · PowerPointetik bereizitako eta rasterizatutako irudia.':' · Figura aislada y rasterizada del PowerPoint.'):''}{isAnnotatedVisual(illustration)?(eu?' · OsaHitzek marka anatomikoa gehitu du.':' · Marca anatómica añadida por OsaHitz.'):''}</p>}
                </div>
                {resources&&<>
                  <ResourceGroup items={resources.examples} eu={eu} kind="examples"/>
                  <ResourceGroup items={resources.collocations} eu={eu} kind="collocations"/>
                  {resources.consultations>0&&onPracticeEntry&&<button type="button" data-testid="dictionary-kontsulta" onClick={()=>onPracticeEntry(entry.code)} className="min-h-11 w-full rounded-lg border border-[#BCDDE0] bg-[#E6F5F6] px-3 py-2 text-left text-xs font-bold text-[#095C63] cursor-pointer">{eu?'Kontsulta · Elkarrizketak praktikatu':'Consulta sanitaria · Practicar diálogos'} ({resources.consultations}) →</button>}
                </>}
                {areas.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {areas.map((area) => {
                      const isProvisional = tags.filter((tag) => areaForSpecialty(tag.code)?.id === area.id).every((tag) => tag.provisional);
                      return (
                        <span
                          key={area.id}
                          title={isProvisional ? (eu ? 'Behin-behineko espezialitate-esleipena (berrikusteko)' : 'Asignación de especialidad provisional (pendiente de revisión)') : undefined}
                          className="text-xs text-[#51646F] bg-[#F1F5F5] px-2 py-0.5 rounded-md"
                        >
                          {eu ? area.label_eu : area.label_es}{isProvisional ? ' *' : ''}
                        </span>
                      );
                    })}
                  </div>
                )}
                {(tags.length > 0 || senses.length > 0 || entry.clinical_context || entry.source_ref) && (
                  <details className="text-xs text-[#51646F]">
                    <summary className="cursor-pointer font-semibold min-h-8 py-1">{eu ? 'Testuingurua eta iturria' : 'Contexto y fuente'}</summary>
                    <div className="mt-2 space-y-2">
                      {tags.length > 0 && <p>{eu ? 'Espezialitate zehatzak' : 'Especialidades concretas'}: {tags.map((tag) => (eu ? tag.label_eu : tag.label_es) + (tag.provisional ? ' *' : '')).join(' · ')}</p>}
                      {entry.clinical_context && <p lang="eu">{entry.clinical_context}</p>}
                      {senses.map((sense) => (
                        <p key={sense.id}><span lang="eu">{sense.definition_eu}</span> · <span lang="es">{sense.meaning_es}</span></p>
                      ))}
                      {entry.source_ref && <p>{eu ? 'Iturria' : 'Fuente'}: {publicSourceText(entry.source_ref)}</p>}
                    </div>
                  </details>
                )}
              </article>
            );
          })}
        </section>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-4" aria-label={eu ? 'Orrialdeak' : 'Paginación del diccionario'}>
          <button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="tile-btn px-3 py-2 border border-[#E2D9C8] disabled:opacity-40 flex gap-1 items-center">
            <ChevronLeft className="w-4 h-4" /> {eu ? 'Aurrekoa' : 'Anterior'}
          </button>
          <span className="text-xs font-semibold">{currentPage} / {pages}</span>
          <button type="button" disabled={currentPage >= pages} onClick={() => setPage((value) => Math.min(pages, value + 1))}
            className="tile-btn px-3 py-2 border border-[#E2D9C8] disabled:opacity-40 flex gap-1 items-center">
            {eu ? 'Hurrengoa' : 'Siguiente'} <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
      <p className="text-xs text-[#52626D]">{eu ? '* Espezialitate-esleipena behin-behinekoa da; hiztegiaren argitalpenak ez du esan nahi adiera guztiak gizakiek egiaztatu dituztenik.' : '* Algunas asignaciones de especialidad son provisionales. La publicación no implica validación humana de todas las acepciones.'}</p>
    </div>
  );
}
