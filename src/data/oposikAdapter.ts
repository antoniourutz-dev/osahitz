import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CorpusSnapshot,
  OposikConnectionConfig,
  OsasunEntry,
  OsasunEntrySpecialty,
  OsasunEvidence,
  OsasunItem,
  OsasunSense,
  OsasunSource,
  OsasunSpecialty,
  SpecialtyGroup,
} from '../types/osasun';
import { STUDY_AREAS } from './studyAreas';
import { madridDate, parseDailyWordle, parseKontsultaScenario } from './activityRecords';
import { nowMs, recordPerfField, recordTableTiming } from '../utils/perfMetrics';

/** Lightweight empty corpus placeholder for instant initial render before IndexedDB/Supabase hydration. */
export function createEmptyCorpus(): CorpusSnapshot {
  return {
    sourceMode: 'oposik',
    sourceLabel: 'Osahitz',
    loadedAt: '',
    entries: [],
    senses: [],
    items: [],
    specialties: [],
    assignments: [],
    sources: [],
    evidence: [],
    consultations: [],
  };
}

async function createOposikClient(url: string, publishableKey: string): Promise<SupabaseClient> {
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function loadDemoCorpusFallback(): Promise<CorpusSnapshot> {
  const { buildDemoCorpus } = await import('./demoCorpus');
  return buildDemoCorpus();
}

/**
 * Eight broad didactic specialty groups adapted directly from SUSTRAI's
 * admin/gurutzegramak/studio-groups.js, extended with bilingual EU/ES labels.
 */
export const BROAD_SPECIALTY_GROUPS: readonly SpecialtyGroup[] = Object.freeze([
  {
    id: 'circulacion',
    label_eu: 'Bihotza eta zirkulazioa',
    label_es: 'Corazón y circulación',
    description_eu: 'Kardiologia eta odolaren gaixotasunak',
    description_es: 'Cardiología y hematología',
    roots: ['cardiologia', 'hematologia'],
  },
  {
    id: 'respiracion',
    label_eu: 'Arnasketa eta larrialdiak',
    label_es: 'Respiración y urgencias',
    description_eu: 'Pneumologia, larrialdiak eta zainketa intentsiboak',
    description_es: 'Neumología, urgencias y cuidados intensivos',
    roots: ['neumologia', 'urgencias', 'intensivos', 'anestesiologia'],
  },
  {
    id: 'cuidados',
    label_eu: 'Erizaintza eta zainketak',
    label_es: 'Enfermería y cuidados',
    description_eu: 'Zauriak, prozedurak, higienea eta errehabilitazioa',
    description_es: 'Heridas, procedimientos, higiene y rehabilitación',
    roots: [
      'enfermeria',
      'procedimientos_clinicos',
      'lesiones_traumatismos',
      'bioseguridad_higiene',
      'equipamiento_material',
      'cirugia',
      'traumatologia',
      'rehabilitacion',
    ],
  },
  {
    id: 'diagnostico',
    label_eu: 'Analisiak eta diagnostikoa',
    label_es: 'Análisis y diagnóstico',
    description_eu: 'Laborategia, probak, irudiak eta azterketa klinikoa',
    description_es: 'Laboratorio, pruebas, imagen y exploración clínica',
    roots: ['laboratorio', 'imagen', 'pruebas_diagnosticas', 'exploracion_valoracion', 'genetica'],
  },
  {
    id: 'farmacia',
    label_eu: 'Sendagaiak eta tratamenduak',
    label_es: 'Medicamentos y tratamientos',
    description_eu: 'Farmazia, hormonak eta nutrizioa',
    description_es: 'Farmacia, endocrinología y nutrición',
    roots: ['farmacia', 'endocrinologia', 'nutricion'],
  },
  {
    id: 'prevencion',
    label_eu: 'Infekzioak eta prebentzioa',
    label_es: 'Infecciones y prevención',
    description_eu: 'Mikrobiologia, immunitatea eta osasun publikoa',
    description_es: 'Microbiología, inmunidad y salud pública',
    roots: ['infecciosas', 'microbiologia', 'inmunologia', 'alergologia', 'salud_publica'],
  },
  {
    id: 'cuerpo',
    label_eu: 'Gorputza eta beste espezialitateak',
    label_es: 'Anatomía y otras especialidades',
    description_eu: 'Anatomia, neurologia, digestioa eta bestelako arloak',
    description_es: 'Anatomía, neurología, digestivo y otras áreas',
    roots: [
      'anatomia_fisiologia',
      'neurologia',
      'nefrologia',
      'gastroenterologia',
      'dermatologia',
      'urologia',
      'oftalmologia',
      'otorrinolaringologia',
      'odontologia',
      'oncologia',
      'reumatologia',
      'medicina_interna',
    ],
  },
  {
    id: 'atencion',
    label_eu: 'Pazientearen arreta eta komunikazioa',
    label_es: 'Atención y comunicación clínica',
    description_eu: 'Osasun-arreta, familia, pediatria eta hizkera profesionala',
    description_es: 'Atención sanitaria, familia, pediatría y comunicación',
    roots: [
      'comunicacion_clinica',
      'gestion_sanitaria',
      'lenguaje_profesional',
      'medicina_familiar',
      'pediatria',
      'ginecologia',
      'obstetricia',
      'geriatria',
      'psiquiatria',
    ],
  },
]);

export function allGroupIds(): string[] {
  return BROAD_SPECIALTY_GROUPS.map((g) => g.id);
}

export function validGroupIds(selected: string[] | undefined): string[] {
  const input = new Set(Array.isArray(selected) ? selected : []);
  return [...allGroupIds(), ...STUDY_AREAS.map((area) => area.id)].filter((id) => input.has(id));
}

export function rootSpecialtyCode(code: string | undefined): string {
  return String(code || '').split('.')[0];
}

export function serializeGroupSelection(selected: string[]): string {
  const chosen = validGroupIds(selected);
  if (allGroupIds().every((id) => chosen.includes(id))) return 'all';
  return 'groups:' + chosen.join(',');
}

export function deserializeGroupSelection(value: string | undefined): string[] {
  const serialized = String(value || '');
  if (serialized === 'all' || !serialized || serialized.startsWith('category:')) {
    return allGroupIds();
  }
  if (serialized.startsWith('groups:')) {
    return validGroupIds(serialized.slice(7).split(','));
  }
  const code = rootSpecialtyCode(serialized);
  const mapped = BROAD_SPECIALTY_GROUPS.filter((g) => g.roots.includes(code)).map((g) => g.id);
  return mapped.length ? mapped : allGroupIds();
}

/** Translate one or several UI scopes into the persisted GameConfig. */
export function resolveStudyScopes(scopes: string[]): { selectedGroupIds: string[]; selectedSpecialtyCodes: string[] } {
  const chosen = Array.from(new Set(scopes.flatMap((scope) => scope.startsWith('mix:') ? scope.slice(4).split('|') : [scope]).filter(Boolean)));
  if (!chosen.length || chosen.includes('all')) return { selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [] };
  const details = chosen.filter((scope) => scope.startsWith('sp:')).map((scope) => scope.slice(3)).filter(Boolean);
  const groups = validGroupIds(chosen);
  if (!details.length) return { selectedGroupIds: groups, selectedSpecialtyCodes: [] };
  const roots = [...BROAD_SPECIALTY_GROUPS, ...STUDY_AREAS].filter((group) => groups.includes(group.id)).flatMap((group) => group.roots);
  return { selectedGroupIds: [], selectedSpecialtyCodes: [...new Set([...details, ...roots])] };
}
export function scopeFromGameConfig(config: { selectedGroupIds: string[]; selectedSpecialtyCodes: string[] }): string {
  const details = config.selectedSpecialtyCodes.map((code) => 'sp:' + code);
  const groups = config.selectedGroupIds;
  const scopes = details.length ? details : allGroupIds().every((id) => groups.includes(id)) ? [] : groups;
  return !scopes.length ? 'all' : scopes.length === 1 ? scopes[0] : 'mix:' + scopes.join('|');
}

/** Human-readable scope labels persisted with each new game for print and export. */
export function describeStudyScopes(corpus: CorpusSnapshot, config: { selectedGroupIds: string[]; selectedSpecialtyCodes: string[] }): { eu: string[]; es: string[] } {
  const value = scopeFromGameConfig(config);
  if (value === 'all') return { eu: ['Hitz guztiak'], es: ['Todas las palabras'] };
  const ids = value.startsWith('mix:') ? value.slice(4).split('|') : [value];
  const eu: string[] = [];
  const es: string[] = [];
  for (const id of ids) {
    if (id.startsWith('sp:')) {
      const code = id.slice(3);
      const sp = corpus.specialties.find((item) => item.code === code);
      eu.push(sp?.name_eu || code);
      es.push(sp?.name_es || code);
    } else {
      const area = [...STUDY_AREAS, ...BROAD_SPECIALTY_GROUPS].find((item) => item.id === id);
      eu.push(area?.label_eu || id);
      es.push(area?.label_es || id);
    }
  }
  return { eu: [...new Set(eu)], es: [...new Set(es)] };
}

/**
 * Editorial filtering rules (Section 4):
 * - Always excludes 'blocked' entries.
 * - Always excludes 'rejected' specialty assignments.
 * - Keeps 'draft' entries out unless explicitly requested in authorized review mode.
 * - Tracks whether an entry's specialty link is 'suggested' (provisional).
 */
export interface FilterCorpusOptions {
  study?: boolean;
  selectedGroupIds?: string[];
  selectedSpecialtyCodes?: string[];
  excludedCodes?: string[];
  includedCodes?: string[];
  restrictToIncludedCodes?: boolean;
  includeDrafts?: boolean;
  allowProvisionalSpecialties?: boolean;
}

export function filterEligibleEntries(
  corpus: CorpusSnapshot,
  options: FilterCorpusOptions = {}
): {
  entries: OsasunEntry[];
  provisionalCodes: Set<string>;
  entrySpecialtiesMap: Map<string, string[]>;
} {
  const excluded = new Set(options.excludedCodes || []);
  const forceIncluded = new Set(options.includedCodes || []);
  const allowProvisional = options.allowProvisionalSpecialties !== false;
  const includeDrafts = Boolean(options.includeDrafts);
  const suggestedCodes = new Set(corpus.assignments.filter((a) => a.review_state === 'suggested').map((a) => a.entry_code));

  const validAssignments = corpus.assignments.filter((a) => {
    if (!['approved', 'suggested'].includes(a.review_state)) return false;
    if (!allowProvisional && a.review_state === 'suggested') return false;
    return true;
  });

  const entrySpecialtiesMap = new Map<string, string[]>();
  const provisionalCodes = new Set<string>();

  for (const a of validAssignments) {
    const list = entrySpecialtiesMap.get(a.entry_code) || [];
    if (!list.includes(a.specialty_code)) list.push(a.specialty_code);
    entrySpecialtiesMap.set(a.entry_code, list);
    if (a.review_state === 'suggested') {
      provisionalCodes.add(a.entry_code);
    }
  }

  const chosenGroups = options.selectedGroupIds === undefined ? allGroupIds() : validGroupIds(options.selectedGroupIds);
  const explicitSpecialties = new Set(options.selectedSpecialtyCodes || []);
  const useAllGroups =
    explicitSpecialties.size === 0 &&
    (options.selectedGroupIds === undefined || allGroupIds().every((id) => chosenGroups.includes(id)));

  const allowedRoots = new Set(
    [...BROAD_SPECIALTY_GROUPS, ...STUDY_AREAS].filter((g) => chosenGroups.includes(g.id)).flatMap((g) => g.roots)
  );

  const entries = corpus.entries.filter((entry) => {
    // A study expression is not an independently reviewed competition clue.
    if(!options.study&&(entry.metadata?.referenceOnly||entry.metadata?.supplement))return false;
    // Hard exclusion: blocked entries never enter puzzles
    if (entry.editorial_state === 'blocked' || ['blocked', 'archived'].includes(entry.status)) return false;
    // Draft entries reserved for authorized editorial review unless toggled
    if (!includeDrafts && (entry.editorial_state === 'draft' || entry.status === 'draft')) {
      return false;
    }
    if (entry.status !== 'published' && !(includeDrafts && entry.status === 'draft')) return false;
    if (excluded.has(entry.code)) return false;
    if (options.restrictToIncludedCodes && !forceIncluded.has(entry.code)) return false;
    // Disabling provisional links must also apply when all groups are selected.
    // A term with an approved link remains usable; a suggested-only term does not.
    if (!allowProvisional && suggestedCodes.has(entry.code) &&
        !entrySpecialtiesMap.has(entry.code)) return false;
    if (forceIncluded.has(entry.code)) return true;

    if (explicitSpecialties.size > 0) {
      const assigned = entrySpecialtiesMap.get(entry.code) || [];
      return assigned.some(
        (sp) => explicitSpecialties.has(sp) || sp.split('.').some((_, index, parts) => explicitSpecialties.has(parts.slice(0, index + 1).join('.')))
      );
    }

    if (chosenGroups.length === 0) return false;
    if (useAllGroups) return true;

    const assigned = entrySpecialtiesMap.get(entry.code) || [];
    return assigned.some((sp) => allowedRoots.has(rootSpecialtyCode(sp)));
  });

  return { entries, provisionalCodes, entrySpecialtiesMap };
}

export function getValidItems(corpus: CorpusSnapshot, options: FilterCorpusOptions = {}): OsasunItem[] {
  const eligibleCodes = new Set(filterEligibleEntries(corpus, options).entries.map((e) => e.code));
  return corpus.items.filter(
    (item) =>
      eligibleCodes.has(item.entry_code) &&
      (item.status === 'published' || (corpus.sourceMode === 'demo' && !item.status)) &&
      ['approved', 'reviewed', 'published'].includes(item.validation_state) &&
      item.validation?.publication_authorized !== false &&
      item.validation?.published !== false
  );
}

export function formatEntryProvenance(entry: OsasunEntry): string {
  if(entry.metadata?.reviewUse==='education')return 'Osahitz · Ikasteko definizioa · '+entry.code;
  if(entry.metadata?.supplement||entry.metadata?.reviewUse==='new')return 'Osahitz · 2026.12 · '+entry.code;
  if (entry.isDemo || entry.code.startsWith('DEMO-')) {
    return `DEMO · osasun_entries · ${entry.code}`;
  }
  return `Osahitz · osasun_entries · ${entry.code}`;
}

/**
 * Security guard: strictly blocks service_role or secret keys from ever being used in the browser.
 */
export function validatePublishableKey(key: string): { ok: boolean; reason?: string } {
  const trimmed = key.trim();
  if (!trimmed) return { ok: false, reason: 'Publishable key is empty.' };
  if (/service_role/i.test(trimmed) || /^sb_secret_/i.test(trimmed)) {
    return {
      ok: false,
      reason: 'Sekretuak edo service_role gakoak debekatuta daude nabigatzailean. Erabili publishable/anon gakoa soilik.',
    };
  }
  // Inspect JWT payload if it looks like a JWT
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const json = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (json?.role === 'service_role') {
        return {
          ok: false,
          reason: 'JWT honen rola service_role da. Erabili anon/publishable gakoa soilik.',
        };
      }
    } catch {
      // Non-JWT publishable key (e.g. sb_publishable_...) is fine
    }
  }
  return { ok: true };
}

const OPOSIK_CONFIG_KEY = 'osasun_jokoak_oposik_readonly_config_v1';

export function getStoredOposikConfig(): OposikConnectionConfig | null {
  try {
    const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_OPOSIK_SUPABASE_URL;
    const envKey = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY;
    if (envUrl && envKey && validatePublishableKey(envKey).ok) {
      return { url: envUrl.trim(), publishableKey: envKey.trim() };
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(OPOSIK_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as OposikConnectionConfig;
        if (parsed?.url && parsed?.publishableKey && validatePublishableKey(parsed.publishableKey).ok) {
          return parsed;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveOposikConfig(config: OposikConnectionConfig | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (!config) {
    window.localStorage.removeItem(OPOSIK_CONFIG_KEY);
    return;
  }
  const check = validatePublishableKey(config.publishableKey);
  if (!check.ok) throw new Error(check.reason);
  window.localStorage.setItem(OPOSIK_CONFIG_KEY, JSON.stringify(config));
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function textValue(...values: unknown[]): string {
  return values.find((value) => typeof value === 'string' && value.trim())?.toString().trim() || '';
}

/** Normalize nullable live columns at the boundary, retaining editorial provenance. */
export function mapOposikEntry(row: Record<string, unknown>): OsasunEntry {
  const metadata = asRecord(row.metadata);
  return {
    code: textValue(row.code), lemma_eu: textValue(row.lemma_eu), meaning_es: textValue(row.meaning_es),
    definition_eu: textValue(row.definition_eu), clinical_context: textValue(row.clinical_context),
    entry_type: textValue(row.entry_type), category_general: textValue(row.category_general), area: textValue(row.area),
    editorial_state: textValue(row.editorial_state), editorial_notes: textValue(row.editorial_notes, row.note_eu),
    status: textValue(row.status), source_ref: textValue(row.source_ref, metadata.source_code),
    source_url: textValue(row.source_url, metadata.source_url), source_locus: textValue(row.source_locus, metadata.source_locus),
    audit_status: textValue(row.audit_status, metadata.audit_status),
    need_independent_review: row.need_independent_review === true || metadata.need_independent_review === true,
    metadata, isDemo: false,
  };
}

export function mapOposikItem(row: Record<string, unknown>): OsasunItem {
  const payload = asRecord(row.payload);
  const validation = asRecord(row.validation);
  return {
    id: textValue(row.code, row.id), entry_code: textValue(row.entry_code), sense_code: textValue(row.sense_code),
    item_type: textValue(row.item_type, row.type), text_eu: textValue(row.text_eu, payload.text_eu),
    // payload.meaning_es can describe the parent term, not the full collocation.
    text_es: textValue(row.text_es, payload.text_es, payload.translation_es),
    meaning_es: textValue(row.meaning_es, payload.meaning_es),
    definition_eu: textValue(row.definition_eu, payload.definition_eu),
    verb_eu: textValue(row.verb_eu, payload.verb_eu) || undefined,
    complement_eu: textValue(row.complement_eu, payload.complement_eu) || undefined,
    complement_es: textValue(row.complement_es, payload.complement_es) || undefined,
    related_entry_code: textValue(row.related_entry_code, payload.related_entry_code) || undefined,
    clinical_context: textValue(row.clinical_context, payload.clinical_context, payload.context_eu) || undefined,
    notes: textValue(row.notes, payload.notes) || undefined,
    validation_state: textValue(row.validation_state, validation.state, validation.status, validation.review_state,
      validation.review, row.editorial_state, payload.review, row.status === 'published' ? 'published' : 'pending'),
    status: textValue(row.status), payload, validation,
  };
}

export function mapOposikSense(row: Record<string, unknown>): OsasunSense {
  return {
    id: textValue(row.code, row.id), entry_code: textValue(row.entry_code),
    sense_number: Number(row.sense_number) > 0 ? Number(row.sense_number) : 1,
    definition_eu: textValue(row.definition_eu), meaning_es: textValue(row.meaning_es),
    domain: textValue(row.domain) || undefined, context_eu: textValue(row.context_eu) || undefined,
    argument_frame: textValue(row.argument_frame) || undefined, status: textValue(row.status), validation: asRecord(row.validation),
  };
}

export function mapOposikEvidence(row: Record<string, unknown>, parentCodes: Map<string, string> = new Map()): OsasunEvidence {
  const targetType = textValue(row.target_type);
  const targetCode = textValue(row.target_code, row.entry_code);
  const entryCode = textValue(row.entry_code) ||
    (['entry', 'osasun_entries'].includes(targetType) ? targetCode : parentCodes.get(`${targetType}:${targetCode}`) || '');
  return {
    id: textValue(row.code, row.id), status: textValue(row.status), entry_code: entryCode, source_code: textValue(row.source_code),
    target_type: targetType, target_code: targetCode, excerpt: textValue(row.excerpt) || undefined,
    source_url: textValue(row.source_url) || undefined, source_locus: textValue(row.locus, row.source_locus) || undefined,
  };
}

export async function fetchPaginated<T>(
  client: SupabaseClient,
  table: string,
  columns: string,
  orderBy: string | string[],
  filters?: Record<string, string | boolean>
): Promise<T[]> {
  const startedAt = nowMs();
  const rows: T[] = [];
  let requests = 0;
  for (let from = 0; ; ) {
    let query = client.from(table).select(columns);
    for (const column of Array.isArray(orderBy) ? orderBy : [orderBy]) {
      query = query.order(column, { ascending: true });
    }
    query = query.range(from, from + 999);
    if (filters) {
      for (const [k, v] of Object.entries(filters)) {
        query = query.eq(k, v);
      }
    }
    requests++;
    const { data, error } = await query;
    if (error) throw error;
    const batch = (data || []) as T[];
    if (!batch.length) break;
    rows.push(...batch);
    // Respect servers with a smaller page limit too; a short page is not proof
    // that the table has ended. The next empty page terminates pagination.
    from += batch.length;
  }
  recordTableTiming({ table, rows: rows.length, requests, durationMs: nowMs() - startedAt });
  return rows;
}

/** RLS exposes today's published row only. Never fall back to a random or past-date word. */
export async function loadDailyWordle() {
  const startedAt = nowMs();
  const config = getStoredOposikConfig();
  if (!config || !validatePublishableKey(config.publishableKey).ok) return null;
  const client = await createOposikClient(config.url, config.publishableKey);
  const { data, error } = await client
    .from('osahitz_wordle_daily')
    .select('play_date,entry_code,word_eu,definition_eu,meaning_es,status')
    .maybeSingle();
  if (error) throw new Error(error.message);
  const parsed = parseDailyWordle(data);
  recordPerfField('dailyWordleMs', nowMs() - startedAt);
  if (!parsed || parsed.play_date !== madridDate()) return null;
  return parsed;
}

/**
 * Fetches today's Wordle plus its single published entry row so the daily challenge
 * can start immediately on cold loads without waiting for the full 5,000+ entry corpus.
 */
export async function loadDailyWordleWithEntry(config = getStoredOposikConfig()): Promise<{
  daily: NonNullable<ReturnType<typeof parseDailyWordle>>;
  entry: OsasunEntry | null;
} | null> {
  const startedAt = nowMs();
  if (!config || !validatePublishableKey(config.publishableKey).ok) return null;
  const client = await createOposikClient(config.url, config.publishableKey);
  const { data, error } = await client
    .from('osahitz_wordle_daily')
    .select('play_date,entry_code,word_eu,definition_eu,meaning_es,status')
    .maybeSingle();
  if (error) throw new Error(error.message);
  const daily = parseDailyWordle(data);
  if (!daily || daily.play_date !== madridDate()) {
    recordPerfField('dailyWordleMs', nowMs() - startedAt);
    return null;
  }
  const { data: entryRow } = await client
    .from('osasun_entries')
    .select('code,lemma_eu,meaning_es,definition_eu,clinical_context,entry_type,category_general,area,editorial_state,status,note_eu,metadata')
    .eq('code', daily.entry_code)
    .eq('status', 'published')
    .maybeSingle();
  recordPerfField('dailyWordleMs', nowMs() - startedAt);
  const entry = entryRow ? mapOposikEntry(entryRow as Record<string, unknown>) : null;
  return { daily, entry: entry && entry.code && entry.lemma_eu ? entry : null };
}

export interface LoadCorpusOptions {
  /** Fired as soon as core entries + specialties arrive so games and dictionary unlock immediately. */
  onCoreReady?: (coreCorpus: CorpusSnapshot) => void;
}

/**
 * Loads read-only vocabulary from Osahitz Supabase if configured,
 * otherwise cleanly returns the clearly labeled Demo Corpus without faking a live connection.
 * Launches core and enrichment queries concurrently and optionally signals core readiness early.
 */
export async function loadCorpus(
  explicitConfig?: OposikConnectionConfig | null,
  options?: LoadCorpusOptions
): Promise<{ corpus: CorpusSnapshot; warning?: string }> {
  const config = explicitConfig !== undefined ? explicitConfig : getStoredOposikConfig();
  if (!config || !config.url || !config.publishableKey) {
    return { corpus: await loadDemoCorpusFallback() };
  }

  const keyCheck = validatePublishableKey(config.publishableKey);
  if (!keyCheck.ok) {
    return { corpus: await loadDemoCorpusFallback(), warning: keyCheck.reason };
  }

  try {
    const client = await createOposikClient(config.url, config.publishableKey);

    const loadWarnings: string[] = [];
    // Auxiliary failures are recoverable but visible; empty published datasets
    // remain empty and are never replaced with draft or demonstration materials.
    const safeFetchAny = async (table: string): Promise<Record<string, unknown>[]> => {
      try {
        return await fetchPaginated<Record<string, unknown>>(
          client,
          table,
          '*',
          'code',
          table === 'osasun_specialties' ? undefined : { status: 'published' }
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : textValue(asRecord(error).message) || 'error de lectura';
        loadWarnings.push(`${table}: ${detail}`);
        return [];
      }
    };

    // Start core and enrichment tables in parallel from t=0 to eliminate the 2-wave waterfall.
    const corePromise = Promise.all([
      fetchPaginated<Record<string, unknown>>(
        client,
        'osasun_entries',
        'code,lemma_eu,meaning_es,definition_eu,clinical_context,entry_type,category_general,area,editorial_state,status,note_eu,metadata',
        'code',
        { status: 'published' }
      ),
      fetchPaginated<OsasunEntrySpecialty>(
        client,
        'osasun_entry_specialties',
        'entry_code,specialty_code,review_state',
        ['entry_code', 'specialty_code']
      ),
      safeFetchAny('osasun_specialties'),
    ]);

    const enrichmentPromise = Promise.all([
      safeFetchAny('osasun_items'),
      safeFetchAny('osasun_senses'),
      safeFetchAny('osasun_sources'),
      safeFetchAny('osasun_evidence'),
      safeFetchAny('osahitz_kontsulta_scenarios'),
    ]);

    const [rawEntries, assignments, rawSpecialties] = await corePromise;
    const entries = rawEntries.map(mapOposikEntry).filter((entry) => entry.code && entry.lemma_eu);
    const specialties: OsasunSpecialty[] = rawSpecialties
      .map((r) => ({
        code: String(r.code ?? r.specialty_code ?? ''),
        name_eu: String(r.name_eu ?? r.label_eu ?? r.name ?? r.code ?? ''),
        name_es: String(r.name_es ?? r.label_es ?? r.name ?? r.code ?? ''),
        parent_code: r.parent_code ? String(r.parent_code) : null,
        active: r.active !== false,
      }))
      .filter((s) => s.code);

    // Dynamically derive specialties if osasun_specialties table isn't publicly readable via RLS
    const resolvedSpecialties: OsasunSpecialty[] =
      specialties.length > 0
        ? specialties
        : Array.from(new Set(assignments.map((a) => a.specialty_code)))
            .sort()
            .map((code) => ({
              code,
              name_eu: code.replace(/_/g, ' '),
              name_es: code.replace(/_/g, ' '),
              active: true,
            }));

    recordPerfField('coreReadyMs', nowMs());
    if (options?.onCoreReady) {
      options.onCoreReady({
        sourceMode: 'oposik',
        sourceLabel: `Osahitz · irakurtzeko soilik (${entries.length} sarrera)`,
        loadedAt: new Date().toISOString(),
        entries,
        senses: [],
        items: [],
        specialties: resolvedSpecialties,
        assignments,
        sources: [],
        evidence: [],
        consultations: [],
      });
    }

    const [rawItems, rawSenses, rawSources, rawEvidence, rawConsultations] = await enrichmentPromise;

    const items = rawItems.map(mapOposikItem).filter((item) => item.id && item.entry_code && item.text_eu);
    const senses = rawSenses.map(mapOposikSense).filter((sense) => sense.id && sense.entry_code);

    const sources: OsasunSource[] = rawSources
      .map((r) => ({
        code: textValue(r.code, r.id),
        status: textValue(r.status),
        title: String(r.title ?? r.name ?? ''),
        organization: textValue(r.institution, r.organization) || undefined,
        year: Number(r.year || textValue(r.issued).match(/\b\d{4}\b/)?.[0]) || undefined,
        url: textValue(r.source_url, r.url) || undefined,
      }))
      .filter((s) => s.code);

    const parentCodes = new Map<string, string>();
    for (const sense of senses) for (const type of ['sense', 'osasun_senses']) parentCodes.set(`${type}:${sense.id}`, sense.entry_code);
    for (const item of items) for (const type of ['item', 'osasun_items']) parentCodes.set(`${type}:${item.id}`, item.entry_code);
    const evidence = rawEvidence.map((row) => mapOposikEvidence(row, parentCodes)).filter((item) => item.id);

    const consultations = rawConsultations.map(parseKontsultaScenario).filter((s): s is NonNullable<typeof s> => s !== null);
    if (consultations.length !== rawConsultations.length) {
      loadWarnings.push('Kontsulta: ' + (rawConsultations.length - consultations.length) + ' registros publicados con estructura inválida.');
    }

    recordPerfField('fullCorpusReadyMs', nowMs());
    return {
      corpus: {
        sourceMode: 'oposik',
        sourceLabel: `Osahitz · irakurtzeko soilik (${entries.length} sarrera)`,
        loadedAt: new Date().toISOString(),
        entries,
        senses,
        items,
        specialties: resolvedSpecialties,
        assignments,
        sources,
        evidence,
        consultations,
        loadWarnings: loadWarnings.sort(),
      },
      warning: loadWarnings.length ? `Carga parcial de Osahitz: ${loadWarnings.join(' · ')}` : undefined,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ezin izan da Osahitz datu-basera konektatu.';
    return {
      corpus: await loadDemoCorpusFallback(),
      warning: `Osahitz konexioa ez dago erabilgarri (${msg}). Demo corpus lokala aktibatu da.`,
    };
  }
}
