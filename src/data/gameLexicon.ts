import type { GameType, OsasunEntry } from '../types/osasun';

/** Usage policy, separate from publication/review of the source dictionary. */
export type GameplayRole = 'clinical_candidate' | 'contextual' | 'guess_only' | 'hold' | 'unclassified';

// QA-02: these exact published senses have general definitions. They remain in
// the dictionary and may support documented professional contexts. Do not ban
// an entire lemma: another sense can be genuinely clinical (e.g. obstetric rebozo).
const contextualCodes = new Set([
  'OS-G14-077073FBCBC5AF8786', // babarrun: nutrition
  'OS-AUTO3K-1FB9D6EE7AF82F39', // txirrika: equipment in physiotherapy
  'OS-G14-86EFB27EDBE3A4BF00', // urdinxka: colour descriptor in emergency care
]);

export function gameplayRole(entry: OsasunEntry): GameplayRole {
  const role = entry.metadata?.wordle_role;
  const scope = entry.metadata?.lexical_scope;
  if (role === 'hold') return 'hold';
  if (role === 'guess_only') return 'guess_only';
  if (contextualCodes.has(entry.code) || scope === 'general_clinical_context') return 'contextual';
  if (role === 'clinical_candidate') return 'clinical_candidate';
  return 'unclassified'; // legacy corpus: NOT a new editorial/clinical approval
}

export function eligibleForGame(entry: OsasunEntry, gameType: GameType): boolean {
  const role = gameplayRole(entry);
  if (role === 'hold' || role === 'guess_only') return false;
  if (role === 'contextual') {
    // These are not standalone puzzle answers. A documented collocation or
    // scenario may refer to them; the activity validates its own source item.
    return gameType === 'hitzeraikuntza' || gameType === 'aditz_zirkuitua' || gameType === 'kontsulta';
  }
  return true;
}

/** The calendar is authoritative, but a guess-only/held entry cannot be its answer. */
export function eligibleForDailySolution(entry: OsasunEntry, demo: boolean): boolean {
  return gameplayRole(entry) === 'clinical_candidate' || (demo && gameplayRole(entry) === 'unclassified');
}

/** Strict, human-language comparison. Not for grids or Wordle letter positions. */
export function normalizeBasqueText(value: string | null | undefined): string {
  return String(value || '').normalize('NFC').toLowerCase()
    .replace(/[\u2010\u2011]/g, '-').replace(/\s+/gu, ' ').trim();
}

type VariantSet = { code: string; expected: string; equivalent: string; concept: string };
// Small, explicit code/sense-scoped grammatical alternations from the actual
// Oposik rows. No inferred synonyms, no global removal of final -a.
const documentedArticles: readonly VariantSet[] = [
  { code: 'OS-C015', expected: 'zauri', equivalent: 'zauria', concept: 'OS-C015' },
  { code: 'OS-S26C-0049', expected: 'lotailua', equivalent: 'lotailu', concept: 'OS-S26C-0049' },
  { code: 'OS-C051', expected: 'apositu', equivalent: 'apositua', concept: 'OS-C051' },
  { code: 'OS-C378', expected: 'apositua', equivalent: 'apositu', concept: 'OS-C051' },
];
function articleVariant(entry: Pick<OsasunEntry, 'code' | 'lemma_eu'>): VariantSet | undefined {
  return documentedArticles.find(row => row.code === entry.code && row.expected === normalizeBasqueText(entry.lemma_eu));
}
export function lexicalForms(entry: Pick<OsasunEntry, 'code' | 'lemma_eu'>): string[] {
  const alternate = articleVariant(entry);
  return [entry.lemma_eu.trim(), ...(alternate ? [alternate.equivalent] : [])];
}
export function lexicalMatch(given: string, accepted: readonly string[]): boolean {
  const normalized = normalizeBasqueText(given);
  return Boolean(normalized) && accepted.some(form => normalizeBasqueText(form) === normalized);
}

/** One concept per automatic puzzle, without removing entries from the dictionary.
 * Keep the first published, in-scope sense in stable corpus order, even when only
 * its article variant was requested. Do not merge unrelated homonyms.
 */
export function uniqueGameConcepts(entries: OsasunEntry[]): OsasunEntry[] {
  const seen = new Set<string>();
  return entries.filter(entry => {
    const key = articleVariant(entry)?.concept || entry.code;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
