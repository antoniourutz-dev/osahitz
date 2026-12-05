import type {
  GameInstance,
  MagazineIssue,
  PrintSettings,
} from '../types/osasun';

/**
 * Swappable persistence interface (Section 12):
 * Backed by localStorage during prototype, designed so an authorized backend
 * database adapter can drop in later without touching Oposik/Lexikoa tables.
 */
export interface EditorialPersistenceAdapter {
  listGames: () => GameInstance[];
  saveGame: (game: GameInstance) => GameInstance[];
  deleteGame: (id: string) => GameInstance[];
  listMagazines: () => MagazineIssue[];
  saveMagazine: (issue: MagazineIssue) => MagazineIssue[];
  deleteMagazine: (id: string) => MagazineIssue[];
  loadPrintSettings: () => PrintSettings;
  savePrintSettings: (settings: PrintSettings) => void;
}

const GAMES_KEY = 'osasun_jokoak_library_games_v1';
const MAGAZINES_KEY = 'osasun_jokoak_library_magazines_v1';
const PRINT_KEY = 'osasun_jokoak_print_settings_v1';

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  collectionName: 'Osasun Jokoak Studio',
  format: 'A4',
  colorMode: 'bw',
  showProvenance: true,
  showDifficulty: true,
  showSpecialty: true,
  showWritingGuides: true,
  fontScale: 'standard',
  issuePrefix: 'OJS',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export const localEditorialStorage: EditorialPersistenceAdapter = {
  listGames: () => safeRead<GameInstance[]>(GAMES_KEY, []),
  saveGame: (game) => {
    const existing = safeRead<GameInstance[]>(GAMES_KEY, []);
    const updated = { ...game, updatedAt: new Date().toISOString() };
    const idx = existing.findIndex((g) => g.id === game.id);
    const next =
      idx >= 0
        ? [...existing.slice(0, idx), updated, ...existing.slice(idx + 1)]
        : [updated, ...existing];
    safeWrite(GAMES_KEY, next);
    return next;
  },
  deleteGame: (id) => {
    const next = safeRead<GameInstance[]>(GAMES_KEY, []).filter((g) => g.id !== id);
    safeWrite(GAMES_KEY, next);
    return next;
  },
  listMagazines: () => safeRead<MagazineIssue[]>(MAGAZINES_KEY, []),
  saveMagazine: (issue) => {
    const existing = safeRead<MagazineIssue[]>(MAGAZINES_KEY, []);
    const updated = { ...issue, updatedAt: new Date().toISOString() };
    const idx = existing.findIndex((m) => m.id === issue.id);
    const next =
      idx >= 0
        ? [...existing.slice(0, idx), updated, ...existing.slice(idx + 1)]
        : [updated, ...existing];
    safeWrite(MAGAZINES_KEY, next);
    return next;
  },
  deleteMagazine: (id) => {
    const next = safeRead<MagazineIssue[]>(MAGAZINES_KEY, []).filter((m) => m.id !== id);
    safeWrite(MAGAZINES_KEY, next);
    return next;
  },
  loadPrintSettings: () => ({
    ...DEFAULT_PRINT_SETTINGS,
    ...safeRead<Partial<PrintSettings>>(PRINT_KEY, {}),
  }),
  savePrintSettings: (settings) => {
    safeWrite(PRINT_KEY, settings);
  },
};

export function exportLibraryBundleJson(
  games: GameInstance[],
  magazines: MagazineIssue[]
): string {
  return JSON.stringify(
    {
      schema: 'osasun-jokoak-studio/v1',
      exportedAt: new Date().toISOString(),
      games,
      magazines,
    },
    null,
    2
  );
}

export function parseLibraryBundleJson(jsonText: string): {
  games: GameInstance[];
  magazines: MagazineIssue[];
} {
  const parsed = JSON.parse(jsonText);
  if (Array.isArray(parsed)) {
    return { games: parsed as GameInstance[], magazines: [] };
  }
  if (parsed && parsed.gameType && parsed.board) {
    return { games: [parsed as GameInstance], magazines: [] };
  }
  if (parsed && typeof parsed === 'object') {
    return {
      games: Array.isArray(parsed.games) ? (parsed.games as GameInstance[]) : [],
      magazines: Array.isArray(parsed.magazines) ? (parsed.magazines as MagazineIssue[]) : [],
    };
  }
  throw new Error('JSON fitxategiaren formatua ez da baliozkoa.');
}

/**
 * Analyzes lexical overlap across games in a magazine issue so editors can
 * avoid accidental repetition or intentionally schedule pedagogical spaced repetition.
 */
export function analyzeMagazineTermOverlap(games: GameInstance[]): {
  totalTermOccurrences: number;
  uniqueTermCodes: number;
  repeatedTerms: { code: string; lemma: string; appearances: { gameId: string; gameTitle: string; gameType: string }[] }[];
} {
  const map = new Map<
    string,
    { code: string; lemma: string; appearances: { gameId: string; gameTitle: string; gameType: string }[] }
  >();
  let totalTermOccurrences = 0;

  for (const g of games) {
    const seenInGame = new Set<string>();
    for (const term of g.sourceTerms) {
      if (seenInGame.has(term.code)) continue;
      seenInGame.add(term.code);
      totalTermOccurrences++;
      const prev = map.get(term.code) || {
        code: term.code,
        lemma: term.lemma_eu,
        appearances: [],
      };
      prev.appearances.push({ gameId: g.id, gameTitle: g.title, gameType: g.gameType });
      map.set(term.code, prev);
    }
  }

  const repeatedTerms = Array.from(map.values())
    .filter((item) => item.appearances.length > 1)
    .sort((a, b) => b.appearances.length - a.appearances.length);

  return {
    totalTermOccurrences,
    uniqueTermCodes: map.size,
    repeatedTerms,
  };
}
