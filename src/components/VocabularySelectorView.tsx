import { useMemo, useState } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import type {
  CorpusSnapshot,
  OposikConnectionConfig,
  UILang,
} from '../types/osasun';
import {
  getStoredOposikConfig,
  validatePublishableKey,
} from '../data/oposikAdapter';
import { UI_COPY } from '../i18n/translations';

interface Props {
  lang: UILang;
  corpus: CorpusSnapshot;
  excludedCodes: string[];
  onToggleExclude: (code: string) => void;
  onConnectOposik: (config: OposikConnectionConfig | null) => Promise<void>;
  connectionWarning: string | null;
}

export function VocabularySelectorView({
  lang,
  corpus,
  excludedCodes,
  onToggleExclude,
  onConnectOposik,
  connectionWarning,
}: Props) {
  const t = UI_COPY[lang];
  const stored = getStoredOposikConfig();

  const [url, setUrl] = useState(stored?.url || '');
  const [publishableKey, setPublishableKey] = useState(stored?.publishableKey || '');
  const [connecting, setConnecting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [definitionFilter, setDefinitionFilter] = useState('all');
  const definitionCount = corpus.entries.filter((entry) => entry.definition_eu.trim()).length;

  const assignmentMap = useMemo(() => {
    const map = new Map<string, { code: string; state: string }[]>();
    for (const a of corpus.assignments) {
      const list = map.get(a.entry_code) || [];
      list.push({ code: a.specialty_code, state: a.review_state });
      map.set(a.entry_code, list);
    }
    return map;
  }, [corpus.assignments]);

  const filteredEntries = useMemo(() => {
    return corpus.entries.filter((e) => {
      if (definitionFilter === 'missing' && e.definition_eu.trim()) return false;
      if (definitionFilter === 'complete' && !e.definition_eu.trim()) return false;
      if (stateFilter !== 'all' && e.editorial_state !== stateFilter) return false;
      if (specialtyFilter !== 'all') {
        const sps = assignmentMap.get(e.code) || [];
        if (!sps.some((s) => s.code === specialtyFilter && s.state !== 'rejected')) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          e.lemma_eu.toLowerCase().includes(q) ||
          e.meaning_es.toLowerCase().includes(q) ||
          e.code.toLowerCase().includes(q) ||
          e.definition_eu.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [corpus.entries, assignmentMap, stateFilter, specialtyFilter, search, definitionFilter]);

  const handleSubmitConnection = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    if (!url.trim() || !publishableKey.trim()) {
      setFormError(
        lang === 'eu'
          ? 'Sartu Osahitz Supabase URLa eta publishable/anon gako publikoa.'
          : 'Introduce la URL de Supabase (Osahitz) y la clave publishable/anon.'
      );
      return;
    }
    const keyCheck = validatePublishableKey(publishableKey);
    if (!keyCheck.ok) {
      setFormError(keyCheck.reason || 'Clave rechazada.');
      return;
    }
    setConnecting(true);
    try {
      await onConnectOposik({ url: url.trim(), publishableKey: publishableKey.trim() });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo conectar al corpus.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="border-b-2 border-[#E2D9C8] pb-5">
        <p className="text-xs font-bold text-[#7C3AED]">
          {corpus.sourceMode === 'demo' ? t.common.demoWarning : t.common.oposikReadonly} ·{' '}
          {corpus.entries.length} {lang === 'eu' ? 'sarrera' : 'entradas'} ·{' '}
          {corpus.items.length} {lang === 'eu' ? 'adibide eta kolokazio' : 'ejemplos y colocaciones'} · {corpus.specialties.length}{' '}
          {lang === 'eu' ? 'espezialitate' : 'especialidades'}
        </p>
        <h1 className="font-display text-3xl font-extrabold text-[#1B2A32] mt-1">
          {t.sections.vocabulary}
        </h1>
        <p className="mt-3 text-sm text-[#51646F]">
          {lang === 'eu'
            ? `${definitionCount} sarrerak euskarazko azalpena dute; ${corpus.entries.length - definitionCount} sarrerak azalpena falta dute. Gaztelaniazko itzulpena beste eremu batean dago. Azalpenik gabeko sarrerak ez dira definizio-pistak dituzten jokoetan erabiliko.`
            : `${definitionCount} entradas tienen explicación en euskera; ${corpus.entries.length - definitionCount} están pendientes. La traducción al castellano se conserva en un campo separado. Las entradas sin explicación no se usan en juegos con pistas de definición.`}
        </p>
      </header>

      {/* Osahitz Read-Only Connection Panel */}
      <section className="tile-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#F1E8D8] pb-3">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#0D7A82]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#1B2A32]">
                {lang === 'eu'
                  ? 'Supabase Osahitz konexioa (irakurtzeko soilik)'
                  : 'Conexión Supabase Osahitz (modo solo lectura)'}
              </h2>
              <p className="text-xs text-[#51646F]">
                {lang === 'eu'
                  ? 'Erabili publishable/anon gakoa soilik. Ez dira inoiz taulak edo erregistroak aldatzen.'
                  : 'Usa únicamente clave publishable/anon con RLS. Nunca se modifican tablas ni registros de Osahitz.'}
              </p>
            </div>
          </div>
          {corpus.sourceMode === 'oposik' && (
            <button
              type="button"
              onClick={() => onConnectOposik(null).catch((error) => setFormError(error instanceof Error ? error.message : 'No se pudo cambiar el corpus.'))}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#E2D9C8] hover:border-[#1B2A32] cursor-pointer"
            >
              {lang === 'eu' ? 'Demo corpusera itzuli' : 'Volver al corpus de demostración'}
            </button>
          )}
        </div>

        {(formError || connectionWarning) && (
          <div role="alert" className="p-3 rounded-xl bg-[#FEF3C7]/70 border-2 border-[#D97706] text-xs font-semibold text-[#92400E]">
            {formError || connectionWarning}
          </div>
        )}

        <form onSubmit={handleSubmitConnection} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="oposik-url" className="block text-xs font-bold">
              Supabase Project URL
            </label>
            <input
              id="oposik-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://<project-ref>.supabase.co"
              className="studio-input w-full px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="oposik-key" className="block text-xs font-bold">
              Publishable / Anon Key
            </label>
            <input
              id="oposik-key"
              type="password"
              value={publishableKey}
              onChange={(e) => setPublishableKey(e.target.value)}
              placeholder="sb_publishable_..."
              className="studio-input w-full px-3 py-2 font-mono text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={connecting}
              className="tile-btn w-full py-2 px-3 bg-[#0D7A82] text-white text-xs font-extrabold hover:bg-[#095C63] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${connecting ? 'animate-spin' : ''}`} />
              {lang === 'eu' ? 'Konektatu' : 'Conectar'}
            </button>
          </div>
        </form>
      </section>

      {/* Corpus Browser Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label={lang === 'eu' ? 'Bilatu hiztegian' : 'Buscar en el diccionario'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'eu' ? 'Bilatu lema, kodea edo esanahia...' : 'Buscar lema, código o significado...'}
              className="px-3 py-2 border border-[#DCE2E5] bg-white text-xs w-64"
            />
            <select
              aria-label={lang === 'eu' ? 'Iragazi azalpenen arabera' : 'Filtrar por explicación en euskera'}
              value={definitionFilter}
              onChange={(e) => setDefinitionFilter(e.target.value)}
              className="px-3 py-2 border border-[#DCE2E5] bg-white text-xs cursor-pointer"
            >
              <option value="all">{lang === 'eu' ? 'Azalpen guztiak' : 'Todas las explicaciones'}</option>
              <option value="complete">{lang === 'eu' ? 'EU azalpenarekin' : 'Con explicación EU'}</option>
              <option value="missing">{lang === 'eu' ? 'EU azalpena falta da' : 'Sin explicación EU'}</option>
            </select>
            <select
              aria-label="Filter specialty"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="px-3 py-2 border border-[#DCE2E5] bg-white text-xs cursor-pointer"
            >
              <option value="all">
                {lang === 'eu' ? 'Espezialitate guztiak' : 'Todas las especialidades'}
              </option>
              {corpus.specialties.map((s) => (
                <option key={s.code} value={s.code}>
                  {lang === 'eu' ? s.name_eu : s.name_es}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter editorial state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-2 border border-[#DCE2E5] bg-white text-xs cursor-pointer"
            >
              <option value="all">{lang === 'eu' ? 'Egoera editorial guztiak' : 'Todos los estados'}</option>
              <option value="approved">approved</option>
              <option value="reviewed">reviewed</option>
              <option value="pending">pending</option>
              <option value="draft">draft</option>
              <option value="blocked">blocked</option>
            </select>
          </div>
          <span className="text-xs font-mono text-[#52626D] tabular-nums">
            {filteredEntries.length} / {corpus.entries.length} · {excludedCodes.length}{' '}
            {lang === 'eu' ? 'baztertuta' : 'excluidos'}
          </span>
        </div>

        <div className="overflow-x-auto studio-panel">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-[#F1E8D8] bg-[#FBF7F0] text-[#51646F]">
                <th className="py-3 px-4 font-semibold">{lang === 'eu' ? 'Kodea' : 'Código'}</th>
                <th className="py-3 px-4 font-semibold">Lemma (EU)</th>
                <th className="py-3 px-4 font-semibold">{lang === 'eu' ? 'Itzulpena (ES)' : 'Traducción (ES)'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'eu' ? 'Azalpena (EU)' : 'Explicación (EU)'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'eu' ? 'Espezialitateak' : 'Especialidades'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'eu' ? 'Egoera' : 'Estado'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'eu' ? 'Jokoetan' : 'En juegos'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE2E5]">
              {filteredEntries.slice(0, 120).map((entry) => {
                const sps = (assignmentMap.get(entry.code) || []).filter((s) => s.state !== 'rejected');
                const isExcluded = excludedCodes.includes(entry.code);
                const isBlocked = entry.editorial_state === 'blocked';
                return (
                  <tr key={entry.code} className={isBlocked ? 'bg-[#FAF8F4] opacity-70' : ''}>
                    <td className="py-3 px-4 font-mono text-[#52626D] whitespace-nowrap">
                      {entry.code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#172026] whitespace-nowrap">
                      {entry.lemma_eu}
                    </td>
                    <td className="py-3 px-4 text-[#52626D]">{entry.meaning_es}</td>
                    <td className="py-3 px-4 text-[#172026] max-w-md">
                      <div>{entry.definition_eu.trim() || (
                        <span className="font-semibold text-[#9A3412]">{lang === 'eu' ? 'Euskarazko azalpena falta da' : 'Pendiente de explicación en euskera'}</span>
                      )}</div>
                      {entry.editorial_notes && (
                        <div className="text-[11px] text-[#9A3412] mt-1">
                          {entry.editorial_notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#52626D]">
                      {sps
                        .map((s) =>
                          s.state === 'suggested' ? `${s.code} (proposatua)` : s.code
                        )
                        .join(' · ') || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <span
                        className={
                          isBlocked
                            ? 'text-[#B42318] font-semibold'
                            : entry.editorial_state === 'approved'
                              ? 'text-[#0E4D52]'
                              : 'text-[#9A3412]'
                        }
                      >
                        {entry.editorial_state}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isBlocked ? (
                        <span className="text-[11px] text-[#B42318]">
                          {lang === 'eu' ? 'Blokeatua' : 'Bloqueado'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleExclude(entry.code)}
                          className={`text-xs font-medium hover:underline cursor-pointer ${
                            isExcluded ? 'text-[#B42318]' : 'text-[#0E4D52]'
                          }`}
                        >
                          {isExcluded
                            ? lang === 'eu'
                              ? 'Baztertuta (berreskuratu)'
                              : 'Excluido (incluir)'
                            : lang === 'eu'
                              ? 'Barne (baztertu)'
                              : 'Incluido (excluir)'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
