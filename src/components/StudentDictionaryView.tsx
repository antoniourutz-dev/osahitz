import { useEffect, useMemo, useState } from 'react';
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
          <div className="md:col-span-2 space-y-1">
            <label htmlFor="lexiko-query" className="block text-xs font-bold">{eu ? 'Bilatu hitza edo esanahia' : 'Buscar palabra o significado'}</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[#52626D]" aria-hidden="true" />
              <input id="lexiko-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={eu ? 'Adibidez: azkura, pediatria, sukarra...' : 'Por ejemplo: picor, pediatría, fiebre...'}
                className="studio-input w-full pl-9 pr-3 py-2.5 text-sm" />
            </div>
          </div>
          <StudyScopeSelect lang={lang} corpus={corpus} value={specialty} onChange={setSpecialty} counts={counts} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label htmlFor="lexiko-language" className="font-semibold">{eu ? 'Bilaketaren hizkuntza' : 'Idioma de búsqueda'}</label>
          <select id="lexiko-language" value={searchLanguage} onChange={(event) => setSearchLanguage(event.target.value as 'both' | 'eu' | 'es')} className="studio-input px-2 py-1.5 text-xs">
            <option value="both">{eu ? 'Bi hizkuntzak' : 'Ambos idiomas'}</option><option value="eu">Euskara</option><option value="es">Castellano</option>
          </select>
          <details className="text-[#52626D]">
            <summary className="cursor-pointer font-semibold">{eu ? 'Komodinak eta bilaketa zehatza' : 'Comodines y búsqueda exacta'}</summary>
            <p className="mt-1 leading-relaxed"><code>osas*</code> {eu ? 'hasiera' : 'empieza por'} · <code>*tze</code> {eu ? 'amaiera' : 'termina en'} · <code>*odol*</code> {eu ? 'barnean' : 'contiene'} · <code>h?tz</code> {eu ? 'letra bakarra' : 'una letra'} · <code>"azkura"</code> {eu ? 'zehazki' : 'exacta'}</p>
            <p>{eu ? 'Komodinak lemari eta itzulpenari aplikatzen zaizkie, ez definizioei.' : 'Los comodines se aplican al término y a la traducción, no a las definiciones.'}</p>
          </details>
        </div>
        <div className="flex flex-wrap gap-3 items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={onlySaved} onChange={(event) => setOnlySaved(event.target.checked)} />
            {eu ? 'Gordetako hitzak bakarrik' : 'Solo palabras guardadas'} ({savedCodes.length})
          </label>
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
          <p className="text-sm text-[#52626D]">{eu ? 'Aldatu bilaketa edo espezialitatea.' : 'Prueba otra palabra o especialidad.'}</p>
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
