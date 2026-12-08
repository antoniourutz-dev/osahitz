import type { CorpusSnapshot, OsasunItem } from '../types/osasun';
import { filterEligibleEntries, getValidItems } from './oposikAdapter';
import { parseKontsultaScenario } from './activityRecords';

export interface DictionaryResource {
  item: OsasunItem;
  related: boolean;
  senseMeaning?: string;
  sources: { title: string; locus?: string; url?: string }[];
}
export interface DictionaryResources {
  examples: DictionaryResource[];
  collocations: DictionaryResource[];
  consultations: number;
}
const empty = (): DictionaryResources => ({ examples: [], collocations: [], consultations: 0 });
const https = (value?: string): string | undefined => {
  if (!value) return undefined;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined; }
  catch { return undefined; }
};

/** Student-only, read-only view over the shared corpus. No new lexical records.
 * Secondary references must be explicitly reviewed for dictionary use; a
 * generic related_entry_code alone is not evidence of lexical equivalence. */
export function buildDictionaryResources(corpus: CorpusSnapshot, excludedCodes: readonly string[] = []): Map<string, DictionaryResources> {
  const valid = new Set(filterEligibleEntries(corpus).entries.map(e => e.code));
  const result = new Map<string, DictionaryResources>();
  const row = (code: string) => {
    if (!result.has(code)) result.set(code, empty());
    return result.get(code)!;
  };
  const senses = new Map(corpus.senses.filter(s => s.status === 'published').map(s => [s.id, s]));
  const sources = new Map(corpus.sources.filter(s => s.status === 'published').map(s => [s.code, s]));
  const evidence = new Map<string, DictionaryResource['sources']>();
  for (const e of corpus.evidence) {
    if (e.status !== 'published' || !e.target_code || !['item','osasun_items'].includes(e.target_type || '')) continue;
    const source = sources.get(e.source_code);
    if (!source?.title.trim()) continue;
    const records = evidence.get(e.target_code) || [];
    const detail = { title: source.title, locus: e.source_locus, url: https(e.source_url) || https(source.url) };
    if (!records.some(r => r.title === detail.title && r.locus === detail.locus && r.url === detail.url)) records.push(detail);
    evidence.set(e.target_code, records);
  }
  for (const item of getValidItems(corpus)) {
    if (!item.id || item.status !== 'published' || !['approved','reviewed'].includes(item.validation_state) ||
      !['example','collocation'].includes(item.item_type) || !item.text_eu.trim() || !item.text_es.trim() ||
      item.validation?.dictionary_context_only === true || item.validation?.dictionary_excluded === true) continue;
    const sense = item.sense_code ? senses.get(item.sense_code) : undefined;
    if (item.sense_code && (!sense || sense.entry_code !== item.entry_code)) continue;
    const field = item.item_type === 'example' ? 'examples' : 'collocations';
    const targets = new Set([item.entry_code]);
    if (item.related_entry_code && item.validation?.dictionary_secondary_approved === true) targets.add(item.related_entry_code);
    for (const code of targets) {
      if (!valid.has(code)) continue;
      const list = row(code)[field];
      if (list.some(r => r.item.id === item.id)) continue;
      list.push({ item, related: code !== item.entry_code, senseMeaning: code === item.entry_code ? sense?.meaning_es : undefined, sources: evidence.get(item.id) || [] });
    }
  }
  const excluded = new Set(excludedCodes);
  const seen = new Set<string>();
  for (const raw of corpus.consultations || []) {
    const scenario = parseKontsultaScenario(raw);
    if (!scenario || seen.has(scenario.code) || scenario.entry_codes.some(c => excluded.has(c))) continue;
    seen.add(scenario.code);
    for (const code of scenario.entry_codes) if (valid.has(code)) row(code).consultations++;
  }
  return result;
}
