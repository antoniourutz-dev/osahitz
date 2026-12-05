import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CorpusSnapshot, UILang } from '../types/osasun';
import { searchLexiko } from '../data/lexikoCore';
import { filterEligibleEntries } from '../data/oposikAdapter';
import { STUDY_AREAS, areaForSpecialty } from '../data/studyAreas';
import { StudyScopeSelect } from './StudyScopeSelect';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  savedCodes: string[];
  onToggleSaved: (code: string) => void;
  onPracticeSpecialty: (codes: string[]) => void;
}

export function StudentDictionaryView({ lang, corpus, savedCodes, onToggleSaved, onPracticeSpecialty }: Props) {
  const eu = lang === 'eu';
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState('all');
  const [searchLanguage, setSearchLanguage] = useState<'both' | 'eu' | 'es'>('both');
  const [onlySaved, setOnlySaved] = useState(false);
  const [page, setPage] = useState(1);
  const queryInput = useRef<HTMLInputElement>(null);
  const hasFilters = Boolean(query || specialty !== 'all' || onlySaved || searchLanguage !== 'both');
  const resetFilters = () => {
    setQuery(''); setSpecialty('all'); setOnlySaved(false); setSearchLanguage('both'); setPage(1);
    queryInput.current?.focus();
  };
  const counts = useMemo(() => Object.fromEntries(STUDY_AREAS.map((area) => [area.id, filterEligibleEntries(corpus, { selectedGroupIds: [area.id] }).entries.length])), [corpus]);
  const result = useMemo(() => searchLexiko(corpus, {
    query,
    studyScopes: [specialty],
    searchLanguage,
    savedCodes: onlySaved ? savedCodes : undefined,
    page,
    pageSize: 24,
  }), [corpus, query, specialty, searchLanguage, page, onlySaved, savedCodes]);
  const savedSet = useMemo(() => new Set(savedCodes), [savedCodes]);
  const shown = result.items;
  const pages = result.totalPages;
  const currentPage = result.page;
  const total = result.total;

  useEffect(() => { setPage(1); }, [query, specialty, searchLanguage, onlySaved]);

  return (
    <div className="space-y-6 pb-16">
      <header className="tile-card p-5 sm:p-8 space-y-3">
        <div className="flex items-center gap-3">
          <BookOpen className="w-7 h-7 text-[#0D7A82]" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-[#0D7A82]">OSAHITZ LEXIKO</p>
            <h1 className="font-display text-3xl font-extrabold text-[#1B2A32]">{eu ? 'Osasun Hiztegia' : 'Diccionario sanitario'}</h1>
          </div>
        </div>
        <p className="text-sm text-[#52626D] max-w-2xl">
          {eu
            ? 'Bilatu osasun-arloko hitzak euskaraz edo gaztelaniaz. Ikusi euskarazko definizioa, itzulpena eta espezialitateak.'
            : 'Busca términos sanitarios en euskera o castellano. Consulta su definición en euskera, traducción y especialidades.'}
        </p>
        {corpus.sourceMode === 'demo' && (
          <p role="status" className="rounded-lg bg-[#FEF3C7] px-3 py-2 text-xs text-[#92400E]">
            {eu ? 'Erakustaldi-datuak erabiltzen ari zara. Oposik konektatu benetako hiztegia ikusteko.' : 'Estás viendo el corpus de demostración. Conecta Oposik en las herramientas editoriales para consultar el diccionario real.'}
          </p>
        )}
      </header>

      <section className="tile-card p-4 sm:p-5 space-y-3" aria-label={eu ? 'Hiztegiaren bilaketa' : 'Búsqueda del diccionario'}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 space-y-2 min-w-0">
            <label htmlFor="lexiko-query" className="block text-xs font-bold">{eu ? 'Bilatu hitza edo esanahia' : 'Buscar palabra o significado'}</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[#52626D]" aria-hidden="true" />
              <input ref={queryInput} id="lexiko-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-describedby="lexiko-search-help"
                placeholder={eu ? 'Adib.: azkura, osas*, *tze...' : 'Ej.: picor, osas*, *tze...'}
                className="studio-input w-full pl-9 pr-3 py-2.5 text-sm" />
            </div>
            <fieldset className="flex flex-wrap items-center gap-2 text-xs">
              <legend className="sr-only">Bilaketaren hizkuntza / Idioma de búsqueda</legend>
              <span aria-hidden="true" className="font-semibold">{eu ? 'Bilatu:' : 'Buscar en:'}</span>
              <div className="inline-flex rounded-xl border border-[#E2D9C8] bg-[#F3EBDD] p-1">
                {([
                  ['eu', 'EU', 'Euskara / Euskera'],
                  ['es', 'ES', 'Gaztelania / Castellano'],
                  ['both', 'EU/ES', 'Bi hizkuntzak / Ambos idiomas'],
                ] as const).map(([value, label, title]) => (
                  <label key={value} className="cursor-pointer">
                    <input type="radio" name="lexiko-search-language" value={value} checked={searchLanguage === value}
                      onChange={() => setSearchLanguage(value)} aria-label={title} className="peer sr-only" />
                    <span className="flex min-h-10 min-w-12 items-center justify-center rounded-lg px-3 font-bold text-[#52626D] peer-checked:bg-[#0E4D52] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0D7A82]">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <StudyScopeSelect lang={lang} corpus={corpus} value={specialty} onChange={setSpecialty} counts={counts} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold">{eu ? 'Probatu:' : 'Prueba:'}</span>
          {[
            ['osas*', eu ? 'hasiera' : 'empieza por'],
            ['*tze', eu ? 'amaiera' : 'termina en'],
            ['*odol*', eu ? 'barnean' : 'contiene'],
          ].map(([example, label]) => (
            <button key={example} type="button" className="min-h-10 rounded-lg border border-[#E2D9C8] px-2 hover:bg-[#F3EBDD]"
              onClick={() => { setQuery(example); queryInput.current?.focus(); }}>
              <code className="font-bold">{example}</code> · {label}
            </button>
          ))}
          <details className="text-[#52626D] w-full">
            <summary className="cursor-pointer font-semibold py-2">{eu ? 'Bilaketarako laguntza' : 'Ayuda de búsqueda'}</summary>
            <div className="flex flex-wrap gap-2 py-2">
              {['h?tz', '"azkura"'].map((example) => <button key={example} type="button" className="min-h-10 rounded-lg border px-2"
                onClick={() => { setQuery(example); queryInput.current?.focus(); }}><code>{example}</code> · {example.includes('?') ? (eu ? 'letra bakarra' : 'una letra') : (eu ? 'zehazki' : 'exacta')}</button>)}
            </div>
            <p>{eu ? '*: edozein letra multzo; ?: letra bakarra. Komodinak hitzetan eta itzulpenetan soilik.' : '*: cualquier grupo de letras; ?: una letra. Comodines solo en términos y traducciones.'}</p>
          </details>
        </div>
        <p id="lexiko-search-help" className="text-xs text-[#52626D]">{eu ? 'Hautatutako hizkuntzan bilatzen du; ez ditu menuen edo pisten hizkuntzak aldatzen.' : 'Busca en el idioma seleccionado; los menús y las pistas conservan su idioma.'}</p>
        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:items-center justify-between border-t border-[#EFE6D6] pt-3 text-xs">
          <label className="inline-flex min-h-10 items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={onlySaved} onChange={(event) => setOnlySaved(event.target.checked)} />
            {eu ? 'Gordetako hitzak bakarrik' : 'Solo palabras guardadas'} ({savedCodes.length})
          </label>
          {hasFilters && <button type="button" onClick={resetFilters} className="min-h-10 text-left font-bold text-[#0E4D52] underline">{eu ? 'Garbitu iragazkiak' : 'Limpiar filtros'}</button>}
          <button type="button" className="text-[#0D7A82] font-bold hover:underline cursor-pointer"
            onClick={() => onPracticeSpecialty([specialty])}>
            {eu ? 'Arlo honekin gurutzegrama sortu' : 'Crear crucigrama de este ámbito'} →
          </button>
        </div>
        <p className="text-xs text-[#52626D]" role="status">
          {total} {eu ? 'sarrera aurkitu dira' : 'entradas encontradas'} · {corpus.sourceMode === 'demo' ? 'DEMO' : 'Oposik'}
        </p>
      </section>

      {shown.length === 0 ? (
        <div className="tile-card p-10 text-center space-y-2">
          <Search className="w-8 h-8 text-[#82939C] mx-auto" aria-hidden="true" />
          <h2 className="font-bold">{eu ? 'Ez da hitzik aurkitu' : 'No se encontraron términos'}</h2>
          <p className="text-sm text-[#52626D]">{onlySaved && savedCodes.length === 0 ? (eu ? 'Gorde hitzak fitxetako laster-markarekin.' : 'Guarda palabras pulsando el marcador de cada ficha.') : (eu ? 'Aldatu bilaketa, hizkuntza edo arloa.' : 'Prueba otra palabra, idioma o ámbito.')}</p>
          {hasFilters && <button type="button" onClick={resetFilters} className="min-h-10 font-bold text-[#0E4D52] underline">{eu ? 'Garbitu iragazkiak' : 'Limpiar filtros'}</button>}
        </div>
      ) : (
        <section aria-label={eu ? 'Bilaketaren emaitzak' : 'Resultados del diccionario'} className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {shown.map(({ entry, senses, specialties: tags }) => {
            const saved = savedSet.has(entry.code);
            const areas = STUDY_AREAS.filter((area) => tags.some((tag) => areaForSpecialty(tag.code)?.id === area.id));
            return (
              <article key={entry.code} className="tile-card p-4 sm:p-5 space-y-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-extrabold text-[#1B2A32] break-words" lang="eu">{entry.lemma_eu}</h2>
                    <p className="font-semibold text-sm text-[#0D7A82] break-words" lang="es">{entry.meaning_es || '—'}</p>
                  </div>
                  <button type="button" onClick={() => onToggleSaved(entry.code)}
                    aria-pressed={saved} aria-label={saved ? (eu ? 'Kendu gordetako hitza' : 'Quitar de guardadas') : (eu ? 'Gorde hitza' : 'Guardar palabra')}
                    className="shrink-0 p-2 rounded-lg border border-[#E2D9C8] hover:bg-[#F3EBDD] cursor-pointer">
                    {saved ? <BookmarkCheck className="w-5 h-5 text-[#0D7A82]" aria-hidden="true" /> : <Bookmark className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>
                <div className="border-t border-[#EFE6D6] pt-3">
                  <p className="text-xs uppercase tracking-wide font-bold text-[#52626D] mb-1">{eu ? 'Azalpena' : 'Definición en euskera'}</p>
                  <p className="text-sm text-[#1B2A32]" lang="eu">{entry.definition_eu.trim() || (eu ? 'Azalpena ez dago erabilgarri.' : 'Definición aún no disponible.')}</p>
                </div>
                {areas.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {areas.map((area) => (
                      <span key={area.id} className="text-[11px] bg-[#E6F3F1] text-[#0E4D52] px-2 py-1 rounded-full">
                        {eu ? area.label_eu : area.label_es}{tags.filter((tag) => areaForSpecialty(tag.code)?.id === area.id).every((tag) => tag.provisional) ? ' *' : ''}
                      </span>
                    ))}
                  </div>
                )}
                {(tags.length > 0 || senses.length > 0 || entry.clinical_context || entry.source_ref) && (
                  <details className="text-xs text-[#51646F]">
                    <summary className="cursor-pointer font-bold">{eu ? 'Testuingurua eta iturria' : 'Contexto y fuente'}</summary>
                    <div className="mt-2 space-y-2">
                      {tags.length > 0 && <p>{eu ? 'Espezialitate zehatzak' : 'Especialidades concretas'}: {tags.map((tag) => (eu ? tag.label_eu : tag.label_es) + (tag.provisional ? ' *' : '')).join(' · ')}</p>}
                      {entry.clinical_context && <p lang="eu">{entry.clinical_context}</p>}
                      {senses.map((sense) => (
                        <p key={sense.id}><span lang="eu">{sense.definition_eu}</span> · <span lang="es">{sense.meaning_es}</span></p>
                      ))}
                      {entry.source_ref && <p>{eu ? 'Iturria' : 'Fuente'}: {entry.source_ref}</p>}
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
