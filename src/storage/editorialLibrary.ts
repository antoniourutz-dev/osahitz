import type {
  GameInstance,
  MagazineIssue,
  PrintSettings,
} from '../types/osasun';
import { validateGame } from '../engines/registry';
import { validateVisualMagazinePages } from '../data/visualMagazine';

export interface LibraryBundle {
  games: GameInstance[];
  magazines: MagazineIssue[];
}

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
  importLibraryBundle: (games: GameInstance[], magazines: MagazineIssue[]) => LibraryBundle;
}

const GAMES_KEY = 'osasun_jokoak_library_games_v1';
const MAGAZINES_KEY = 'osasun_jokoak_library_magazines_v1';
const PRINT_KEY = 'osasun_jokoak_print_settings_v1';
// One localStorage write commits games and magazines together. The old keys
// remain readable as a migration source until the first successful write.
const LIBRARY_KEY = 'osasun_jokoak_library_v2';

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  collectionName: 'Osahitz',
  format: 'A4',
  colorMode: 'editorial',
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
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('Storage unavailable');
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (cause) {
    throw new Error('No se pudo guardar en este navegador. Comprueba el espacio disponible o exporta una copia JSON.', { cause });
  }
}

function readLibrary(): LibraryBundle {
  const saved = safeRead<LibraryBundle | null>(LIBRARY_KEY, null);
  return saved ?? {
    games: safeRead<GameInstance[]>(GAMES_KEY, []),
    magazines: safeRead<MagazineIssue[]>(MAGAZINES_KEY, []),
  };
}

type Shape = 'string' | 'number' | 'boolean' | { [key: string]: Shape } | [Shape];
const strings: Shape = ['string'];
const clueFields = { clue: 'string', 'definition_eu?': 'string', 'translation_es?': 'string' } as const;
const boardShapes: Record<string, Shape> = {
  hitz_korapiloak:{rows:'number',cols:'number',cells:[{id:'string',r:'number',c:'number',letter:'string'}],slots:[{id:'string',cells:strings,word:'string','sourceCode?':'string'}],regions:[{id:'string',cells:strings,letters:'string'}],givens:{},lexicon:strings,uniqueSolutionVerified:'boolean',fallback:'string'},
  hitz_ezkutua: { word:'string',length:'number',attempts:'number',playDate:'string',clue:{id:'string',label:'string',...clueFields,answer:'string',original:'string',explanation:'string',sourceCode:'string',source:'string'} },
  hitz_loturak: {startClue:'string',tiles:[{id:'string',term:'string',nextClue:'string',sourceCode:'string'}],solutionOrder:strings},
  kontsulta: {cards:[{id:'string',scenarioCode:'string',specialtyCode:'string',title_eu:'string',title_es:'string',context_eu:'string',context_es:'string',level:'string',objective_eu:'string',objective_es:'string',turns:[{id:'string',role:'string',speaker_eu:'string',speaker_es:'string',text_eu:'string',text_es:'string'}],target_speaker_eu:'string',target_speaker_es:'string',prompt_eu:'string',prompt_es:'string',message_es:'string',answer:'string',options:strings,explanation_eu:'string',explanation_es:'string',sourceCode:'string',sourceUrl:'string',source:'string',origin:'string'}]},
  gurutzegrama: { grid_rows: 'number', grid_cols: 'number', entries: [{ id: 'string', word: 'string', original: 'string', ...clueFields, explanation: 'string', source: 'string', editorial_state: 'string', category_general: 'string', r: 'number', c: 'number', dir: 'string', number: 'number' }] },
  hitz_multzoak: { groups: [{ id: 'string', specialtyCode: 'string', title_eu: 'string', title_es: 'string', difficultyTier: 'number', patternMark: 'string', terms: [{ code: 'string', lemma_eu: 'string', meaning_es: 'string', definition_eu: 'string' }] }], tiles: [{ id: 'string', code: 'string', label: 'string', meaning_es: 'string', groupId: 'string' }] },
  hexahitz: { centerLabel_eu: 'string', centerLabel_es: 'string', centerCode: 'string', petals: [{ index: 'number', code: 'string', answer: 'string', original: 'string', ...clueFields, relation_eu: 'string', relation_es: 'string', meaning_es: 'string', source: 'string' }] },
  osasunmetro: { lines: [{ id: 'string', code: 'string', name_eu: 'string', name_es: 'string', strokeStyle: 'string', markerShape: 'string', stationIds: strings }], stations: [{ id: 'string', code: 'string', lemma_eu: 'string', meaning_es: 'string', ...clueFields, isBlank: 'boolean', isInterchange: 'boolean', lineIds: strings, x: 'number', y: 'number' }] },
  hitzkodea: { targetWord: 'string', targetOriginal: 'string', targetCode: 'string', targetDefinition: 'string', targetMeaningEs: 'string', rows: [{ index: 'number', code: 'string', word: 'string', original: 'string', ...clueFields, extractIndex: 'number', extractedLetter: 'string', meaning_es: 'string', source: 'string' }] },
  hitzsudokua: { size: 'number', uniqueSolutionVerified: 'boolean', concepts: [{ symbol: 'number', code: 'string', lemma_eu: 'string', meaning_es: 'string', shortLabel_eu: 'string', shortLabel_es: 'string' }], cells: [{ r: 'number', c: 'number', solutionSymbol: 'number', given: 'boolean', displayLang: 'string' }] },
  hitzeraikuntza: { expressions: [{ id: 'string', code: 'string', original: 'string', meaning_es: 'string', ...clueFields, fragments: strings, separator: 'string', source: 'string' }], pool: [{ id: 'string', text: 'string', expressionId: 'string', position: 'number' }] },
  aditz_zirkuitua: { verbs: strings, pairs: [{ id: 'string', itemId: 'string', entryCode: 'string', verb_eu: 'string', complement_eu: 'string', complement_es: 'string', full_eu: 'string', full_es: 'string', example_eu: 'string', example_es: 'string', acceptedVerbs: strings }] },
  hitzizarrak: { nodes: [{ id: 'string', code: 'string', label: 'string', meaning_es: 'string', x: 'number', y: 'number', clusterId: 'string' }], edges: [{ id: 'string', fromId: 'string', toId: 'string', justification_eu: 'string', justification_es: 'string', relationType: 'string' }], clusters: [{ id: 'string', title_eu: 'string', title_es: 'string' }] },
  hitzlabirintoa: { rows: 'number', cols: 'number', rule_eu: 'string', rule_es: 'string', targetSpecialtyCode: 'string', uniqueShortestPath: 'boolean', cells: [{ r: 'number', c: 'number', code: 'string', lemma_eu: 'string', meaning_es: 'string', matchesRule: 'boolean', isStart: 'boolean', isGoal: 'boolean', inSolutionPath: 'boolean' }], solutionPath: [{ r: 'number', c: 'number' }] },
  osasun_roskoa: { slots: [{ letter: 'string', rule: 'string', code: 'string', answer: 'string', 'acceptedForms?': strings, original: 'string', ...clueFields, meaning_es: 'string', source: 'string' }] },
  osasun_espedientea: { dossierCode: 'string', setting_eu: 'string', setting_es: 'string', disclaimer_eu: 'string', disclaimer_es: 'string', tasks: [{ id: 'string', taskType: 'string', prompt_eu: 'string', prompt_es: 'string', contextExcerpt_eu: 'string', contextExcerpt_es: 'string', answer: 'string', acceptableAnswers: strings, explanation_eu: 'string', explanation_es: 'string', sourceCode: 'string' }] },
};

function requireShape(value: unknown, shape: Shape, path: string): void {
  if (typeof shape === 'string') {
    if (typeof value !== shape || (shape === 'number' && !Number.isFinite(value))) {
      throw new Error(`JSON inválido: ${path} debe ser ${shape}.`);
    }
    return;
  }
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) throw new Error(`JSON inválido: ${path} debe ser una lista.`);
    value.forEach((item, index) => requireShape(item, shape[0], `${path}[${index}]`));
    return;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`JSON inválido: falta ${path}.`);
  }
  for (const [field, childShape] of Object.entries(shape)) {
    const optional = field.endsWith('?');
    const key = optional ? field.slice(0, -1) : field;
    const child = (value as Record<string, unknown>)[key];
    if (optional && child === undefined) continue;
    requireShape(child, childShape, `${path}.${key}`);
  }
}

const editorialStates = new Set(['approved', 'reviewed', 'pending', 'draft', 'blocked']);
const difficulties = new Set(['oinarrizkoa', 'ertaina', 'aurreratua']);
const clueLanguages = new Set(['eu', 'es', 'bilingual']);

/** Validate untrusted snapshots before an import can change persistent state. */
export function assertGameSnapshot(value: unknown, path = 'juego'): asserts value is GameInstance {
  requireShape(value, {
    id: 'string', gameType: 'string', seed: 'string', engineVersion: 'string', title: 'string',
    instructions_eu: 'string', instructions_es: 'string', specialties: strings, 'studyScopeLabels?': { eu: strings, es: strings }, difficulty: 'string',
    clueLang: 'string', sourceMode: 'string', editorialState: 'string', editorialNotes: 'string',
    createdAt: 'string', updatedAt: 'string',
    sourceTerms: [{ code: 'string', lemma_eu: 'string', meaning_es: 'string', editorial_state: 'string', source: 'string', 'provisional?': 'boolean', 'item_ids?': strings }],
    clues: [{ id: 'string', label: 'string', ...clueFields, answer: 'string', original: 'string', explanation: 'string', sourceCode: 'string', source: 'string' }],
    explanations: [{ code: 'string', term: 'string', text: 'string', source: 'string' }],
    configSnapshot: { gameType: 'string', seed: 'string', title: 'string', selectedGroupIds: strings, selectedSpecialtyCodes: strings, wordCount: 'number', difficulty: 'string', includePhrases: 'boolean', clueLang: 'string', excludedCodes: strings, includedCodes: strings, 'restrictToIncludedCodes?': 'boolean', 'includeDrafts?': 'boolean', 'allowProvisionalSpecialties?': 'boolean' },
    board: { kind: 'string' },
  }, path);
  const game = value as GameInstance;
  if (!game.id.trim() || !Object.hasOwn(boardShapes, game.gameType) || game.board.kind !== game.gameType ||
      !editorialStates.has(game.editorialState) || !difficulties.has(game.difficulty) || !clueLanguages.has(game.clueLang) ||
      !['demo', 'oposik'].includes(game.sourceMode) || game.configSnapshot.gameType !== game.gameType ||
      !difficulties.has(game.configSnapshot.difficulty) || !clueLanguages.has(game.configSnapshot.clueLang) ||
      !Number.isInteger(game.configSnapshot.wordCount) || game.configSnapshot.wordCount < 1 ||
      !Number.isFinite(Date.parse(game.createdAt)) || !Number.isFinite(Date.parse(game.updatedAt))) {
    throw new Error(`JSON inválido: metadatos de ${path}.`);
  }
  requireShape(game.board, boardShapes[game.gameType], `${path}.board`);
  if (!game.solutions || typeof game.solutions !== 'object' || Array.isArray(game.solutions) ||
      Object.values(game.solutions).some((answer) => typeof answer !== 'string')) {
    throw new Error(`JSON inválido: ${path}.solutions.`);
  }
}

function assertMagazine(value: unknown, path: string): asserts value is MagazineIssue {
  requireShape(value, { id: 'string', title: 'string', issueNumber: 'string', theme: 'string', subtitle: 'string', specialties: strings, difficulty: 'string', format: 'string', colorMode: 'string', includeAnswerKey: 'boolean', allowPedagogicalRepetition: 'boolean', gameIds: strings, editorialState: 'string', createdAt: 'string', updatedAt: 'string' }, path);
  const issue = value as MagazineIssue;
  validateVisualMagazinePages(issue.visualPages);
  if (!issue.id.trim() || !editorialStates.has(issue.editorialState) || !['A4', 'A5'].includes(issue.format) ||
      !['bw', 'editorial'].includes(issue.colorMode) || (!difficulties.has(issue.difficulty) && issue.difficulty !== 'mixta') ||
      !Number.isFinite(Date.parse(issue.createdAt)) || !Number.isFinite(Date.parse(issue.updatedAt)) ||
      new Set(issue.gameIds).size !== issue.gameIds.length) throw new Error(`JSON inválido: metadatos de ${path}.`);
}

function validateBundle(bundle: LibraryBundle): LibraryBundle {
  bundle.games.forEach((game, index) => {
    assertGameSnapshot(game, `juegos[${index}]`);
    const validation = validateGame(game);
    if (!validation.valid) throw new Error(`El juego ${game.id} no es válido: ${validation.errors.join(' ')}`);
  });
  bundle.magazines.forEach((issue, index) => assertMagazine(issue, `revistas[${index}]`));
  for (const [name, records] of [['juegos', bundle.games], ['revistas', bundle.magazines]] as const) {
    if (new Set(records.map((record) => record.id)).size !== records.length) {
      throw new Error(`JSON inválido: identificadores duplicados en ${name}.`);
    }
  }
  return bundle;
}

export const localEditorialStorage: EditorialPersistenceAdapter = {
  listGames: () => readLibrary().games,
  saveGame: (game) => {
    assertGameSnapshot(game);
    const library = readLibrary();
    const existing = library.games;
    const updated = { ...game, updatedAt: new Date().toISOString() };
    const idx = existing.findIndex((g) => g.id === game.id);
    const next =
      idx >= 0
        ? [...existing.slice(0, idx), updated, ...existing.slice(idx + 1)]
        : [updated, ...existing];
    safeWrite(LIBRARY_KEY, { ...library, games: next });
    return next;
  },
  deleteGame: (id) => {
    const library = readLibrary();
    const next = library.games.filter((g) => g.id !== id);
    const magazines = library.magazines.map((issue) => issue.gameIds.includes(id)
      ? { ...issue, gameIds: issue.gameIds.filter((gameId) => gameId !== id), editorialState: 'draft' as const }
      : issue);
    safeWrite(LIBRARY_KEY, { games: next, magazines });
    return next;
  },
  listMagazines: () => readLibrary().magazines,
  saveMagazine: (issue) => {
    assertMagazine(issue, 'revista');
    const library = readLibrary();
    const existing = library.magazines;
    const updated = { ...issue, updatedAt: new Date().toISOString() };
    const idx = existing.findIndex((m) => m.id === issue.id);
    const next =
      idx >= 0
        ? [...existing.slice(0, idx), updated, ...existing.slice(idx + 1)]
        : [updated, ...existing];
    safeWrite(LIBRARY_KEY, { ...library, magazines: next });
    return next;
  },
  deleteMagazine: (id) => {
    const library = readLibrary();
    const next = library.magazines.filter((m) => m.id !== id);
    safeWrite(LIBRARY_KEY, { ...library, magazines: next });
    return next;
  },
  loadPrintSettings: () => ({
    ...DEFAULT_PRINT_SETTINGS,
    ...safeRead<Partial<PrintSettings>>(PRINT_KEY, {}),
  }),
  savePrintSettings: (settings) => {
    safeWrite(PRINT_KEY, settings);
  },
  importLibraryBundle: (games, magazines) => {
    validateBundle({ games, magazines });
    const existing = readLibrary();
    const incomingGameIds = new Set(games.map((game) => game.id));
    const incomingIssueIds = new Set(magazines.map((issue) => issue.id));
    const merged = {
      games: [...games, ...existing.games.filter((game) => !incomingGameIds.has(game.id))],
      magazines: [...magazines, ...existing.magazines.filter((issue) => !incomingIssueIds.has(issue.id))],
    };
    const gameIds = new Set(merged.games.map((game) => game.id));
    for (const issue of magazines) {
      if (issue.gameIds.some((id) => !gameIds.has(id))) {
        throw new Error(`La revista ${issue.id} hace referencia a un juego que no está en la biblioteca ni en el archivo.`);
      }
    }
    safeWrite(LIBRARY_KEY, merged);
    return merged;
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
    return validateBundle({ games: parsed, magazines: [] });
  }
  if (parsed && parsed.gameType && parsed.board) {
    return validateBundle({ games: [parsed], magazines: [] });
  }
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.games) && Array.isArray(parsed.magazines)) {
    if (parsed.schema !== undefined && parsed.schema !== 'osasun-jokoak-studio/v1') throw new Error('Versión de biblioteca JSON no compatible.');
    return validateBundle({ games: parsed.games, magazines: parsed.magazines });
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
