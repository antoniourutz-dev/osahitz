import type { ClueLang, DifficultyLevel, OsasunEntry } from '../types/osasun';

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
 * Generates clue text honoring both clue language (eu / es / bilingual)
 * and real difficulty calibration (basic gives clearer scaffolding, advanced omits crutches).
 */
export function formatClueForEntry(
  entry: OsasunEntry,
  clueLang: ClueLang,
  difficulty: DifficultyLevel
): string {
  const defEu = String(entry.definition_eu || '').trim();
  const es = String(entry.meaning_es || '').trim();

  if (clueLang === 'es') {
    if (difficulty === 'oinarrizkoa' && es) {
      return `Es: «${es}» (${defEu})`;
    }
    return es ? `Equivalente en euskera de: ${es}.` : defEu;
  }

  if (clueLang === 'bilingual') {
    if (difficulty === 'aurreratua') {
      return defEu;
    }
    return es ? `${defEu} [ES: ${es}]` : defEu;
  }

  // 'eu'
  if (difficulty === 'oinarrizkoa' && es && !normalizeAnswer(defEu).includes(normalizeAnswer(entry.lemma_eu))) {
    return `${defEu} (ES: ${es})`;
  }
  return defEu;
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
