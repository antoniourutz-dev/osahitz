import {personal} from '../storage/account';
import type { CorpusSnapshot } from '../types/osasun';

export interface DiscoveredWordRecord {
  code: string;
  lemma_eu: string;
  meaning_es: string;
  definition_eu: string;
  specialty: string;
  timesSolved: number;
  lastSeenDate: string;
  difficult?: boolean;
}

const DISCOVERED_WORDS_KEY = 'osasun_jokoak_discovered_words_v1';

/**
 * Extracts authentic Oposik/Demo lexical entries used in a completed GameInstance.
 * Preserves original entry code and provenance — never invents definitions.
 */
export function extractDiscoveredWordsFromGame(
  game: {sourceTerms: readonly {code:string}[]},
  corpus: CorpusSnapshot,
  dateStr: string
): DiscoveredWordRecord[] {
  const byCode = new Map(corpus.entries.map((e) => [e.code, e]));
  const specNameByCode = new Map(corpus.specialties.map((s) => [s.code, s.name_es || s.name_eu]));
  const firstSpecByEntry = new Map<string, string>();
  for (const a of corpus.assignments) {
    if (a.review_state === 'rejected' || firstSpecByEntry.has(a.entry_code)) continue;
    const specName = specNameByCode.get(a.specialty_code);
    if (specName) firstSpecByEntry.set(a.entry_code, specName);
  }

  const seen = new Set<string>();
  const out: DiscoveredWordRecord[] = [];

  for (const ref of game.sourceTerms || []) {
    const code = ref.code;
    if (!code || seen.has(code)) continue;
    const entry = byCode.get(code);
    if (!entry) continue;
    seen.add(code);
    out.push({
      code: entry.code,
      lemma_eu: entry.lemma_eu,
      meaning_es: entry.meaning_es,
      definition_eu: entry.definition_eu,
      specialty:
        firstSpecByEntry.get(entry.code) ||
        entry.area ||
        entry.category_general ||
        'Osasuna',
      timesSolved: 1,
      lastSeenDate: dateStr,
    });
  }

  return out;
}

/**
 * Merges newly solved words into the player's persistent collectible Word Album.
 */
export function mergeDiscoveredWords(
  existing: DiscoveredWordRecord[],
  incoming: DiscoveredWordRecord[]
): DiscoveredWordRecord[] {
  const map = new Map<string, DiscoveredWordRecord>();
  for (const w of existing) {
    map.set(w.code, { ...w });
  }
  for (const item of incoming) {
    const prev = map.get(item.code);
    if (prev) {
      map.set(item.code, {
        ...prev,
        lemma_eu: item.lemma_eu || prev.lemma_eu,
        meaning_es: item.meaning_es || prev.meaning_es,
        definition_eu: item.definition_eu || prev.definition_eu,
        specialty: item.specialty || prev.specialty,
        timesSolved: prev.timesSolved + Math.max(1, item.timesSolved),
        lastSeenDate: item.lastSeenDate >= prev.lastSeenDate ? item.lastSeenDate : prev.lastSeenDate,
        difficult: Boolean(prev.difficult || item.difficult),
      });
    } else {
      map.set(item.code, { ...item });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      if (b.lastSeenDate !== a.lastSeenDate) return b.lastSeenDate.localeCompare(a.lastSeenDate);
      if (b.timesSolved !== a.timesSolved) return b.timesSolved - a.timesSolved;
      return a.lemma_eu.localeCompare(b.lemma_eu);
    })
    .slice(0, 600);
}

/**
 * Toggles the "difficult / review later" bookmark flag for a specific entry code.
 */
export function toggleWordDifficult(
  words: DiscoveredWordRecord[],
  code: string
): DiscoveredWordRecord[] {
  return words.map((w) =>
    w.code === code ? { ...w, difficult: !w.difficult } : w
  );
}

export function filterDiscoveredWords(
  words: DiscoveredWordRecord[],
  query: string,
  specialty = 'all',
  onlyDifficult = false
): DiscoveredWordRecord[] {
  const q = query.trim().toLowerCase();
  return words.filter((w) => {
    if (onlyDifficult && !w.difficult) return false;
    if (specialty !== 'all' && w.specialty !== specialty) return false;
    if (!q) return true;
    return (
      w.lemma_eu.toLowerCase().includes(q) ||
      w.meaning_es.toLowerCase().includes(q) ||
      w.specialty.toLowerCase().includes(q) ||
      w.code.toLowerCase().includes(q)
    );
  });
}

export function loadDiscoveredWords(): DiscoveredWordRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = personal().getItem(DISCOVERED_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDiscoveredWords(words: DiscoveredWordRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    personal().setItem(DISCOVERED_WORDS_KEY, JSON.stringify(words));
  } catch {
    throw new Error('No se pudo guardar el álbum de palabras en este navegador.');
  }
}
