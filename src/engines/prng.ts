import type { ClueLang, DifficultyLevel, OsasunEntry, StructuredClueFields } from '../types/osasun';
import { parseClueText } from '../utils/clueFormatter';

/**
 * Exact normalization compatible with SUSTRAI's admin/gurutzegramak/crossword-engine.js:
 * NFD decomposition -> strip diacritics -> uppercase -> ASCII A-Z only.
 */
export function normalizeAnswer(value: string | undefined | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

/**
 * Loose phrase normalization preserving spaces and hyphens for expression comparison.
 */
export function normalizePhrase(value: string | undefined | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Exact deterministic PRNG from SUSTRAI (FNV-1a hash + xorshift32).
 */
export function createSeededRng(seed: string): () => number {
  let s = 2166136261;
  for (const ch of String(seed)) {
    s ^= ch.charCodeAt(0);
    s = Math.imul(s, 16777619);
  }
  if (s === 0) s = 2166136261;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Fisher-Yates shuffle.
 */
export function shuffleDeterministic<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Deterministic short hash for reproducible game IDs.
 */
export function shortHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

/**
 * A definition and its translation are different data. Difficulty never changes
 * the language of a definition or fills a missing definition with a translation.
 */
export function formatClueForEntry(
  entry: OsasunEntry,
  clueLang: ClueLang,
  _difficulty: DifficultyLevel
): string {
  const defEu = String(entry.definition_eu || '').trim();
  const es = String(entry.meaning_es || '').trim();

  if (!defEu) return '';
  return clueLang === 'es' && es ? `Equivalente en euskera de: ${es}.` : defEu;
}

export function buildClueFields(
  entry: OsasunEntry,
  clueLang: ClueLang,
  difficulty: DifficultyLevel
): StructuredClueFields & { clue: string } {
  return {
    clue: formatClueForEntry(entry, clueLang, difficulty),
    definition_eu: String(entry.definition_eu || '').trim(),
    translation_es: String(entry.meaning_es || '').trim(),
  };
}

/** Also validates legacy saved clues without silently promoting an ES-only aid. */
export function isValidDefinitionClue(
  value: StructuredClueFields & { clue: string },
  answer: string,
  clueLang: ClueLang = 'eu'
): boolean {
  const raw = String(value.clue || '').trim();
  if (!raw || (value.definition_eu !== undefined && !String(value.definition_eu || '').trim())) return false;
  if (clueLang !== 'es' && /^(?:ES\s*:|Equivalente en euskera de\s*:)/i.test(raw)) return false;
  const { main } = parseClueText(raw);
  if (!main) return false;
  // The player and paper exports must use the same definition. A stale copy
  // must not silently display a different clue just because both are non-empty.
  if (clueLang !== 'es' && value.definition_eu !== undefined && main !== value.definition_eu.trim()) return false;
  const normalizedAnswer = normalizeAnswer(answer);
  if (!normalizedAnswer || !normalizeAnswer(main) || normalizeAnswer(main).includes(normalizedAnswer)) return false;
  if (clueLang !== 'es' && value.definition_eu !== undefined) {
    return !normalizeAnswer(value.definition_eu).includes(normalizedAnswer);
  }
  return true;
}

export function hasUsableDefinition(
  entry: OsasunEntry,
  clueLang: ClueLang = 'eu',
  difficulty: DifficultyLevel = 'ertaina'
): boolean {
  const fields = buildClueFields(entry, clueLang, difficulty);
  return Boolean(fields.definition_eu) &&
    !normalizeAnswer(fields.definition_eu).includes(normalizeAnswer(entry.lemma_eu)) &&
    isValidDefinitionClue(fields, entry.lemma_eu, clueLang);
}

/**
 * Orders candidates according to real lexical difficulty (length + entry complexity).
 */
export function sortByDifficulty(
  entries: OsasunEntry[],
  difficulty: DifficultyLevel,
  rng: () => number
): OsasunEntry[] {
  const mixed = shuffleDeterministic(entries, rng);
  if (difficulty === 'oinarrizkoa') {
    // Prefer shorter, higher-frequency base terms (4..7 letters)
    return mixed.sort((a, b) => {
      const la = normalizeAnswer(a.lemma_eu).length;
      const lb = normalizeAnswer(b.lemma_eu).length;
      return Math.abs(la - 6) - Math.abs(lb - 6);
    });
  }
  if (difficulty === 'aurreratua') {
    // Prefer longer, more technical terms (8..14 letters)
    return mixed.sort((a, b) => {
      const la = normalizeAnswer(a.lemma_eu).length;
      const lb = normalizeAnswer(b.lemma_eu).length;
      return lb - la;
    });
  }
  // Intermediate: balanced around 7-8 letters (SUSTRAI default)
  return mixed.sort((a, b) => {
    const la = normalizeAnswer(a.lemma_eu).length;
    const lb = normalizeAnswer(b.lemma_eu).length;
    return Math.abs(la - 8) - Math.abs(lb - 8);
  });
}
