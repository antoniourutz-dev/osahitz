import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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
import { buildDemoCorpus } from './demoCorpus';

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
  return allGroupIds().filter((id) => input.has(id));
}

export function rootSpecialtyCode(code: string | undefined): string {
  return String(code || '').split('.')[0];
}

export function serializeGroupSelection(selected: string[]): string {
  const chosen = validGroupIds(selected);
  if (chosen.length === BROAD_SPECIALTY_GROUPS.length) return 'all';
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

/**
 * Editorial filtering rules (Section 4):
 * - Always excludes 'blocked' entries.
 * - Always excludes 'rejected' specialty assignments.
 * - Keeps 'draft' entries out unless explicitly requested in authorized review mode.
 * - Tracks whether an entry's specialty link is 'suggested' (provisional).
 */
export interface FilterCorpusOptions {
  selectedGroupIds?: string[];
  selectedSpecialtyCodes?: string[];
  excludedCodes?: string[];
  includedCodes?: string[];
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

  const validAssignments = corpus.assignments.filter((a) => {
    if (a.review_state === 'rejected') return false;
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

  const chosenGroups = validGroupIds(options.selectedGroupIds);
  const explicitSpecialties = new Set(options.selectedSpecialtyCodes || []);
  const useAllGroups =
    explicitSpecialties.size === 0 &&
    (options.selectedGroupIds === undefined || chosenGroups.length === BROAD_SPECIALTY_GROUPS.length);

  const allowedRoots = new Set(
    BROAD_SPECIALTY_GROUPS.filter((g) => chosenGroups.includes(g.id)).flatMap((g) => g.roots)
  );

  const entries = corpus.entries.filter((entry) => {
    // Hard exclusion: blocked entries never enter puzzles
    if (entry.editorial_state === 'blocked' || entry.status === 'archived') return false;
    // Draft entries reserved for authorized editorial review unless toggled
    if (!includeDrafts && (entry.editorial_state === 'draft' || entry.status === 'draft')) {
      return false;
    }
    if (excluded.has(entry.code)) return false;
    if (forceIncluded.has(entry.code)) return true;

    if (explicitSpecialties.size > 0) {
      const assigned = entrySpecialtiesMap.get(entry.code) || [];
      return assigned.some(
        (sp) => explicitSpecialties.has(sp) || explicitSpecialties.has(rootSpecialtyCode(sp))
      );
    }

    if (chosenGroups.length === 0) return false;
    if (useAllGroups) return true;

    const assigned = entrySpecialtiesMap.get(entry.code) || [];
    return assigned.some((sp) => allowedRoots.has(rootSpecialtyCode(sp)));
  });

  return { entries, provisionalCodes, entrySpecialtiesMap };
}

export function getValidItems(corpus: CorpusSnapshot): OsasunItem[] {
  const blockedEntryCodes = new Set(
    corpus.entries.filter((e) => e.editorial_state === 'blocked').map((e) => e.code)
  );
  return corpus.items.filter(
    (item) =>
      item.validation_state !== 'rejected' &&
      !blockedEntryCodes.has(item.entry_code)
  );
}

export function formatEntryProvenance(entry: OsasunEntry): string {
  if (entry.isDemo || entry.code.startsWith('DEMO-')) {
    return `DEMO · osasun_entries · ${entry.code}`;
  }
  return `Oposik · osasun_entries · ${entry.code}`;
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

async function fetchPaginated<T>(
  client: SupabaseClient,
  table: string,
  columns: string,
  orderBy: string,
  filters?: Record<string, string | boolean>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < 8000; from += 1000) {
    let query = client.from(table).select(columns).order(orderBy, { ascending: true }).range(from, from + 999);
    if (filters) {
      for (const [k, v] of Object.entries(filters)) {
        query = query.eq(k, v);
      }
    }
    const { data, error } = await query;
    if (error) throw error;
    const batch = (data || []) as T[];
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return rows;
}

/**
 * Loads read-only vocabulary from Oposik Supabase if configured,
 * otherwise cleanly returns the clearly labeled Demo Corpus without faking a live connection.
 */
export async function loadCorpus(
  explicitConfig?: OposikConnectionConfig | null
): Promise<{ corpus: CorpusSnapshot; warning?: string }> {
  const config = explicitConfig !== undefined ? explicitConfig : getStoredOposikConfig();
  if (!config || !config.url || !config.publishableKey) {
    return { corpus: buildDemoCorpus() };
  }

  const keyCheck = validatePublishableKey(config.publishableKey);
  if (!keyCheck.ok) {
    return { corpus: buildDemoCorpus(), warning: keyCheck.reason };
  }

  try {
    const client = createClient(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [entries, assignments] = await Promise.all([
      fetchPaginated<OsasunEntry>(
        client,
        'osasun_entries',
        'code,lemma_eu,meaning_es,definition_eu,clinical_context,entry_type,category_general,area,editorial_state,status',
        'code',
        { status: 'published' }
      ),
      fetchPaginated<OsasunEntrySpecialty>(
        client,
        'osasun_entry_specialties',
        'entry_code,specialty_code,review_state',
        'entry_code'
      ),
    ]);

    // Optional auxiliary tables loaded gracefully with select('*') to tolerate live schema column variants
    const safeFetchAny = async (table: string): Promise<Record<string, unknown>[]> => {
      try {
        const { data, error } = await client.from(table).select('*').range(0, 999);
        if (error || !Array.isArray(data)) return [];
        return data as Record<string, unknown>[];
      } catch {
        return [];
      }
    };

    const [rawSpecialties, rawItems, rawSenses, rawSources, rawEvidence] = await Promise.all([
      safeFetchAny('osasun_specialties'),
      safeFetchAny('osasun_items'),
      safeFetchAny('osasun_senses'),
      safeFetchAny('osasun_sources'),
      safeFetchAny('osasun_evidence'),
    ]);

    const specialties: OsasunSpecialty[] = rawSpecialties
      .map((r) => ({
        code: String(r.code ?? r.specialty_code ?? ''),
        name_eu: String(r.name_eu ?? r.label_eu ?? r.name ?? r.code ?? ''),
        name_es: String(r.name_es ?? r.label_es ?? r.name ?? r.code ?? ''),
        parent_code: r.parent_code ? String(r.parent_code) : null,
        active: r.active !== false,
      }))
      .filter((s) => s.code);

    const items: OsasunItem[] = rawItems
      .map((r, idx) => ({
        id: String(r.id ?? `item-${idx}`),
        entry_code: String(r.entry_code ?? r.code ?? ''),
        item_type: (String(r.item_type ?? r.type ?? 'example') as OsasunItem['item_type']),
        text_eu: String(r.text_eu ?? r.content_eu ?? r.example_eu ?? ''),
        text_es: String(r.text_es ?? r.content_es ?? ''),
        validation_state: (String(
          r.validation_state ?? r.editorial_state ?? r.status ?? 'published'
        ) as OsasunItem['validation_state']),
        clinical_context: r.clinical_context ? String(r.clinical_context) : undefined,
      }))
      .filter((it) => it.entry_code && it.text_eu);

    const senses: OsasunSense[] = rawSenses
      .map((r, idx) => ({
        id: String(r.id ?? `sense-${idx}`),
        entry_code: String(r.entry_code ?? ''),
        sense_number: Number(r.sense_number ?? idx + 1),
        definition_eu: String(r.definition_eu ?? ''),
        meaning_es: String(r.meaning_es ?? ''),
      }))
      .filter((s) => s.entry_code);

    const sources: OsasunSource[] = rawSources
      .map((r, idx) => ({
        code: String(r.code ?? r.id ?? `src-${idx}`),
        title: String(r.title ?? r.name ?? ''),
        organization: r.organization ? String(r.organization) : undefined,
        year: r.year ? Number(r.year) : undefined,
      }))
      .filter((s) => s.code);

    const evidence: OsasunEvidence[] = rawEvidence
      .map((r, idx) => ({
        id: String(r.id ?? `ev-${idx}`),
        entry_code: String(r.entry_code ?? ''),
        source_code: String(r.source_code ?? ''),
        excerpt: r.excerpt ? String(r.excerpt) : undefined,
      }))
      .filter((e) => e.entry_code);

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

    return {
      corpus: {
        sourceMode: 'oposik',
        sourceLabel: `Oposik · irakurtzeko soilik (${entries.length} sarrera)`,
        loadedAt: new Date().toISOString(),
        entries: entries.map((e) => ({ ...e, isDemo: false })),
        senses,
        items,
        specialties: resolvedSpecialties,
        assignments,
        sources,
        evidence,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ezin izan da Oposik datu-basera konektatu.';
    return {
      corpus: buildDemoCorpus(),
      warning: `Oposik konexioa ez dago erabilgarri (${msg}). Demo corpus lokala aktibatu da.`,
    };
  }
}
