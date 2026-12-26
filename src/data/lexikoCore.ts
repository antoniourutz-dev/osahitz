import type { CorpusSnapshot, OsasunEntry, OsasunSense, OsasunSpecialty } from '../types/osasun';
import { filterEligibleEntries, rootSpecialtyCode, resolveStudyScopes } from './oposikAdapter';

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
  studyScopes?: string[];
  searchLanguage?: 'both' | 'eu' | 'es';
  savedCodes?: string[];
  restrictCodes?: ReadonlySet<string>;
  sortOrder?: 'relevance' | 'az' | 'za';
  entryCode?: string;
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
  const valid = new Set(filterEligibleEntries(corpus,{study:true}).entries.map((entry) => entry.code));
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

/** * matches zero or more characters; ? matches one. No user-supplied regex. */
export function matchesLexikoPattern(value: string, pattern: string): boolean {
  const text = Array.from(normalizeLexikoText(value));
  let prev = Array<boolean>(text.length + 1).fill(false);
  prev[0] = true;
  for (const token of Array.from(normalizeLexikoText(pattern))) {
    const next = Array<boolean>(text.length + 1).fill(false);
    if (token === '*') next[0] = prev[0];
    for (let j = 1; j <= text.length; j++) {
      next[j] = token === '*' ? prev[j] || next[j - 1] : prev[j - 1] && (token === '?' || token === text[j - 1]);
    }
    prev = next;
  }
  return prev[text.length];
}

function relevance(entry: OsasunEntry, senses: OsasunSense[], query: string, language: 'both' | 'eu' | 'es'): number {
  if (!query) return 1;
  const eu = normalizeLexikoText(entry.lemma_eu);
  const es = normalizeLexikoText(entry.meaning_es);
  const quoted = query.length >= 2 && query.startsWith('"') && query.endsWith('"');
  if (quoted || /[*?]/.test(query)) {
    const needle = quoted ? query.slice(1, -1) : query;
    const match = (form: string) => quoted ? normalizeLexikoText(form) === needle : matchesLexikoPattern(form, needle);
    if (language !== 'es' && match(eu)) return 100;
    if (language !== 'eu' && match(es)) return 95;
    if (language !== 'eu' && senses.some((sense) => match(sense.meaning_es))) return 80;
    return 0;
  }
  if (language !== 'es' && eu === query) return 100;
  if (language !== 'eu' && es === query) return 95;
  if (language !== 'es' && eu.startsWith(query)) return 90;
  if (language !== 'eu' && es.startsWith(query)) return 85;
  if (language !== 'es' && eu.includes(query)) return 75;
  if (language !== 'eu' && es.includes(query)) return 70;
  if (senses.some((sense) =>
    (language !== 'eu' && normalizeLexikoText(sense.meaning_es).includes(query)) ||
    (language !== 'es' && normalizeLexikoText(sense.definition_eu).includes(query)))) return 50;
  if (language !== 'es' && normalizeLexikoText(entry.definition_eu).includes(query)) return 30;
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
    study:true,
    ...(opts.studyScopes ? resolveStudyScopes(opts.studyScopes) : { selectedSpecialtyCodes }),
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
  const restrict = opts.restrictCodes || null;
  const sortOrder = opts.sortOrder || 'relevance';
  const ranked = entries
    .filter((entry) => (!saved || saved.has(entry.code)) && (!restrict || restrict.has(entry.code)) && (!opts.entryCode || entry.code === opts.entryCode))
    .map((entry) => ({ entry, rank: relevance(entry, senses.get(entry.code) || [], query, opts.searchLanguage || 'both') }))
    .filter((item) => item.rank > 0)
    .sort((a, b) => {
      if (sortOrder === 'az') {
        return a.entry.lemma_eu.localeCompare(b.entry.lemma_eu, 'eu') || a.entry.code.localeCompare(b.entry.code);
      }
      if (sortOrder === 'za') {
        return b.entry.lemma_eu.localeCompare(a.entry.lemma_eu, 'eu') || a.entry.code.localeCompare(b.entry.code);
      }
      return (
        b.rank - a.rank ||
        a.entry.lemma_eu.localeCompare(b.entry.lemma_eu, 'eu') ||
        a.entry.code.localeCompare(b.entry.code)
      );
    });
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
