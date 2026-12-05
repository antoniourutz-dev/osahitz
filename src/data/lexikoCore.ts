import type { CorpusSnapshot, OsasunEntry, OsasunSense, OsasunSpecialty } from '../types/osasun';
import { filterEligibleEntries, rootSpecialtyCode } from './oposikAdapter';

/**
 * One lexical contract for the student dictionary and the game engines.
 * Editorial eligibility belongs to filterEligibleEntries; do not replicate
 * publication, blocklist or specialty rules in individual views.
 */
export interface LexikoSpecialty extends OsasunSpecialty {
  count: number;
}

export interface LexikoResult {
  entry: OsasunEntry;
  senses: OsasunSense[];
  specialties: { code: string; label_eu: string; label_es: string; provisional: boolean }[];
}

export interface LexikoSearchOptions {
  query?: string;
  specialtyCodes?: string[];
  savedCodes?: string[];
  allowProvisionalSpecialties?: boolean;
  page?: number;
  pageSize?: number;
}

export interface LexikoSearchResult {
  items: LexikoResult[];
  total: number;
  page: number;
  totalPages: number;
}

/** Basque/Spanish case-insensitive, accent-insensitive matching. */
export function normalizeLexikoText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Counts published, non-blocked entries by exact specialty and by root
 * specialty (the same matching semantics as filterEligibleEntries).
 * Counts are distinct words, not assignment rows.
 */
export function listLexikoSpecialties(corpus: CorpusSnapshot): LexikoSpecialty[] {
  const valid = new Set(filterEligibleEntries(corpus).entries.map((entry) => entry.code));
  const distinct = new Map<string, Set<string>>();
  for (const assignment of corpus.assignments) {
    if (!valid.has(assignment.entry_code) || !['approved', 'suggested'].includes(assignment.review_state)) continue;
    const root = rootSpecialtyCode(assignment.specialty_code);
    for (const code of new Set([assignment.specialty_code, root])) {
      if (!distinct.has(code)) distinct.set(code, new Set());
      distinct.get(code)!.add(assignment.entry_code);
    }
  }
  return corpus.specialties
    .filter((specialty) => specialty.active !== false)
    .map((specialty) => ({ ...specialty, count: distinct.get(specialty.code)?.size || 0 }))
    .filter((specialty) => specialty.count > 0)
    .sort((a, b) => a.name_es.localeCompare(b.name_es, 'es'));
}

function relevance(entry: OsasunEntry, senses: OsasunSense[], query: string): number {
  if (!query) return 1;
  const eu = normalizeLexikoText(entry.lemma_eu);
  const es = normalizeLexikoText(entry.meaning_es);
  if (eu === query) return 100;
  if (es === query) return 95;
  if (eu.startsWith(query)) return 90;
  if (es.startsWith(query)) return 85;
  if (eu.includes(query)) return 75;
  if (es.includes(query)) return 70;
  if (senses.some((sense) =>
    normalizeLexikoText(sense.meaning_es).includes(query) ||
    normalizeLexikoText(sense.definition_eu).includes(query))) return 50;
  if (normalizeLexikoText(entry.definition_eu).includes(query)) return 30;
  return 0;
}

/**
 * Read-only bilingual dictionary query. Only published, eligible entries
 * are exposed; translations never replace a missing Basque definition.
 * Paging is deterministic and never silently drops search matches.
 */
export function searchLexiko(corpus: CorpusSnapshot, opts: LexikoSearchOptions = {}): LexikoSearchResult {
  const query = normalizeLexikoText(opts.query || '');
  const selectedSpecialtyCodes = opts.specialtyCodes?.filter(Boolean) || [];
  const { entries } = filterEligibleEntries(corpus, {
    selectedSpecialtyCodes,
    allowProvisionalSpecialties: opts.allowProvisionalSpecialties !== false,
  });
  const labels = new Map(corpus.specialties.map((s) => [s.code, s]));
  const senses = new Map<string, OsasunSense[]>();
  for (const sense of corpus.senses) {
    if (sense.status && sense.status !== 'published') continue;
    const list = senses.get(sense.entry_code) || [];
    list.push(sense);
    senses.set(sense.entry_code, list);
  }
  const assigned = new Map<string, LexikoResult['specialties']>();
  for (const assignment of corpus.assignments) {
    if (!['approved', 'suggested'].includes(assignment.review_state)) continue;
    if (opts.allowProvisionalSpecialties === false && assignment.review_state !== 'approved') continue;
    const source = labels.get(assignment.specialty_code);
    if (!source || source.active === false) continue;
    const list = assigned.get(assignment.entry_code) || [];
    if (!list.some((item) => item.code === assignment.specialty_code)) {
      list.push({
        code: assignment.specialty_code,
        label_eu: source.name_eu,
        label_es: source.name_es,
        provisional: assignment.review_state === 'suggested',
      });
    }
    assigned.set(assignment.entry_code, list);
  }
  const saved = opts.savedCodes ? new Set(opts.savedCodes) : null;
  const ranked = entries
    .filter((entry) => !saved || saved.has(entry.code))
    .map((entry) => ({ entry, rank: relevance(entry, senses.get(entry.code) || [], query) }))
    .filter((item) => item.rank > 0)
    .sort((a, b) =>
      b.rank - a.rank ||
      a.entry.lemma_eu.localeCompare(b.entry.lemma_eu, 'eu') ||
      a.entry.code.localeCompare(b.entry.code));
  const pageSize = Math.max(1, Math.min(100, Math.floor(opts.pageSize || 24)));
  const total = ranked.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = Number.isFinite(opts.page) ? Math.floor(opts.page!) : 1;
  const page = Math.max(1, Math.min(totalPages, requestedPage));
  const items = ranked.slice((page - 1) * pageSize, page * pageSize).map(({ entry }) => ({
    entry,
    senses: senses.get(entry.code) || [],
    specialties: (assigned.get(entry.code) || []).sort((a, b) => a.label_es.localeCompare(b.label_es, 'es')),
  }));
  return { items, total, page, totalPages };
}
