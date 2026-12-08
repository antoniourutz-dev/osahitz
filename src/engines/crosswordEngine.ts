import type {
  CorpusSnapshot,
  ClueLang,
  CrosswordBoard,
  CrosswordEntry,
  GameConfig,
  GameInstance,
  GradeResult,
  OsasunEntry,
  StructuredClueFields,
  ValidationReport,
} from '../types/osasun';
import { filterEligibleEntries, formatEntryProvenance } from '../data/oposikAdapter';
import { getClueParts } from '../utils/clueFormatter';
import {
  createSeededRng,
  buildClueFields,
  hasUsableDefinition,
  isValidDefinitionClue,
  normalizeAnswer,
  shortHash,
  shuffleDeterministic,
  sortByDifficulty,
} from './prng';

export const CROSSWORD_ENGINE_VERSION = '3.2.0';

export interface CrosswordCandidate extends StructuredClueFields {
  id: string;
  word: string;
  original: string;
  clue: string;
  explanation: string;
  source: string;
  editorial_state: string;
  category_general: string;
  meaning_es: string;
  editorial_notes?: string;
  /** Generation-only heuristic, not a certified linguistic level. */
  complexity: number;
}

export interface CrosswordCandidateOptions {
  phrases?: boolean;
  clueLang?: GameConfig['clueLang'];
  difficulty?: GameConfig['difficulty'];
}

/**
 * Adapted directly from SUSTRAI admin/gurutzegramak/crossword-engine.js `candidate()`.
 * Preserves all safety invariants: 4-14 ASCII letters, non-empty clue, answer never inside clue,
 * spaces/hyphens/slashes refused unless `phrases: true`.
 */
export function buildCrosswordCandidate(
  item: OsasunEntry,
  opts: CrosswordCandidateOptions = {}
): CrosswordCandidate | null {
  const original = String(item.lemma_eu || '').trim();
  // Numbers can distinguish concepts (1/2 motako diabetesa). Dropping them
  // would turn different answers into the same word in this letters-only grid.
  if (/\p{N}/u.test(original)) return null;
  const answer = normalizeAnswer(original);
  const clueLang = opts.clueLang || 'eu';
  const difficulty = opts.difficulty || 'ertaina';
  if (!hasUsableDefinition(item, clueLang, difficulty)) return null;
  const fields = buildClueFields(item, clueLang, difficulty);
  const clue = fields.clue.trim();

  if (!item.code || !clue || !/^[A-Z]{4,14}$/.test(answer)) return null;
  if (!opts.phrases && /[\s\-/]/.test(original)) return null;
  // Never reveal the normalized Basque answer inside the clue text
  if (normalizeAnswer(clue).includes(answer)) return null;

  return {
    id: String(item.code),
    word: answer,
    original,
    ...fields,
    clue,
    explanation: fields.definition_eu!,
    source: formatEntryProvenance(item),
    editorial_state: String(item.editorial_state || ''),
    category_general: String(item.category_general || ''),
    meaning_es: String(item.meaning_es || ''),
    editorial_notes: item.editorial_notes,
    complexity: answer.length + (/\s|-/u.test(original) ? 2 : 0) + (/\b(?:ADITZA|ADITZ|verb|collocation|ADJEKTIBOA)\b/i.test(item.entry_type) ? 1 : 0) + Math.min(2, Math.floor(clue.split(/\s+/).length / 12)),
  };
}

/** Deduplicate the actually displayed primary clue and normalized answer. */
export function uniqueCrosswordCandidates(entries:readonly OsasunEntry[],config:GameConfig):CrosswordCandidate[]{
  const seenWords=new Set<string>(),seenClues=new Set<string>(),result:CrosswordCandidate[]=[];
  for(const entry of entries){
    const c=buildCrosswordCandidate(entry,{phrases:config.includePhrases,clueLang:config.clueLang,difficulty:config.difficulty});
    if(!c)continue;
    const clueKey=normalizeAnswer(getClueParts(c,config.clueLang).main);
    if(!clueKey||seenWords.has(c.word)||seenClues.has(clueKey))continue;
    seenWords.add(c.word);seenClues.add(clueKey);result.push(c);
  }
  return result;
}
interface PlacedCell {
  letter: string;
  dirs: Set<'H' | 'V'>;
}

interface PlacedWord extends CrosswordCandidate {
  r: number;
  c: number;
  dir: 'H' | 'V';
}

/**
 * Exact deterministic grid construction algorithm from SUSTRAI `construct()`.
 */
function constructCrossword(
  items: CrosswordCandidate[],
  target: number,
  size: number,
  random: () => number,
  difficulty: GameConfig['difficulty']
): { placed: PlacedWord[]; cells: Map<string, PlacedCell> } {
  const cells = new Map<string, PlacedCell>();
  const placed: PlacedWord[] = [];
  const used = new Set<string>();

  const key = (r: number, c: number) => `${r},${c}`;
  const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < size && c < size;
  const get = (r: number, c: number) => cells.get(key(r, c));
  const pos = (r: number, c: number, dir: 'H' | 'V', i: number): [number, number] => [
    r + (dir === 'V' ? i : 0),
    c + (dir === 'H' ? i : 0),
  ];

  function check(word: string, row: number, col: number, dir: 'H' | 'V', connected: boolean): number {
    const length = word.length;
    const [fr, fc] = pos(row, col, dir, -1);
    const [ar, ac] = pos(row, col, dir, length);
    if (inside(fr, fc) && get(fr, fc)) return -1;
    if (inside(ar, ac) && get(ar, ac)) return -1;

    let crossings = 0;
    for (let i = 0; i < length; i++) {
      const [r, c] = pos(row, col, dir, i);
      if (!inside(r, c)) return -1;
      const cell = get(r, c);
      if (cell) {
        if (cell.letter !== word[i] || cell.dirs.has(dir)) return -1;
        crossings++;
      } else if (
        (dir === 'H' && (get(r - 1, c) || get(r + 1, c))) ||
        (dir === 'V' && (get(r, c - 1) || get(r, c + 1)))
      ) {
        return -1;
      }
    }
    return connected && !crossings ? -1 : crossings;
  }

  function put(w: CrosswordCandidate, row: number, col: number, dir: 'H' | 'V') {
    for (let i = 0; i < w.word.length; i++) {
      const [r, c] = pos(row, col, dir, i);
      const k = key(r, c);
      const existing = cells.get(k);
      if (existing) existing.dirs.add(dir);
      else cells.set(k, { letter: w.word[i], dirs: new Set([dir]) });
    }
    placed.push({ ...w, r: row, c: col, dir });
    used.add(w.word);
  }

  const first = items.find((w) => w.word.length <= size);
  if (!first) return { placed, cells };
  put(first, Math.floor(size / 2), Math.floor((size - first.word.length) / 2), 'H');

  while (placed.length < target) {
    type PlacementPick = {
      w: CrosswordCandidate;
      row: number;
      col: number;
      dir: 'H' | 'V';
      score: number;
    };
    let best: PlacementPick | null = null;
    for (const w of items) {
      if (used.has(w.word)) continue;
      let picked: PlacementPick | null = null;
      for (const [coordinate, cell] of cells) {
        const [r, c] = coordinate.split(',').map(Number);
        const dirs: ('H' | 'V')[] =
          cell.dirs.has('H') && !cell.dirs.has('V')
            ? ['V']
            : cell.dirs.has('V') && !cell.dirs.has('H')
              ? ['H']
              : [];
        for (const dir of dirs) {
          for (let i = 0; i < w.word.length; i++) {
            if (w.word[i] !== cell.letter) continue;
            const row = r - (dir === 'V' ? i : 0);
            const col = c - (dir === 'H' ? i : 0);
            const overlaps = check(w.word, row, col, dir, true);
            if (overlaps < 1) continue;
            const proximity = Math.abs(row - size / 2) + Math.abs(col - size / 2);
            const counts = placed.filter(p => p.word.length === w.word.length).length;
            const group = lengthBand(w.word.length);
            const groupCount = placed.filter(p => lengthBand(p.word.length) === group).length;
            const share = lengthShares(difficulty)[group];
            // Reward new lengths while respecting the actual feasible crossings.
            const balance = (share * (placed.length + 1) - groupCount) * 22 + (counts === 0 ? 24 : -counts * 8);
            const rank = complexityDistance(w, difficulty);
            const score = overlaps * 90 - proximity * 0.8 + random() * 12 + balance - rank * 3;
            if (!picked || score > picked.score) picked = { w, row, col, dir, score };
          }
        }
      }
      if (picked && (!best || picked.score > best.score)) best = picked;
    }
    if (!best) break;
    put(best.w, best.row, best.col, best.dir);
  }

  return { placed, cells };
}

export interface ValidatedCrosswordCell {
  letter: string;
  dirs: Set<'H' | 'V'>;
  ids: string[];
  number?: number;
}

/**
 * Exact SUSTRAI structural validator: checks bounds, crossing letter agreement,
 * no same-direction overlap, no duplicates, non-empty clue/source, and full graph connectivity.
 */
export function validateCrosswordBoard(board: CrosswordBoard, clueLang: ClueLang = board?.clueLang || 'eu'): Map<string, ValidatedCrosswordCell> {
  if (!board || !Array.isArray(board.entries) || !board.entries.length) {
    throw new Error('Taula hutsik dago / El tablero está vacío.');
  }
  const matrix = new Map<string, ValidatedCrosswordCell>();
  const seen = new Set<string>();
  const rows = board.grid_rows;
  const cols = board.grid_cols;
  const adjacency = new Map<string, Set<string>>();

  for (const w of board.entries) {
    if (/\p{N}/u.test(w.original)) throw new Error('Zenbakidun erantzuna ezin da letra hutseko taulan erabili / La respuesta contiene números que el tablero no admite.');
    if (!isValidDefinitionClue(w, w.word, clueLang) || !String(w.source || '').trim() || seen.has(w.word) || !['H', 'V'].includes(w.dir)) {
      throw new Error('Erantzun errepikatua edo pista okerra.');
    }
    seen.add(w.word);
    adjacency.set(w.id, new Set());
    for (let i = 0; i < w.word.length; i++) {
      const r = w.r + (w.dir === 'V' ? i : 0);
      const c = w.c + (w.dir === 'H' ? i : 0);
      if (r < 0 || c < 0 || r >= rows || c >= cols) {
        throw new Error('Hitz bat taulatik kanpo dago.');
      }
      const key = `${r},${c}`;
      const prev = matrix.get(key);
      if (prev && (prev.letter !== w.word[i] || prev.dirs.has(w.dir))) {
        throw new Error('Gurutzaketa okerra.');
      }
      if (prev) {
        for (const id of prev.ids) {
          adjacency.get(id)?.add(w.id);
          adjacency.get(w.id)?.add(id);
        }
        prev.dirs.add(w.dir);
        prev.ids.push(w.id);
      } else {
        matrix.set(key, { letter: w.word[i], dirs: new Set([w.dir]), ids: [w.id] });
      }
    }
  }

  for (const w of board.entries) {
    const startCell = matrix.get(`${w.r},${w.c}`);
    if (startCell && !startCell.number) {
      startCell.number = w.number;
    }
  }

  const reached = new Set<string>();
  const stack = [board.entries[0].id];
  while (stack.length) {
    const id = stack.pop()!;
    if (reached.has(id)) continue;
    reached.add(id);
    for (const next of adjacency.get(id) || []) {
      stack.push(next);
    }
  }

  if (reached.size !== board.entries.length) {
    throw new Error('Gurutzegrama ez dago konektatuta.');
  }

  return matrix;
}

function lengthBand(length: number): number { return length <= 6 ? 0 : length <= 9 ? 1 : 2; }
function lengthShares(difficulty: GameConfig['difficulty']): readonly number[] {
  return difficulty === 'oinarrizkoa' ? [.60, .30, .10] : difficulty === 'aurreratua' ? [.15, .35, .50] : [.30, .45, .25];
}
function complexityDistance(w: CrosswordCandidate, difficulty: GameConfig['difficulty']): number {
  const target = difficulty === 'oinarrizkoa' ? 6 : difficulty === 'aurreratua' ? 12 : 9;
  return Math.abs(w.complexity - target);
}
/** Stratified candidate pool: prevent the first 100 entries from all sharing the preferred length. */
export function balancedCrosswordPool(candidates: CrosswordCandidate[], difficulty: GameConfig['difficulty'], rng: () => number, limit = 100): CrosswordCandidate[] {
  const byLength = new Map<number, CrosswordCandidate[]>();
  for (const w of shuffleDeterministic(candidates, rng).sort((a,b)=>complexityDistance(a,difficulty)-complexityDistance(b,difficulty))) {
    const group = byLength.get(w.word.length) || []; group.push(w); byLength.set(w.word.length,group);
  }
  const shares=lengthShares(difficulty), groups=[0,1,2].map(band=>[...byLength.entries()].filter(([length])=>lengthBand(length)===band).map(([,words])=>words));
  const result: CrosswordCandidate[]=[];
  const counts=[0,0,0];
  while(result.length<limit){
    const available=groups.map((lists,i)=>({i,score:shares[i]*(result.length+1)-counts[i],lists:lists.filter(l=>l.length)})).filter(g=>g.lists.length).sort((a,b)=>b.score-a.score);
    if(!available.length)break;
    const {i,lists}=available[0]; const chosen=lists[counts[i]%lists.length]; result.push(chosen.shift()!); counts[i]++;
  }
  return result;
}

export function generateCrosswordGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries: eligibleEntries, provisionalCodes } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const target = Math.max(4, Math.min(18, Math.floor(Number(config.wordCount) || 10)));
  const size =
    config.difficulty === 'oinarrizkoa' ? 17 : config.difficulty === 'aurreratua' ? 23 : 21;

  const rng = createSeededRng(config.seed);
  const difficultyOrdered = sortByDifficulty(eligibleEntries, config.difficulty, rng);

  const candidates = uniqueCrosswordCandidates(difficultyOrdered,config);

  if (candidates.length < target) {
    throw new Error(
      `Ez dago nahikoa hitz egoki: ${candidates.length} erabilgarri, ${target} behar dira. Gehitu espezialitate gehiago edo murriztu hitz kopurua.`
    );
  }

  type Trial={placed:PlacedWord[];cells:Map<string,PlacedCell>};
  const quality=(trial:Trial)=>{
    const crosses=trial.placed.reduce((sum,w)=>sum+w.word.length,0)-trial.cells.size;
    const points=[...trial.cells.keys()].map(k=>k.split(',').map(Number));
    if(!points.length)return -Infinity;
    const rs=points.map(p=>p[0]),cs=points.map(p=>p[1]);
    const height=Math.max(...rs)-Math.min(...rs)+1,width=Math.max(...cs)-Math.min(...cs)+1;
    const lengths = new Set(trial.placed.map(w => w.word.length)).size;
    const bands = new Set(trial.placed.map(w => lengthBand(w.word.length))).size;
    const rank = trial.placed.reduce((n,w)=>n+complexityDistance(w,config.difficulty),0)/Math.max(1,trial.placed.length);
    return crosses*100+100*trial.cells.size/(height*width)-0.25*(height+width)+lengths*35+bands*45-rank*12;
  };
  let best:Trial|null=null;
  for (let attempt = 0; attempt < 24; attempt++) {
    const ordered=balancedCrosswordPool(candidates,config.difficulty,rng);
    const trial=constructCrossword(ordered,target,size,rng,config.difficulty);
    if(!best||trial.placed.length>best.placed.length||(trial.placed.length===best.placed.length&&quality(trial)>quality(best)))best=trial;
    if(best.placed.length===target&&attempt>=3&&new Set(best.placed.map(w=>w.word.length)).size>=Math.min(4,new Set(candidates.map(w=>w.word.length)).size))break;
  }

  if (!best || best.placed.length !== target) {
    throw new Error(
      `Ezin izan da ${target} hitzeko taula konektatua osatu (gehienez ${best?.placed.length || 0}). Aukeratu gai zabalagoa edo hitz gutxiago.`
    );
  }

  const coordinates = [...best.cells.keys()].map((x) => x.split(',').map(Number));
  const minRow = Math.min(...coordinates.map((x) => x[0]));
  const minCol = Math.min(...coordinates.map((x) => x[1]));
  const maxRow = Math.max(...coordinates.map((x) => x[0]));
  const maxCol = Math.max(...coordinates.map((x) => x[1]));

  const normalizedEntries = best.placed.map((w) => ({
    ...w,
    r: w.r - minRow,
    c: w.c - minCol,
    number: 0,
  }));

  const starts = [...new Set(normalizedEntries.map((w) => `${w.r},${w.c}`))].sort((a, b) => {
    const [ar, ac] = a.split(',').map(Number);
    const [br, bc] = b.split(',').map(Number);
    return ar - br || ac - bc;
  });

  const numberMap = new Map(starts.map((x, i) => [x, i + 1]));
  const boardEntries: CrosswordEntry[] = normalizedEntries.map((w) => ({
    id: w.id,
    word: w.word,
    original: w.original,
    clue: w.clue,
    definition_eu: w.definition_eu,
    translation_es: w.translation_es,
    explanation: w.explanation,
    source: w.source,
    editorial_state: w.editorial_state,
    category_general: w.category_general,
    r: w.r,
    c: w.c,
    dir: w.dir,
    number: numberMap.get(`${w.r},${w.c}`) || 1,
  }));

  const board: CrosswordBoard = {
    kind: 'gurutzegrama',
    clueLang: config.clueLang,
    grid_rows: maxRow - minRow + 1,
    grid_cols: maxCol - minCol + 1,
    entries: boardEntries,
  };

  validateCrosswordBoard(board);

  const solutions: Record<string, string> = {};
  for (const e of boardEntries) {
    solutions[e.id] = e.word;
  }

  const now = new Date().toISOString();
  const hasUnapproved = boardEntries.some((e) => e.editorial_state !== 'approved');

  return {
    id: `GUR-${shortHash(config.seed + '-' + target + '-' + config.title)}`,
    gameType: 'gurutzegrama',
    seed: config.seed,
    engineVersion: CROSSWORD_ENGINE_VERSION,
    title: config.title.trim() || 'Osasun Gurutzegrama',
    instructions_eu:
      'Osatu hitz gurutzatuak definizioen laguntzaz. Gelaxka bakoitzean letra bat idatzi.',
    instructions_es:
      'Completa el crucigrama ayudándote de las pistas. Escribe una letra por casilla.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: boardEntries.map((e) => {
      const src = eligibleEntries.find((x) => x.code === e.id);
      return {
        code: e.id,
        lemma_eu: e.original,
        meaning_es: src?.meaning_es || '',
        editorial_state: e.editorial_state,
        source: e.source,
        provisional: provisionalCodes.has(e.id),
        editorial_notes: src?.editorial_notes,
      };
    }),
    clues: boardEntries
      .slice()
      .sort((a, b) => (a.dir === b.dir ? a.number - b.number : a.dir === 'H' ? -1 : 1))
      .map((e) => ({
        id: e.id,
        label: `${e.number}${e.dir === 'H' ? 'H' : 'V'}`,
        clue: e.clue,
        definition_eu: e.definition_eu,
        translation_es: e.translation_es,
        answer: e.word,
        original: e.original,
        explanation: e.explanation,
        sourceCode: e.id,
        source: e.source,
        meta: { dir: e.dir, number: e.number, length: e.word.length },
      })),
    board,
    solutions,
    explanations: boardEntries.map((e) => ({
      code: e.id,
      term: e.original,
      text: e.explanation,
      source: e.source,
    })),
    editorialState: hasUnapproved ? 'pending' : 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config },
  };
}

export function validateCrosswordGame(game: GameInstance): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (game.board.kind !== 'gurutzegrama') {
    return { valid: false, errors: ['Board kind mismatch.'], warnings };
  }
  try {
    const matrix = validateCrosswordBoard(game.board, game.clueLang);
    const hasIntersection = [...matrix.values()].some((c) => c.ids.length >= 2);
    if (!hasIntersection && game.board.entries.length > 1) {
      errors.push('No hay intersecciones válidas entre palabras.');
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Error estructural en crucigrama.');
  }
  const entries = game.board.entries;
  if (new Set(entries.map(entry => entry.id)).size !== entries.length ||
      game.clues.length !== entries.length || game.sourceTerms.length !== entries.length) {
    errors.push('Pistak eta taulako hitzak ez datoz bat / Las pistas y las palabras del tablero no coinciden.');
  }
  for (const entry of entries) {
    const clue = game.clues.find(item => item.id === entry.id);
    const term = game.sourceTerms.find(item => item.code === entry.id);
    if (!clue || !term || normalizeAnswer(clue.answer) !== entry.word ||
        clue.clue !== entry.clue ||
        normalizeAnswer(term.lemma_eu) !== entry.word || normalizeAnswer(entry.original) !== entry.word ||
        game.solutions[entry.id] !== entry.word ||
        (clue.meta?.length !== undefined && clue.meta.length !== entry.word.length) ||
        (clue.meta?.number !== undefined && clue.meta.number !== entry.number) ||
        (clue.meta?.dir !== undefined && clue.meta.dir !== entry.dir)) {
      errors.push(`Pista eta laukiak ez datoz bat / Pista y casillas incoherentes: ${entry.number}.`);
    }
  }
  if (game.sourceTerms.some((t) => t.provisional)) {
    warnings.push('Termino batzuek proposatutako espezialitate-sailkapena dute (berrikusi).');
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function gradeCrosswordGame(
  game: GameInstance,
  answers: Record<string, string>
): GradeResult {
  if (game.board.kind !== 'gurutzegrama') {
    return { total: 0, correct: 0, scorePct: 0, itemResults: {} };
  }
  const itemResults: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  let correct = 0;
  for (const entry of game.board.entries) {
    const given = normalizeAnswer(answers[entry.id] || '');
    if (!given) {
      itemResults[entry.id] = 'empty';
    } else if (given === entry.word) {
      itemResults[entry.id] = 'correct';
      correct++;
    } else {
      itemResults[entry.id] = 'wrong';
    }
  }
  const total = game.board.entries.length;
  return {
    total,
    correct,
    scorePct: total ? Math.round((correct / total) * 100) : 0,
    itemResults,
  };
}
