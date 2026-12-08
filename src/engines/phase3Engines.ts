import { lexicalForms, lexicalMatch } from '../data/gameLexicon';
import type {
  AditzZirkuituaBoard,
  ConstellationEdge,
  ConstellationNode,
  CorpusSnapshot,
  DossierTask,
  GameConfig,
  GameInstance,
  GradeResult,
  HexahitzBoard,
  HexahitzCell,
  HitzizarrakBoard,
  HitzlabirintoaBoard,
  HitzsudokuaBoard,
  MazeCell,
  MetroLine,
  MetroStation,
  OsasunEntry,
  OsasunEspedienteaBoard,
  OsasunmetroBoard,
  OsasunRoskoaBoard,
  RoscoSlot,
  SudokuCell,
  SudokuConcept,
  ValidationReport,
  VerbCircuitPair,
} from '../types/osasun';
import {
  BROAD_SPECIALTY_GROUPS,
  filterEligibleEntries,
  formatEntryProvenance,
  getValidItems,
  rootSpecialtyCode,
} from '../data/oposikAdapter';
import {
  createSeededRng,
  buildClueFields,
  hasUsableDefinition,
  isValidDefinitionClue,
  normalizeAnswer,
  normalizePhrase,
  shortHash,
  shuffleDeterministic,
  sortByDifficulty,
} from './prng';

export const PHASE3_ENGINE_VERSION = '2.0.0';

/* ============================================================================
 * 03. HEXAHITZ — Panales lingüísticos (Adaptive outer honeycomb, zero fillers)
 * ========================================================================== */
export function generateHexahitzGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes, entrySpecialtiesMap } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const maxPetals = Math.max(4, Math.min(6, Math.floor(Number(config.wordCount) || 6)));
  const rng = createSeededRng(config.seed);

  const singleEntries = entries.filter(
    (e) => hasUsableDefinition(e, config.clueLang, config.difficulty) && !e.lemma_eu.includes(' ') && /^[A-Z]{4,14}$/.test(normalizeAnswer(e.lemma_eu))
  );

  // Group by specialty so outer cells are genuinely linked to the central clinical area
  const spMap = new Map<string, OsasunEntry[]>();
  for (const e of singleEntries) {
    const roots = Array.from(new Set((entrySpecialtiesMap.get(e.code) || []).map(rootSpecialtyCode)));
    for (const r of roots) {
      const list = spMap.get(r) || [];
      list.push(e);
      spMap.set(r, list);
    }
  }

  const eligibleHubs = Array.from(spMap.entries()).filter(([, list]) => list.length >= 4);
  if (!eligibleHubs.length) {
    throw new Error('Ez dago gutxienez 4 termino dokumentatu dituen espezialitaterik Hexahitz osatzeko.');
  }

  const [hubCode, hubEntries] = shuffleDeterministic(eligibleHubs, rng)[0];
  const spMeta = corpus.specialties.find((s) => s.code === hubCode);
  const ordered = sortByDifficulty(hubEntries, config.difficulty, rng);
  // Adapt honeycomb size strictly to real available terms (never invent fillers)
  const petalEntries = ordered.slice(0, Math.min(maxPetals, ordered.length));

  const petals: HexahitzCell[] = petalEntries.map((e, i) => ({
    index: i + 1,
    code: e.code,
    answer: normalizeAnswer(e.lemma_eu),
    original: e.lemma_eu,
    ...buildClueFields(e, config.clueLang, config.difficulty),
    relation_eu: e.category_general || 'arlo klinikoa',
    relation_es: e.meaning_es,
    meaning_es: e.meaning_es,
    source: formatEntryProvenance(e),
  }));

  const board: HexahitzBoard = {
    kind: 'hexahitz',
    centerLabel_eu: spMeta?.name_eu || hubCode.replace(/_/g, ' '),
    centerLabel_es: spMeta?.name_es || hubCode.replace(/_/g, ' '),
    centerCode: hubCode,
    petals,
  };

  const solutions: Record<string, string> = {};
  petals.forEach((p) => {
    solutions[p.code] = p.answer;
  });

  const now = new Date().toISOString();
  return {
    id: `HEX-${shortHash(config.seed + '-' + hubCode)}`,
    gameType: 'hexahitz',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || `Hexahitz · ${board.centerLabel_eu}`,
    instructions_eu:
      'Osatu erdiko arlo sanitarioaren inguruko gelaxka hexagonalak pisten laguntzaz. Panalaren tamaina benetako erlazio kopurura egokitzen da.',
    instructions_es:
      'Completa las celdas hexagonales alrededor del ámbito central siguiendo las pistas. El tamaño del panal se adapta a las relaciones reales disponibles.',
    specialties: [hubCode],
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: petalEntries.map((e) => ({
      code: e.code,
      lemma_eu: e.lemma_eu,
      meaning_es: e.meaning_es,
      editorial_state: String(e.editorial_state),
      source: formatEntryProvenance(e),
      provisional: provisionalCodes.has(e.code),
    })),
    clues: petals.map((p) => ({
      id: p.code,
      label: `H${p.index}`,
      clue: p.clue,
      definition_eu: p.definition_eu,
      translation_es: p.translation_es,
      answer: p.answer,
      original: p.original,
      explanation: `${p.original} (${p.meaning_es})`,
      sourceCode: p.code,
      source: p.source,
    })),
    board,
    solutions,
    explanations: petals.map((p) => ({
      code: p.code,
      term: `H${p.index}. ${p.original} (${p.meaning_es})`,
      text: p.clue,
      source: p.source,
    })),
    editorialState: petalEntries.some((e) => e.editorial_state !== 'approved') ? 'pending' : 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: petals.length },
  };
}

/* ============================================================================
 * 04. OSASUNMETRO — Metro sanitario (B&W-safe line styles + justified interchanges)
 * ========================================================================== */
export function generateOsasunmetroGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes, entrySpecialtiesMap } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const rng = createSeededRng(config.seed);
  const singleEntries = entries.filter(
    (e) => hasUsableDefinition(e, config.clueLang, config.difficulty) && !e.lemma_eu.includes(' ') && /^[A-Z]{4,14}$/.test(normalizeAnswer(e.lemma_eu))
  );

  // Build buckets per broad group or specialty and find genuine shared interchange entries
  const lineSpecs: { strokeStyle: MetroLine['strokeStyle']; markerShape: MetroLine['markerShape']; code: string }[] = [
    { code: 'L1', strokeStyle: 'solid', markerShape: 'circle' },
    { code: 'L2', strokeStyle: 'dashed', markerShape: 'square' },
    { code: 'L3', strokeStyle: 'dotted', markerShape: 'diamond' },
  ];

  const spBuckets = new Map<string, OsasunEntry[]>();
  for (const e of singleEntries) {
    const roots = Array.from(new Set((entrySpecialtiesMap.get(e.code) || []).map(rootSpecialtyCode)));
    for (const r of roots) {
      const list = spBuckets.get(r) || [];
      list.push(e);
      spBuckets.set(r, list);
    }
  }

  // Find a pair of specialties that share at least one documented bridge entry
  const spKeys = shuffleDeterministic(
    Array.from(spBuckets.keys()).filter((k) => (spBuckets.get(k)?.length || 0) >= 4),
    rng
  );

  let chosenSpCodes: string[] = [];
  let bridgeEntry: OsasunEntry | null = null;

  for (let i = 0; i < spKeys.length && !bridgeEntry; i++) {
    for (let j = i + 1; j < spKeys.length && !bridgeEntry; j++) {
      const listA = spBuckets.get(spKeys[i]) || [];
      const setB = new Set((spBuckets.get(spKeys[j]) || []).map((x) => x.code));
      const shared = listA.find((x) => setB.has(x.code));
      if (shared) {
        chosenSpCodes = [spKeys[i], spKeys[j]];
        bridgeEntry = shared;
      }
    }
  }

  // Fallback: pick 2 or 3 specialties and link via a documented category_general bridge
  if (chosenSpCodes.length < 2) {
    if (spKeys.length < 2) {
      throw new Error('Osasunmetro sortzeko gutxienez 2 espezialitate (4+ hitzekin) behar dira.');
    }
    chosenSpCodes = spKeys.slice(0, 2);
  }
  const desiredLines = config.wordCount >= 11 && spKeys.length >= 3 ? 3 : 2;
  if (desiredLines === 3) {
    const third = spKeys.find((k) => !chosenSpCodes.includes(k));
    if (third) chosenSpCodes.push(third);
  }

  const stations: MetroStation[] = [];
  const lines: MetroLine[] = [];
  const usedCodes = new Set<string>();
  const blankRatio =
    config.difficulty === 'oinarrizkoa' ? 0.45 : config.difficulty === 'aurreratua' ? 0.75 : 0.6;

  // Place bridge interchange at center (x=50, y=50) if available
  let bridgeStationId: string | null = null;
  if (bridgeEntry) {
    usedCodes.add(bridgeEntry.code);
    bridgeStationId = bridgeEntry.code;
    const sp0 = corpus.specialties.find((s) => s.code === chosenSpCodes[0])?.name_eu || chosenSpCodes[0];
    const sp1 = corpus.specialties.find((s) => s.code === chosenSpCodes[1])?.name_eu || chosenSpCodes[1];
    stations.push({
      id: bridgeEntry.code,
      code: bridgeEntry.code,
      lemma_eu: bridgeEntry.lemma_eu,
      meaning_es: bridgeEntry.meaning_es,
      ...buildClueFields(bridgeEntry, config.clueLang, config.difficulty),
      isBlank: true,
      isInterchange: true,
      justification: `Lotune justifikatua: «${bridgeEntry.lemma_eu}» bi arloetan dokumentatuta dago (${sp0} ↔ ${sp1}).`,
      lineIds: [lineSpecs[0].code, lineSpecs[1].code],
      x: 50,
      y: 50,
    });
  }

  const yCoords = chosenSpCodes.length === 2 ? [30, 72] : [22, 50, 78];

  chosenSpCodes.forEach((spCode, lineIdx) => {
    const spec = lineSpecs[lineIdx];
    const meta = corpus.specialties.find((s) => s.code === spCode);
    const pool = sortByDifficulty(
      (spBuckets.get(spCode) || []).filter((e) => !usedCodes.has(e.code)),
      config.difficulty,
      rng
    );

    const perLine = bridgeStationId && lineIdx < 2 ? 3 : 4;
    const picked = pool.slice(0, perLine);
    const stationIds: string[] = [];

    const totalSlots = bridgeStationId && lineIdx < 2 ? perLine + 1 : perLine;
    const bridgeSlotIdx = Math.floor(totalSlots / 2);

    let pIdx = 0;
    for (let slot = 0; slot < totalSlots; slot++) {
      if (bridgeStationId && lineIdx < 2 && slot === bridgeSlotIdx) {
        stationIds.push(bridgeStationId);
        continue;
      }
      const entry = picked[pIdx++];
      if (!entry) continue;
      usedCodes.add(entry.code);
      const x = Math.round(14 + (slot / Math.max(1, totalSlots - 1)) * 72);
      const y = yCoords[lineIdx];
      // Keep first station of each line visible as an orientation anchor
      const isBlank = slot !== 0 && (slot % 2 === 1 || rng() < blankRatio);
      stations.push({
        id: entry.code,
        code: entry.code,
        lemma_eu: entry.lemma_eu,
        meaning_es: entry.meaning_es,
        ...buildClueFields(entry, config.clueLang, config.difficulty),
        isBlank,
        isInterchange: false,
        lineIds: [spec.code],
        x,
        y,
      });
      stationIds.push(entry.code);
    }

    lines.push({
      id: spec.code,
      code: spec.code,
      name_eu: meta?.name_eu || spCode.replace(/_/g, ' '),
      name_es: meta?.name_es || spCode.replace(/_/g, ' '),
      strokeStyle: spec.strokeStyle,
      markerShape: spec.markerShape,
      stationIds,
    });
  });

  // Ensure at least 3 blanks exist
  const blanks = stations.filter((s) => s.isBlank);
  if (blanks.length < 3) {
    for (const s of stations) {
      if (!s.isBlank) {
        s.isBlank = true;
        if (stations.filter((x) => x.isBlank).length >= 3) break;
      }
    }
  }

  const board: OsasunmetroBoard = {
    kind: 'osasunmetro',
    lines,
    stations,
  };

  const blankStations = stations.filter((s) => s.isBlank);
  const solutions: Record<string, string> = {};
  blankStations.forEach((s) => {
    solutions[s.code] = normalizeAnswer(s.lemma_eu);
  });

  const now = new Date().toISOString();
  return {
    id: `MTR-${shortHash(config.seed + '-' + chosenSpCodes.join(','))}`,
    gameType: 'osasunmetro',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || 'Osasunmetro · Espezialitateen Sarea',
    instructions_eu:
      'Osatu falta diren geltokiak linearen espezialitatea eta pistak kontuan hartuta. Linea bakoitza trazu eta ikur bereiziarekin identifikatzen da (zuri-beltzean ere argi).',
    instructions_es:
      'Completa las estaciones en blanco según la especialidad de cada línea y sus pistas. Cada línea usa un trazo y símbolo distinto apto para blanco y negro.',
    specialties: chosenSpCodes,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: stations.map((s) => {
      const e = singleEntries.find((x) => x.code === s.code);
      return {
        code: s.code,
        lemma_eu: s.lemma_eu,
        meaning_es: s.meaning_es,
        editorial_state: String(e?.editorial_state || 'pending'),
        source: e ? formatEntryProvenance(e) : s.code,
        provisional: provisionalCodes.has(s.code),
      };
    }),
    clues: blankStations.map((s, idx) => ({
      id: s.code,
      label: `${s.lineIds.join('+')} · #${idx + 1}`,
      clue: s.clue,
      definition_eu: s.definition_eu,
      translation_es: s.translation_es,
      answer: normalizeAnswer(s.lemma_eu),
      original: s.lemma_eu,
      explanation: s.justification || `${s.lemma_eu} (${s.meaning_es})`,
      sourceCode: s.code,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entries · ${s.code}`,
      meta: { isInterchange: s.isInterchange },
    })),
    board,
    solutions,
    explanations: stations.map((s) => ({
      code: s.code,
      term: `${s.lineIds.join('/')} · ${s.lemma_eu} (${s.meaning_es})`,
      text: s.justification || s.clue,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entries · ${s.code}`,
    })),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: stations.length },
  };
}

/* ============================================================================
 * 06. HITZSUDOKUA — Sudoku bilingüe 4×4 (Verified unique solution via solver)
 * ========================================================================== */
export function countSudoku4x4Solutions(grid: number[][], limit = 2): number {
  let count = 0;

  function isValid(r: number, c: number, val: number): boolean {
    for (let i = 0; i < 4; i++) {
      if (grid[r][i] === val || grid[i][c] === val) return false;
    }
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 2) * 2;
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        if (grid[br + dr][bc + dc] === val) return false;
      }
    }
    return true;
  }

  function backtrack(idx: number) {
    if (count >= limit) return;
    if (idx === 16) {
      count++;
      return;
    }
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    if (grid[r][c] !== 0) {
      backtrack(idx + 1);
      return;
    }
    for (let val = 1; val <= 4; val++) {
      if (isValid(r, c, val)) {
        grid[r][c] = val;
        backtrack(idx + 1);
        grid[r][c] = 0;
      }
    }
  }

  backtrack(0);
  return count;
}

export function generateSudokuGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const rng = createSeededRng(config.seed);

  // Pick 4 unambiguous bilingual concepts with distinct EU & ES labels
  const clean = entries.filter(
    (e) =>
      !e.lemma_eu.includes(' ') &&
      e.lemma_eu.length <= 12 &&
      Boolean(e.meaning_es) &&
      e.meaning_es.length <= 16 &&
      !e.meaning_es.includes('/')
  );

  const ordered = sortByDifficulty(clean, config.difficulty, rng);
  const picked: OsasunEntry[] = [];
  const usedEu = new Set<string>();
  const usedEs = new Set<string>();

  for (const e of ordered) {
    const eu = normalizeAnswer(e.lemma_eu);
    const es = normalizeAnswer(e.meaning_es);
    if (usedEu.has(eu) || usedEs.has(es)) continue;
    usedEu.add(eu);
    usedEs.add(es);
    picked.push(e);
    if (picked.length === 4) break;
  }

  if (picked.length < 4) {
    throw new Error('Hitzsudokua (4×4) sortzeko 4 kontzeptu elebidun argi behar dira.');
  }

  const concepts: SudokuConcept[] = picked.map((e, idx) => ({
    symbol: idx + 1,
    code: e.code,
    lemma_eu: e.lemma_eu,
    meaning_es: e.meaning_es,
    shortLabel_eu: e.lemma_eu,
    shortLabel_es: e.meaning_es,
  }));

  // Generate valid solved 4x4 Sudoku by permuting a canonical solution
  const perm = shuffleDeterministic([1, 2, 3, 4], rng);
  const base = [
    [perm[0], perm[1], perm[2], perm[3]],
    [perm[2], perm[3], perm[0], perm[1]],
    [perm[1], perm[0], perm[3], perm[2]],
    [perm[3], perm[2], perm[1], perm[0]],
  ];

  // Randomly swap rows within bands and cols within stacks
  if (rng() > 0.5) [base[0], base[1]] = [base[1], base[0]];
  if (rng() > 0.5) [base[2], base[3]] = [base[3], base[2]];
  if (rng() > 0.5) {
    for (let r = 0; r < 4; r++) [base[r][0], base[r][1]] = [base[r][1], base[r][0]];
  }
  if (rng() > 0.5) {
    for (let r = 0; r < 4; r++) [base[r][2], base[r][3]] = [base[r][3], base[r][2]];
  }

  const targetGivens =
    config.difficulty === 'oinarrizkoa' ? 8 : config.difficulty === 'aurreratua' ? 5 : 6;
  const puzzle = base.map((row) => row.slice());
  const positions = shuffleDeterministic(
    Array.from({ length: 16 }, (_, i) => [Math.floor(i / 4), i % 4] as [number, number]),
    rng
  );

  let remainingGivens = 16;
  for (const [r, c] of positions) {
    if (remainingGivens <= targetGivens) break;
    const saved = puzzle[r][c];
    puzzle[r][c] = 0;
    const clone = puzzle.map((row) => row.slice());
    if (countSudoku4x4Solutions(clone, 2) === 1) {
      remainingGivens--;
    } else {
      puzzle[r][c] = saved;
    }
  }

  const finalVerify = countSudoku4x4Solutions(
    puzzle.map((row) => row.slice()),
    2
  );
  if (finalVerify !== 1) {
    throw new Error('Hitzsudokuaren soluzio bakarraren egiaztapenak huts egin du.');
  }

  const cells: SudokuCell[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      cells.push({
        r,
        c,
        solutionSymbol: base[r][c],
        given: puzzle[r][c] !== 0,
        displayLang: (r + c) % 2 === 0 ? 'eu' : 'es',
      });
    }
  }

  const board: HitzsudokuaBoard = {
    kind: 'hitzsudokua',
    size: 4,
    concepts,
    cells,
    uniqueSolutionVerified: true,
  };

  const solutions: Record<string, string> = {};
  for (const cell of cells) {
    if (!cell.given) {
      solutions[`${cell.r},${cell.c}`] = String(cell.solutionSymbol);
    }
  }

  const now = new Date().toISOString();
  return {
    id: `SDK-${shortHash(config.seed + '-' + picked.map((p) => p.code).join(','))}`,
    gameType: 'hitzsudokua',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || 'Hitzsudokua · 4×4 Sudoku Elebiduna',
    instructions_eu:
      'Bete 4×4 taula: errenkada, zutabe eta 2×2 bloke bakoitzean 4 kontzeptu sanitarioak behin agertu behar dira. Kontzeptu bera euskaraz edo gaztelaniaz ager daiteke.',
    instructions_es:
      'Completa el tablero 4×4: cada fila, columna y bloque 2×2 debe contener los 4 conceptos sanitarios una sola vez (aparecen alternados en euskera y castellano).',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: picked.map((e) => ({
      code: e.code,
      lemma_eu: e.lemma_eu,
      meaning_es: e.meaning_es,
      editorial_state: String(e.editorial_state),
      source: formatEntryProvenance(e),
      provisional: provisionalCodes.has(e.code),
    })),
    clues: concepts.map((c) => ({
      id: c.code,
      label: `[${c.symbol}]`,
      clue: `${c.lemma_eu} ↔ ${c.meaning_es}`,
      answer: String(c.symbol),
      original: c.lemma_eu,
      explanation: `Ikurra ${c.symbol}: ${c.lemma_eu} = ${c.meaning_es}`,
      sourceCode: c.code,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entries · ${c.code}`,
    })),
    board,
    solutions,
    explanations: concepts.map((c) => ({
      code: c.code,
      term: `[${c.symbol}] ${c.lemma_eu} = ${c.meaning_es}`,
      text: picked.find((p) => p.code === c.code)?.definition_eu || '',
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entries · ${c.code}`,
    })),
    editorialState: picked.some((e) => e.editorial_state !== 'approved') ? 'pending' : 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: 4 },
  };
}

/* ============================================================================
 * 08. ADITZ ZIRKUITUA — Circuito de verbos (Collocations from osasun_items)
 * ========================================================================== */
export function selectVerbCircuitItems(corpus: CorpusSnapshot, config: GameConfig) {
  const rng = createSeededRng(config.seed);
  const desired = Math.max(4, Math.min(8, Math.floor(Number(config.wordCount) || 6)));
  const collocations = getValidItems(corpus, config).filter(
    (it) => it.item_type === 'collocation' && String(it.verb_eu || '').trim() && String(it.complement_eu || '').trim()
  );
  const picked: typeof collocations = [];
  const usedVerbs = new Set<string>();
  const usedComplements = new Set<string>();
  for (const item of shuffleDeterministic(collocations, rng)) {
    const verb = normalizePhrase(item.verb_eu);
    const complement = normalizePhrase(item.complement_eu);
    if (usedVerbs.has(verb) || usedComplements.has(complement)) continue;
    usedVerbs.add(verb);
    usedComplements.add(complement);
    picked.push(item);
    if (picked.length >= desired) break;
  }
  return { collocations, picked };
}

export function generateVerbCircuitGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes } = filterEligibleEntries(corpus, config);
  const { collocations, picked } = selectVerbCircuitItems(corpus, config);
  if (picked.length < 4) {
    throw new Error('Ez dago gutxienez lau aditz eta osagarri dokumentatu eta argitaratu hautatutako iragazkiekin / No hay al menos cuatro pares de verbo y complemento publicados y documentados con estos filtros.');
  }
  const rng = createSeededRng(`${config.seed}-verb-bank`);

  // Compute all linguistically valid verbs from the corpus for each complement
  const pairs: VerbCircuitPair[] = picked.map((it) => {
    const compNorm = normalizePhrase(it.complement_eu);
    const acceptedVerbs = Array.from(
      new Set(
        collocations
          .filter((x) => normalizePhrase(x.complement_eu) === compNorm && x.verb_eu)
          .map((x) => x.verb_eu!.trim())
      )
    );
    return {
      id: it.id,
      itemId: it.id,
      entryCode: it.entry_code,
      verb_eu: it.verb_eu!.trim(),
      complement_eu: it.complement_eu!.trim(),
      complement_es: it.complement_es || it.text_es,
      full_eu: it.text_eu,
      full_es: it.text_es,
      example_eu: it.clinical_context || it.text_eu,
      example_es: it.text_es,
      acceptedVerbs,
    };
  });

  const verbs = shuffleDeterministic(
    Array.from(new Set(pairs.flatMap((p) => p.acceptedVerbs))),
    rng
  );

  const board: AditzZirkuituaBoard = {
    kind: 'aditz_zirkuitua',
    verbs,
    pairs,
  };

  const solutions: Record<string, string> = {};
  pairs.forEach((p) => {
    solutions[p.id] = p.verb_eu;
  });

  const now = new Date().toISOString();
  return {
    id: `ADZ-${shortHash(config.seed + '-' + pairs.map((p) => p.id).join(','))}`,
    gameType: 'aditz_zirkuitua',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || 'Aditz Zirkuitua · Kolokazio Profesionalak',
    instructions_eu:
      'Lotu ezkerreko osagarri kliniko bakoitza eskuineko aditz profesional egokiarekin. Soluzionarioan itzulpenak eta adibide osoak aurkituko dituzu.',
    instructions_es:
      'Conecta cada complemento clínico con el verbo profesional adecuado en euskera. El solucionario incluye traducciones y ejemplos completos.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: pairs.map((p) => ({
      code: p.entryCode,
      lemma_eu: p.full_eu,
      meaning_es: p.full_es,
      editorial_state: String(entries.find((entry) => entry.code === p.entryCode)?.editorial_state || 'pending'),
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_items · ${p.itemId}`,
      item_ids: [p.itemId],
      provisional: provisionalCodes.has(p.entryCode),
    })),
    clues: pairs.map((p, idx) => ({
      id: p.id,
      label: `${idx + 1}.`,
      clue:
        config.clueLang === 'es'
          ? `${p.complement_eu} (${p.complement_es})`
          : p.complement_eu,
      answer: p.verb_eu,
      original: p.full_eu,
      explanation: `${p.full_eu} = ${p.full_es}. Adibidea: ${p.example_eu}`,
      sourceCode: p.entryCode,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_items · ${p.itemId}`,
    })),
    board,
    solutions,
    explanations: pairs.map((p) => ({
      code: p.entryCode,
      term: `${p.full_eu} (${p.full_es})`,
      text: p.example_eu,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_items · ${p.itemId}`,
    })),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: pairs.length },
  };
}

/* ============================================================================
 * 09. HITZIZARRAK — Constelaciones sanitarias (Documented node-link clusters)
 * ========================================================================== */
export function generateConstellationsGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes, entrySpecialtiesMap } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const rng = createSeededRng(config.seed);
  const singleEntries = entries.filter((e) => !e.lemma_eu.includes(' '));

  // Build documented specialty clusters (2 clusters of 3-4 nodes each)
  const spBuckets = new Map<string, OsasunEntry[]>();
  for (const e of singleEntries) {
    const roots = Array.from(new Set((entrySpecialtiesMap.get(e.code) || []).map(rootSpecialtyCode)));
    if (roots.length === 1) {
      const list = spBuckets.get(roots[0]) || [];
      list.push(e);
      spBuckets.set(roots[0], list);
    }
  }

  const eligibleSp = shuffleDeterministic(
    Array.from(spBuckets.entries()).filter(([, list]) => list.length >= 3),
    rng
  );

  if (eligibleSp.length < 2) {
    throw new Error('Hitzizarrak sortzeko gutxienez bi espezialitate bereizi (3+ terminorekin) behar dira.');
  }

  const perCluster = config.wordCount >= 8 ? 4 : 3;
  const chosenSp = eligibleSp.slice(0, 2);
  const nodes: ConstellationNode[] = [];
  const edges: ConstellationEdge[] = [];
  const clusters: { id: string; title_eu: string; title_es: string }[] = [];

  // Precomputed clean non-overlapping coordinate slots on a 0..100 star chart
  const slots: [number, number][] = shuffleDeterministic(
    [
      [18, 22],
      [48, 16],
      [82, 24],
      [28, 52],
      [72, 48],
      [18, 80],
      [52, 82],
      [84, 78],
    ],
    rng
  );

  let slotIdx = 0;
  chosenSp.forEach(([spCode, list]) => {
    const meta = corpus.specialties.find((s) => s.code === spCode);
    const titleEu = meta?.name_eu || spCode;
    const titleEs = meta?.name_es || spCode;
    clusters.push({ id: spCode, title_eu: titleEu, title_es: titleEs });

    const picked = sortByDifficulty(list, config.difficulty, rng).slice(0, perCluster);
    const clusterNodes: ConstellationNode[] = picked.map((e) => {
      const [x, y] = slots[slotIdx++ % slots.length];
      return {
        id: e.code,
        code: e.code,
        label: e.lemma_eu,
        meaning_es: e.meaning_es,
        x,
        y,
        clusterId: spCode,
      };
    });
    nodes.push(...clusterNodes);

    // Connect chain within each cluster (documented shared specialty)
    for (let i = 0; i < clusterNodes.length - 1; i++) {
      const a = clusterNodes[i];
      const b = clusterNodes[i + 1];
      edges.push({
        id: [a.id, b.id].sort().join('--'),
        fromId: a.id,
        toId: b.id,
        justification_eu: `Bi terminoak «${titleEu}» espezialitatekoak dira.`,
        justification_es: `Ambos términos pertenecen a «${titleEs}».`,
        relationType: 'specialty',
      });
    }
  });

  const board: HitzizarrakBoard = {
    kind: 'hitzizarrak',
    nodes,
    edges,
    clusters,
  };

  const solutions: Record<string, string> = {};
  nodes.forEach((n) => {
    solutions[n.id] = n.clusterId;
  });

  const now = new Date().toISOString();
  return {
    id: `HIZ-${shortHash(config.seed + '-' + clusters.map((c) => c.id).join(','))}`,
    gameType: 'hitzizarrak',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || 'Hitzizarrak · Konstelazio Sanitarioak',
    instructions_eu: `Lotu espezialitate bereko terminoak ${clusters.length} konstelazio osatzeko: ${clusters.map((c) => c.title_eu).join(' eta ')}.`,
    instructions_es: `Conecta los términos de la misma especialidad para formar ${clusters.length} constelaciones: ${clusters.map((c) => c.title_es).join(' y ')}.`,
    specialties: clusters.map((c) => c.id),
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: nodes.map((n) => {
      const e = singleEntries.find((x) => x.code === n.code);
      return {
        code: n.code,
        lemma_eu: n.label,
        meaning_es: n.meaning_es,
        editorial_state: String(e?.editorial_state || 'pending'),
        source: e ? formatEntryProvenance(e) : n.code,
        provisional: provisionalCodes.has(n.code),
      };
    }),
    clues: clusters.map((c, idx) => ({
      id: c.id,
      label: `Konstelazioa ${idx + 1}`,
      clue: `${c.title_eu} / ${c.title_es}`,
      answer: nodes
        .filter((n) => n.clusterId === c.id)
        .map((n) => n.label)
        .join(', '),
      original: c.title_eu,
      explanation: `${c.title_eu}: ${nodes
        .filter((n) => n.clusterId === c.id)
        .map((n) => `${n.label} (${n.meaning_es})`)
        .join(', ')}`,
      sourceCode: c.id,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_specialties`,
    })),
    board,
    solutions,
    explanations: edges.map((ed) => {
      const a = nodes.find((n) => n.id === ed.fromId)!;
      const b = nodes.find((n) => n.id === ed.toId)!;
      return {
        code: ed.id,
        term: `${a.label} — ${b.label}`,
        text: `${ed.justification_eu} (${ed.justification_es})`,
        source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entry_specialties`,
      };
    }),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: nodes.length },
  };
}

/* ============================================================================
 * 10. HITZLABIRINTOA — Laberinto semántico (Verified unique shortest path)
 * ========================================================================== */
function findShortestPaths(
  grid: boolean[][],
  rows: number,
  cols: number
): { count: number; path: { r: number; c: number }[] } {
  const dist = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const ways = Array.from({ length: rows }, () => Array(cols).fill(0));
  const parent = new Map<string, [number, number]>();

  if (!grid[0][0] || !grid[rows - 1][cols - 1]) return { count: 0, path: [] };

  const queue: [number, number][] = [[0, 0]];
  dist[0][0] = 0;
  ways[0][0] = 1;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length) {
    const [r, c] = queue.shift()!;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || !grid[nr][nc]) continue;
      if (dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        ways[nr][nc] = ways[r][c];
        parent.set(`${nr},${nc}`, [r, c]);
        queue.push([nr, nc]);
      } else if (dist[nr][nc] === dist[r][c] + 1) {
        ways[nr][nc] += ways[r][c];
      }
    }
  }

  if (dist[rows - 1][cols - 1] === -1) return { count: 0, path: [] };

  const path: { r: number; c: number }[] = [];
  let cur: [number, number] | undefined = [rows - 1, cols - 1];
  while (cur) {
    path.push({ r: cur[0], c: cur[1] });
    if (cur[0] === 0 && cur[1] === 0) break;
    cur = parent.get(`${cur[0]},${cur[1]}`);
  }
  path.reverse();
  return { count: ways[rows - 1][cols - 1], path };
}

export function generateMazeGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes, entrySpecialtiesMap } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const rows = config.wordCount >= 25 ? 5 : 4;
  const cols = rows;
  const pathLenNeeded = rows + cols - 1; // monotonic path length (7 for 4x4, 9 for 5x5)
  const rng = createSeededRng(config.seed);

  const singleEntries = entries.filter((e) => !e.lemma_eu.includes(' ') && e.lemma_eu.length <= 13);

  // Pick a broad group with at least pathLenNeeded matching terms and enough distractors
  const candidates = shuffleDeterministic(BROAD_SPECIALTY_GROUPS, rng)
    .map((g) => {
      const matching = singleEntries.filter((e) =>
        (entrySpecialtiesMap.get(e.code) || []).some((sp) => g.roots.includes(rootSpecialtyCode(sp)))
      );
      const distractors = singleEntries.filter(
        (e) =>
          !(entrySpecialtiesMap.get(e.code) || []).some((sp) => g.roots.includes(rootSpecialtyCode(sp)))
      );
      return { group: g, matching, distractors };
    })
    .filter((x) => x.matching.length >= pathLenNeeded && x.distractors.length >= rows * cols - pathLenNeeded);

  if (!candidates.length) {
    throw new Error(
      `Ez dago nahikoa termino ${rows}×${cols} labirinto semantikoa osatzeko. Hautatu espezialitate gehiago.`
    );
  }

  const chosen = candidates[0];

  // Carve a deterministic monotonic path from (0,0) to (rows-1, cols-1)
  const moves = shuffleDeterministic(
    [...Array(rows - 1).fill('D'), ...Array(cols - 1).fill('R')] as ('D' | 'R')[],
    rng
  );
  const pathCoords: { r: number; c: number }[] = [{ r: 0, c: 0 }];
  let cr = 0;
  let cc = 0;
  for (const m of moves) {
    if (m === 'D') cr++;
    else cc++;
    pathCoords.push({ r: cr, c: cc });
  }

  const pathSet = new Set(pathCoords.map((p) => `${p.r},${p.c}`));
  const boolGrid = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => pathSet.has(`${r},${c}`))
  );

  // Verify unique shortest path (a single non-branching corridor guarantees uniqueness!)
  const verified = findShortestPaths(boolGrid, rows, cols);
  if (verified.count !== 1 || verified.path.length !== pathCoords.length) {
    throw new Error('Labirintoaren ibilbide bakarraren egiaztapenak huts egin du.');
  }

  const pathEntries = sortByDifficulty(chosen.matching, config.difficulty, rng).slice(0, pathCoords.length);
  const distractorEntries = shuffleDeterministic(chosen.distractors, rng).slice(
    0,
    rows * cols - pathCoords.length
  );

  const cells: MazeCell[] = [];
  let pIdx = 0;
  let dIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const onPath = pathSet.has(`${r},${c}`);
      const entry = onPath ? pathEntries[pIdx++] : distractorEntries[dIdx++];
      cells.push({
        r,
        c,
        code: entry.code,
        lemma_eu: entry.lemma_eu,
        meaning_es: entry.meaning_es,
        matchesRule: onPath,
        isStart: r === 0 && c === 0,
        isGoal: r === rows - 1 && c === cols - 1,
        inSolutionPath: onPath,
      });
    }
  }

  const board: HitzlabirintoaBoard = {
    kind: 'hitzlabirintoa',
    rows,
    cols,
    rule_eu: `Zeharkatu «${chosen.group.label_eu}» arloko terminoak soilik (${chosen.group.description_eu}).`,
    rule_es: `Avanza únicamente por términos del ámbito «${chosen.group.label_es}» (${chosen.group.description_es}).`,
    targetSpecialtyCode: chosen.group.id,
    cells,
    solutionPath: verified.path,
    uniqueShortestPath: true,
  };

  const solutions: Record<string, string> = {};
  for (const p of verified.path) {
    solutions[`${p.r},${p.c}`] = '1';
  }

  const now = new Date().toISOString();
  return {
    id: `LAB-${shortHash(config.seed + '-' + chosen.group.id + '-' + rows)}`,
    gameType: 'hitzlabirintoa',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || `Hitzlabirintoa · ${chosen.group.label_eu}`,
    instructions_eu: `Bilatu IRTEERATIK (goi-ezker) HELMUGARA (behe-eskuin) doan ibilbide bakarra (mugimendu horizontal edo bertikalak). ${board.rule_eu}`,
    instructions_es: `Encuentra el único recorrido desde SALIDA (arriba izquierda) hasta META (abajo derecha) en pasos ortogonales. ${board.rule_es}`,
    specialties: [chosen.group.id],
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: cells.map((cell) => {
      const e = singleEntries.find((x) => x.code === cell.code);
      return {
        code: cell.code,
        lemma_eu: cell.lemma_eu,
        meaning_es: cell.meaning_es,
        editorial_state: String(e?.editorial_state || 'pending'),
        source: e ? formatEntryProvenance(e) : cell.code,
        provisional: provisionalCodes.has(cell.code),
      };
    }),
    clues: [
      {
        id: 'RULE',
        label: 'Araua',
        clue: `${board.rule_eu} / ${board.rule_es}`,
        answer: verified.path
          .map((p) => cells.find((x) => x.r === p.r && x.c === p.c)?.lemma_eu || '')
          .join(' → '),
        original: chosen.group.label_eu,
        explanation: `${verified.path.length} urratseko ibilbide bakarra.`,
        sourceCode: chosen.group.id,
        source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entry_specialties`,
      },
    ],
    board,
    solutions,
    explanations: verified.path.map((p, idx) => {
      const cell = cells.find((x) => x.r === p.r && x.c === p.c)!;
      return {
        code: cell.code,
        term: `${idx + 1}. (${p.r + 1},${p.c + 1}) ${cell.lemma_eu}`,
        text: `${cell.meaning_es} — ${chosen.group.label_eu}`,
        source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_entries · ${cell.code}`,
      };
    }),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: rows * cols },
  };
}

/* ============================================================================
 * 11. OSASUN ROSKOA — Rosco sanitario (Only real backed letters, explicit rule)
 * ========================================================================== */
const BASQUE_ROSCO_ALPHABET = [
  'A', 'B', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'X', 'Z',
];

export function generateRoscoGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries, provisionalCodes } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });

  const maxLetters = Math.max(6, Math.min(21, Math.floor(Number(config.wordCount) || 12)));
  const rng = createSeededRng(config.seed);

  const validEntries = sortByDifficulty(
    entries.filter((e) => {
      const norm = normalizeAnswer(e.lemma_eu);
      return (
        !e.lemma_eu.includes(' ') &&
        /^[A-Z]{4,14}$/.test(norm) &&
        hasUsableDefinition(e, config.clueLang, config.difficulty) &&
        !normalizeAnswer(e.definition_eu).includes(norm)
      );
    }),
    config.difficulty,
    rng
  );

  const slots: RoscoSlot[] = [];
  const usedCodes = new Set<string>();

  for (const letter of BASQUE_ROSCO_ALPHABET) {
    if (slots.length >= maxLetters) break;

    // Prefer "starts with letter", otherwise "contains letter" — NEVER force a letter with no candidate
    let match = validEntries.find(
      (e) => !usedCodes.has(e.code) && normalizeAnswer(e.lemma_eu).startsWith(letter)
    );
    let rule: 'starts' | 'contains' = 'starts';

    if (!match) {
      match = validEntries.find(
        (e) => !usedCodes.has(e.code) && normalizeAnswer(e.lemma_eu).includes(letter)
      );
      rule = 'contains';
    }

    if (match) {
      usedCodes.add(match.code);
      slots.push({
        letter,
        rule,
        code: match.code,
        answer: normalizeAnswer(match.lemma_eu),
        acceptedForms: [...new Set([normalizeAnswer(match.lemma_eu), ...lexicalForms(match)])].filter(form => rule === 'starts' ? normalizeAnswer(form).startsWith(letter) : normalizeAnswer(form).includes(letter)),
        original: match.lemma_eu,
        ...buildClueFields(match, config.clueLang, config.difficulty),
        meaning_es: match.meaning_es,
        source: formatEntryProvenance(match),
      });
    }
  }

  if (slots.length < 5) {
    throw new Error('Ez dago nahikoa hitz egoki Osasun Erroska osatzeko. Zabaldu espezialitateak.');
  }

  const board: OsasunRoskoaBoard = {
    kind: 'osasun_roskoa',
    slots,
  };

  const solutions: Record<string, string> = {};
  slots.forEach((s) => {
    solutions[s.letter] = s.answer;
  });

  const now = new Date().toISOString();
  return {
    id: `RSC-${shortHash(config.seed + '-' + slots.map((s) => s.letter).join(''))}`,
    gameType: 'osasun_roskoa',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || 'Osasun Erroska · Alfabeto Sanitarioa',
    instructions_eu:
      'Erantzun letra bakoitzari dagokion definizioa. Pista bakoitzak berariaz adierazten du hitza letra horrekin hasten den edo hura daukan.',
    instructions_es:
      'Responde la definición correspondiente a cada letra. Cada pista indica expresamente si el término empieza por esa letra o la contiene.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: slots.map((s) => {
      const e = validEntries.find((x) => x.code === s.code);
      return {
        code: s.code,
        lemma_eu: s.original,
        meaning_es: s.meaning_es,
        editorial_state: String(e?.editorial_state || 'pending'),
        source: s.source,
        provisional: provisionalCodes.has(s.code),
      };
    }),
    clues: slots.map((s) => ({
      id: s.letter,
      label: `${s.letter} (${s.rule === 'starts' ? 'Hasten da / Empieza' : 'Dauka / Contiene'})`,
      clue: s.clue,
      definition_eu: s.definition_eu,
      translation_es: s.translation_es,
      answer: s.answer,
      original: s.original,
      explanation: `${s.original} (${s.meaning_es})`,
      sourceCode: s.code,
      source: s.source,
      meta: { rule: s.rule },
    })),
    board,
    solutions,
    explanations: slots.map((s) => ({
      code: s.code,
      term: `${s.letter} — ${s.original} (${s.meaning_es})`,
      text: s.clue,
      source: s.source,
    })),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: slots.length },
  };
}

/* ============================================================================
 * 12. OSASUN ESPEDIENTEA — Expediente misterioso (Strictly linguistic, fictional)
 * ========================================================================== */
export function generateDossierGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const { entries: filteredEntries, provisionalCodes } = filterEligibleEntries(corpus, {
        gameType: config.gameType,
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });
  const entries = filteredEntries.filter((entry) => hasUsableDefinition(entry, config.clueLang, config.difficulty));
  const eligibleCodes = new Set(entries.map((entry) => entry.code));

  const desired = Math.max(3, Math.min(5, Math.floor(Number(config.wordCount) || 4)));
  const rng = createSeededRng(config.seed);

  const reviewedExamples = shuffleDeterministic(
    getValidItems(corpus, config).filter(
      (it) => it.item_type === 'example' && it.text_eu.includes('___') && eligibleCodes.has(it.entry_code) &&
        !normalizeAnswer(it.text_eu).includes(normalizeAnswer(entries.find((entry) => entry.code === it.entry_code)?.lemma_eu))
    ),
    rng
  );

  const tasks: DossierTask[] = [];
  const usedEntryCodes = new Set<string>();

  for (const ex of reviewedExamples) {
    if (tasks.length >= desired) break;
    const entry = entries.find((e) => e.code === ex.entry_code);
    if (!entry||usedEntryCodes.has(entry.code)) continue;
    usedEntryCodes.add(entry.code);

    const taskIndex = tasks.length;
    if (taskIndex % 3 === 0) {
      // Fill missing clinical term in reviewed sentence
      tasks.push({
        id: `TASK-${taskIndex + 1}`,
        taskType: 'fill_blank',
        prompt_eu: 'Osatu esaldian falta den osasun-terminoa (testuinguru linguistikoa):',
        prompt_es: 'Completa el término sanitario que falta en la frase (ejercicio lingüístico):',
        contextExcerpt_eu: ex.text_eu,
        contextExcerpt_es: ex.text_es,
        answer: entry.lemma_eu,
        acceptableAnswers: [entry.lemma_eu],
        explanation_eu: `«${entry.lemma_eu}»: ${entry.definition_eu}`,
        explanation_es: `«${entry.lemma_eu}» equivale a «${entry.meaning_es}».`,
        sourceCode: entry.code,
        itemId: ex.id,
      });
    } else if (taskIndex % 3 === 1 && config.clueLang === 'es') {
      // Identify/correct Spanish-to-Basque equivalent
      const distractor = entries.find(
        (e) => e.code !== entry.code && !usedEntryCodes.has(e.code) && normalizeAnswer(e.lemma_eu)!==normalizeAnswer(entry.lemma_eu) && normalizePhrase(e.meaning_es)!==normalizePhrase(entry.meaning_es)
      );
      if(!distractor)continue;
      tasks.push({
        id: `TASK-${taskIndex + 1}`,
        taskType: 'fix_translation',
        prompt_eu: `Zuzendu itzulpen okerra: «${entry.meaning_es}» ez da «${distractor?.lemma_eu || 'termino okerra'}», baizik eta...`,
        prompt_es: `Corrige la traducción errónea: «${entry.meaning_es}» no es «${distractor?.lemma_eu || 'término erróneo'}», sino...`,
        contextExcerpt_eu: entry.definition_eu,
        contextExcerpt_es: ex.text_es,
        answer: entry.lemma_eu,
        acceptableAnswers: [entry.lemma_eu],
        explanation_eu: `Ordain zuzena «${entry.lemma_eu}» da. ${entry.definition_eu}`,
        explanation_es: `El equivalente correcto en euskera es «${entry.lemma_eu}».`,
        sourceCode: entry.code,
        itemId: ex.id,
      });
    } else {
      // Restore incomplete expression
      const words = entry.lemma_eu.split(/\s+/);
      const masked =
        words.length > 1
          ? `${words[0]} ${'_'.repeat(Math.max(4, words.slice(1).join(' ').length))}`
          : `${entry.lemma_eu.slice(0, 2)}${'_'.repeat(Math.max(3, entry.lemma_eu.length - 2))}`;
      tasks.push({
        id: `TASK-${taskIndex + 1}`,
        taskType: 'restore_expression',
        prompt_eu: `Berreskuratu osatu gabeko terminoa edo esamoldea: ${masked}`,
        prompt_es: `Recupera la expresión o término incompleto: ${masked}`,
        contextExcerpt_eu: `${entry.definition_eu}`,
        contextExcerpt_es: `ES: ${entry.meaning_es}`,
        answer: entry.lemma_eu,
        acceptableAnswers: [entry.lemma_eu],
        explanation_eu: `Forma osoa: «${entry.lemma_eu}». ${entry.definition_eu}`,
        explanation_es: `Forma completa: «${entry.lemma_eu}» (${entry.meaning_es}).`,
        sourceCode: entry.code,
        itemId: ex.id,
      });
    }
  }

  // Fallback if corpus has fewer reviewed examples than desired
  if (tasks.length < desired) {
    const extraEntries = shuffleDeterministic(
      entries.filter((e) => !usedEntryCodes.has(e.code)),
      rng
    );
    for (const e of extraEntries) {
      if (tasks.length >= desired) break;
      tasks.push({
        id: `TASK-${tasks.length + 1}`,
        taskType: 'restore_expression',
        prompt_eu: `Identifikatu definizio honi dagokion terminoa (erreferentzia-forma: ${e.lemma_eu.length} karaktere):`,
        prompt_es: `Identifica el término correspondiente a esta definición (forma de referencia: ${e.lemma_eu.length} caracteres):`,
        contextExcerpt_eu: e.definition_eu,
        contextExcerpt_es: `ES: ${e.meaning_es}`,
        answer: e.lemma_eu,
        acceptableAnswers: lexicalForms(e),
        explanation_eu: `${e.lemma_eu}: ${e.definition_eu}`,
        explanation_es: `${e.lemma_eu} (${e.meaning_es})`,
        sourceCode: e.code,
      });
    }
  }

  if (tasks.length < 2) {
    throw new Error('Ez dago nahikoa adibide berrikusi Osasun Espedientea sortzeko.');
  }

  const dossierCode = `ESP-${shortHash(config.seed + '-DOSSIER')}`;
  const board: OsasunEspedienteaBoard = {
    kind: 'osasun_espedientea',
    dossierCode,
    setting_eu: 'Fikziozko dokumentazio-berrikuspena · Hizkuntza-trebakuntza',
    setting_es: 'Revisión documental ficticia · Entrenamiento lingüístico sanitario',
    disclaimer_eu:
      'Oharra: ariketa linguistiko fikziozkoa da; ez du benetako datu pertsonalik ezta helburu diagnostiko edo asistentzialik.',
    disclaimer_es:
      'Aviso: ejercicio estrictamente lingüístico y ficticio; no contiene datos personales reales ni tiene finalidad diagnóstica o asistencial.',
    tasks,
  };

  const solutions: Record<string, string> = {};
  tasks.forEach((t) => {
    solutions[t.id] = t.answer;
  });

  const now = new Date().toISOString();
  return {
    id: dossierCode,
    gameType: 'osasun_espedientea',
    seed: config.seed,
    engineVersion: PHASE3_ENGINE_VERSION,
    title: config.title.trim() || `Osasun Espedientea · ${dossierCode}`,
    instructions_eu:
      'Berrikusi fikziozko dokumentazio-fitxa hau: bete hutsuneak, zuzendu itzulpenak eta osatu esamoldeak hiztegi sanitarioa erabiliz.',
    instructions_es:
      'Revisa este expediente ficticio: completa huecos, corrige traducciones y restaura expresiones sanitarias. Objetivo puramente lingüístico.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: tasks.map((t) => {
      const e = corpus.entries.find((x) => x.code === t.sourceCode);
      return {
        code: t.sourceCode,
        lemma_eu: e?.lemma_eu || t.answer,
        meaning_es: e?.meaning_es || '',
        editorial_state: String(e?.editorial_state || 'pending'),
        source: e ? formatEntryProvenance(e) : t.sourceCode,
        provisional: provisionalCodes.has(t.sourceCode),
        item_ids: t.itemId ? [t.itemId] : undefined,
      };
    }),
    clues: tasks.map((t, idx) => ({
      id: t.id,
      label: `Ataza ${idx + 1}`,
      clue: config.clueLang === 'es' ? t.prompt_es : t.prompt_eu,
      answer: t.answer,
      original: t.answer,
      explanation: t.explanation_eu,
      sourceCode: t.sourceCode,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · osasun_items · ${t.itemId || t.sourceCode}`,
    })),
    board,
    solutions,
    explanations: tasks.map((t, idx) => ({
      code: t.sourceCode,
      term: `${idx + 1}. ${t.answer}`,
      text: t.explanation_eu,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Osahitz'} · ${t.sourceCode}`,
    })),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: tasks.length },
  };
}

/* ============================================================================
 * PHASE 3 VALIDATORS & GRADERS
 * ========================================================================== */
export function validatePhase3Game(game: GameInstance): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  switch (game.board.kind) {
    case 'hexahitz': {
      if (game.board.petals.length < 3 || game.board.petals.length > 6) {
        errors.push('Hexahitz must have between 3 and 6 real petals.');
      }
      const seen = new Set(game.board.petals.map((p) => p.answer));
      if (seen.size !== game.board.petals.length) errors.push('Duplicate petals in Hexahitz.');
      for (const petal of game.board.petals) {
        if (!isValidDefinitionClue(petal, petal.answer, game.clueLang)) errors.push(`Invalid definition clue: ${petal.code}`);
      }
      break;
    }
    case 'osasunmetro': {
      if (game.board.lines.length < 2) errors.push('Osasunmetro requires at least 2 lines.');
      if (!game.board.stations.some((s) => s.isBlank)) errors.push('No blank stations to solve.');
      for (const s of game.board.stations) {
        if (!isValidDefinitionClue(s, s.lemma_eu, game.clueLang)) errors.push(`Invalid definition clue: ${s.code}`);
        if (s.isInterchange && !s.justification) {
          errors.push(`Interchange station ${s.code} lacks explicit justification.`);
        }
      }
      break;
    }
    case 'hitzsudokua': {
      const grid = Array.from({ length: 4 }, () => Array(4).fill(0));
      for (const cell of game.board.cells) {
        if (cell.given) grid[cell.r][cell.c] = cell.solutionSymbol;
      }
      const count = countSudoku4x4Solutions(grid, 2);
      if (count !== 1) errors.push(`Sudoku solution is not unique (found ${count}).`);
      break;
    }
    case 'aditz_zirkuitua': {
      if (game.board.pairs.length < 4) errors.push('Verb circuit needs at least 4 documented pairs.');
      for (const pair of game.board.pairs) {
        if (!pair.verb_eu.trim() || !pair.complement_eu.trim() || !pair.acceptedVerbs.length ||
            !pair.acceptedVerbs.every((verb) => game.board.kind === 'aditz_zirkuitua' && game.board.verbs.includes(verb))) {
          errors.push(`Verb pair ${pair.id} lacks documented playable alternatives.`);
        }
      }
      break;
    }
    case 'hitzizarrak': {
      if (game.board.nodes.length < 6) errors.push('Constellations need at least 6 nodes.');
      if (!game.board.edges.length) errors.push('Constellations must have justified edges.');
      break;
    }
    case 'hitzlabirintoa': {
      const { rows, cols, cells } = game.board;
      const boolGrid = Array.from({ length: rows }, () => Array(cols).fill(false));
      for (const c of cells) boolGrid[c.r][c.c] = c.matchesRule;
      const check = findShortestPaths(boolGrid, rows, cols);
      if (check.count !== 1) errors.push(`Maze must have a unique shortest path (found ${check.count}).`);
      break;
    }
    case 'osasun_roskoa': {
      for (const slot of game.board.slots) {
        if(slot.acceptedForms&&(!slot.acceptedForms.length||!slot.acceptedForms.some(form=>normalizeAnswer(form)===slot.answer)||slot.acceptedForms.some(form=>slot.rule==='starts'?!normalizeAnswer(form).startsWith(slot.letter):!normalizeAnswer(form).includes(slot.letter))))errors.push('Invalid accepted forms for '+slot.letter);
        if (!isValidDefinitionClue(slot, slot.answer, game.clueLang)) errors.push(`Invalid definition clue: ${slot.code}`);
        if (slot.rule === 'starts' && !slot.answer.startsWith(slot.letter)) {
          errors.push(`Rosco slot ${slot.letter} does not start with ${slot.letter}.`);
        }
        if (slot.rule === 'contains' && !slot.answer.includes(slot.letter)) {
          errors.push(`Rosco slot ${slot.letter} does not contain ${slot.letter}.`);
        }
      }
      break;
    }
    case 'osasun_espedientea': {
      if (game.board.tasks.length < 2) errors.push('Dossier needs at least 2 linguistic tasks.');
      for (const task of game.board.tasks) {
        if (!String(task.prompt_eu || '').trim() ||
            !isValidDefinitionClue({ clue: task.contextExcerpt_eu }, task.answer, 'eu')) {
          errors.push(`Dossier task ${task.id} needs a non-empty Basque context without the answer.`);
        }
      }
      break;
    }
    default:
      errors.push('Unknown Phase 3 board kind.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function gradePhase3Game(
  game: GameInstance,
  answers: Record<string, string>
): GradeResult {
  const itemResults: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  let correct = 0;
  let total = 0;

  switch (game.board.kind) {
    case 'hexahitz': {
      for (const p of game.board.petals) {
        total++;
        const g = normalizeAnswer(answers[p.code] || '');
        if (!g) itemResults[p.code] = 'empty';
        else if (g === p.answer) {
          itemResults[p.code] = 'correct';
          correct++;
        } else itemResults[p.code] = 'wrong';
      }
      break;
    }
    case 'osasunmetro': {
      for (const s of game.board.stations.filter((x) => x.isBlank)) {
        total++;
        const g = normalizeAnswer(answers[s.code] || '');
        if (!g) itemResults[s.code] = 'empty';
        else if (g === normalizeAnswer(s.lemma_eu)) {
          itemResults[s.code] = 'correct';
          correct++;
        } else itemResults[s.code] = 'wrong';
      }
      break;
    }
    case 'hitzsudokua': {
      for (const cell of game.board.cells.filter((c) => !c.given)) {
        const key = `${cell.r},${cell.c}`;
        total++;
        const g = (answers[key] || '').trim();
        if (!g) itemResults[key] = 'empty';
        else if (Number(g) === cell.solutionSymbol) {
          itemResults[key] = 'correct';
          correct++;
        } else itemResults[key] = 'wrong';
      }
      break;
    }
    case 'aditz_zirkuitua': {
      for (const pair of game.board.pairs) {
        total++;
        const g = normalizePhrase(answers[pair.id] || '');
        if (!g) itemResults[pair.id] = 'empty';
        else if (pair.acceptedVerbs.some((v) => normalizePhrase(v) === g)) {
          itemResults[pair.id] = 'correct';
          correct++;
        } else itemResults[pair.id] = 'wrong';
      }
      break;
    }
    case 'hitzizarrak': {
      for (const node of game.board.nodes) {
        total++;
        const g = (answers[node.id] || '').trim();
        if (!g) itemResults[node.id] = 'empty';
        else if (g === node.clusterId) {
          itemResults[node.id] = 'correct';
          correct++;
        } else itemResults[node.id] = 'wrong';
      }
      break;
    }
    case 'hitzlabirintoa': {
      // Check all cells on solution path are marked '1' and no distractor cells are marked '1'
      for (const cell of game.board.cells) {
        const key = `${cell.r},${cell.c}`;
        const marked = answers[key] === '1';
        if (cell.inSolutionPath) {
          total++;
          if (marked) {
            itemResults[key] = 'correct';
            correct++;
          } else {
            itemResults[key] = 'empty';
          }
        } else if (marked) {
          total++;
          itemResults[key] = 'wrong';
        }
      }
      break;
    }
    case 'osasun_roskoa': {
      for (const slot of game.board.slots) {
        total++;
        const g = normalizeAnswer(answers[slot.letter] || '');
        if (!g) itemResults[slot.letter] = 'empty';
        else if (slot.acceptedForms ? lexicalMatch(answers[slot.letter] || '', slot.acceptedForms) : g === slot.answer) {
          itemResults[slot.letter] = 'correct';
          correct++;
        } else itemResults[slot.letter] = 'wrong';
      }
      break;
    }
    case 'osasun_espedientea': {
      for (const task of game.board.tasks) {
        total++;
        const g = normalizePhrase(answers[task.id] || '');
        if (!g) itemResults[task.id] = 'empty';
        else if (lexicalMatch(answers[task.id] || '', [task.answer, ...task.acceptableAnswers])) {
          itemResults[task.id] = 'correct';
          correct++;
        } else itemResults[task.id] = 'wrong';
      }
      break;
    }
  }

  return {
    total,
    correct,
    scorePct: total ? Math.round((correct / total) * 100) : 0,
    itemResults,
  };
}
