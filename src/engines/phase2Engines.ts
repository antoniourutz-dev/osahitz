import { gameplayRole } from '../data/gameLexicon';
import type {
  ConnectionsBoard,
  ConnectionsGroup,
  CorpusSnapshot,
  ExpressionItem,
  GameConfig,
  GameInstance,
  GradeResult,
  HitzeraikuntzaBoard,
  HitzkodeaBoard,
  OsasunEntry,
  SecretCodeRow,
  ValidationReport,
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

export const PHASE2_ENGINE_VERSION = '2.0.0';

/* ============================================================================
 * 02. HITZ MULTZOAK — Conexiones sanitarias (4 groups × 4 unambiguous terms)
 * ========================================================================== */
export function generateConnectionsGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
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

  // Build specialty lookup from corpus + broad groups
  const specialtyLookup = new Map<string, { name_eu: string; name_es: string }>();
  for (const sp of corpus.specialties) {
    specialtyLookup.set(sp.code, { name_eu: sp.name_eu, name_es: sp.name_es });
  }

  // Group single-word or clean entries by their root specialty code
  const bySpecialty = new Map<string, OsasunEntry[]>();
  const singleEntries = entries.filter((e) => e.entry_type !== 'phrase' && !e.lemma_eu.includes(' '));

  for (const e of singleEntries) {
    const sps = entrySpecialtiesMap.get(e.code) || [];
    const uniqueRoots = Array.from(new Set(sps.map(rootSpecialtyCode)));
    for (const r of uniqueRoots) {
      const list = bySpecialty.get(r) || [];
      list.push(e);
      bySpecialty.set(r, list);
    }
  }

  // Fallback to broad didactic groups if individual specialties are too narrow
  let familyBuckets: { id: string; title_eu: string; title_es: string; members: OsasunEntry[] }[] = [];

  for (const [spCode, list] of bySpecialty.entries()) {
    if (list.length >= 4) {
      const meta = specialtyLookup.get(spCode);
      familyBuckets.push({
        id: spCode,
        title_eu: meta?.name_eu || spCode.replace(/_/g, ' '),
        title_es: meta?.name_es || spCode.replace(/_/g, ' '),
        members: list,
      });
    }
  }

  if (familyBuckets.length < 4) {
    // Group by the 8 broad didactic groups
    familyBuckets = BROAD_SPECIALTY_GROUPS.map((g) => {
      const members = singleEntries.filter((e) => {
        const sps = (entrySpecialtiesMap.get(e.code) || []).map(rootSpecialtyCode);
        return sps.some((r) => g.roots.includes(r));
      });
      return {
        id: g.id,
        title_eu: g.label_eu,
        title_es: g.label_es,
        members,
      };
    }).filter((b) => b.members.length >= 4);
  }

  // Try deterministic combinations of 4 buckets where each bucket has >= 4 EXCLUSIVE entries
  // (i.e., no chosen term belongs to more than one of the 4 chosen groups on the board!)
  const shuffledBuckets = shuffleDeterministic(familyBuckets, rng);
  let chosenGroups: ConnectionsGroup[] | null = null;
  const patternMarks: readonly ('I' | 'II' | 'III' | 'IV')[] = ['I', 'II', 'III', 'IV'];

  for (let attempt = 0; attempt < 30; attempt++) {
    const candidateFour =
      attempt === 0 ? shuffledBuckets.slice(0, 4) : shuffleDeterministic(shuffledBuckets, rng).slice(0, 4);
    if (candidateFour.length < 4) break;

    const memberSets = candidateFour.map((b) => new Set(b.members.map((m) => normalizeAnswer(m.lemma_eu))));
    const usedLemmas = new Set<string>();
    const built: ConnectionsGroup[] = [];
    let ok = true;

    for (let i = 0; i < 4; i++) {
      const b = candidateFour[i];
      // Strictly exclude any entry that also belongs to any of the other 3 buckets
      const exclusive = b.members.filter((m) => {
        const norm = normalizeAnswer(m.lemma_eu);
        if (usedLemmas.has(norm)) return false;
        for (let j = 0; j < 4; j++) {
          if (j !== i && memberSets[j].has(norm)) return false;
        }
        return true;
      });

      const seen = new Set<string>();
      const ordered = sortByDifficulty(exclusive, config.difficulty, rng).filter(entry=>{const lemma=normalizeAnswer(entry.lemma_eu);if(!lemma||seen.has(lemma))return false;seen.add(lemma);return true;});
      if (ordered.length < 4) {
        ok = false;
        break;
      }
      const picked = ordered.slice(0, 4);
      picked.forEach((p) => usedLemmas.add(normalizeAnswer(p.lemma_eu)));
      built.push({
        id: `grp-${i + 1}-${b.id}`,
        specialtyCode: b.id,
        title_eu: b.title_eu,
        title_es: b.title_es,
        difficultyTier: (i + 1) as 1 | 2 | 3 | 4,
        patternMark: patternMarks[i],
        terms: picked.map((p) => ({
          code: p.code,
          lemma_eu: p.lemma_eu,
          meaning_es: p.meaning_es,
          definition_eu: p.definition_eu,
        })),
      });
    }

    if (ok && built.length === 4) {
      chosenGroups = built;
      break;
    }
  }

  if (!chosenGroups) {
    throw new Error(
      'Ez dago lau familia ez-anbiguo (4×4 = 16 termino) osatzeko nahikoa espezialitate. Hautatu gutxienez 4 gai-multzo.'
    );
  }

  const allTiles = shuffleDeterministic(
    chosenGroups.flatMap((g) =>
      g.terms.map((t) => ({
        id: t.code,
        code: t.code,
        label: t.lemma_eu,
        meaning_es: t.meaning_es,
        groupId: g.id,
      }))
    ),
    rng
  );

  const board: ConnectionsBoard = {
    kind: 'hitz_multzoak',
    groups: chosenGroups,
    tiles: allTiles,
  };

  const solutions: Record<string, string> = {};
  for (const g of chosenGroups) {
    for (const t of g.terms) {
      solutions[t.code] = g.patternMark;
    }
  }

  const now = new Date().toISOString();
  const chosenEntries = chosenGroups.flatMap((g) =>
    g.terms.map((t) => entries.find((e) => e.code === t.code)!).filter(Boolean)
  );

  return {
    id: `HMZ-${shortHash(config.seed + '-' + config.title)}`,
    gameType: 'hitz_multzoak',
    seed: config.seed,
    engineVersion: PHASE2_ENGINE_VERSION,
    title: config.title.trim() || 'Hitz Multzoak · Konexio Sanitarioak',
    instructions_eu:
      'Sailkatu 16 terminoak 4 familia klinikotan (lau hitz talde bakoitzean). Paperean, markatu lauki bakoitza I, II, III edo IV zenbakiarekin.',
    instructions_es:
      'Agrupa los 16 términos en 4 familias sanitarias de cuatro palabras sin ambigüedad. En papel, numera cada casilla con I, II, III o IV.',
    specialties: chosenGroups.map((g) => g.specialtyCode),
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: chosenEntries.map((e) => ({
      code: e.code,
      lemma_eu: e.lemma_eu,
      meaning_es: e.meaning_es,
      editorial_state: String(e.editorial_state),
      source: formatEntryProvenance(e),
      provisional: provisionalCodes.has(e.code),
      editorial_notes: e.editorial_notes,
    })),
    clues: chosenGroups.map((g) => ({
      id: g.id,
      label: `Taldea ${g.patternMark}`,
      clue: `${g.title_eu} / ${g.title_es}`,
      answer: g.terms.map((t) => t.lemma_eu).join(', '),
      original: g.title_eu,
      explanation: g.terms.map((t) => `${t.lemma_eu} (${t.meaning_es})`).join(' · '),
      sourceCode: g.specialtyCode,
      source: corpus.sourceMode === 'demo' ? 'DEMO · osasun_specialties' : 'Oposik · osasun_specialties',
    })),
    board,
    solutions,
    explanations: chosenGroups.map((g) => ({
      code: g.specialtyCode,
      term: `${g.patternMark}. ${g.title_eu} (${g.title_es})`,
      text: g.terms.map((t) => `${t.lemma_eu} (${t.meaning_es})`).join(', '),
      source: corpus.sourceMode === 'demo' ? 'DEMO · osasun_specialties' : 'Oposik · osasun_specialties',
    })),
    editorialState: chosenEntries.some((e) => e.editorial_state !== 'approved') ? 'pending' : 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: 16 },
  };
}

export function validateConnectionsGame(game: GameInstance): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (game.board.kind !== 'hitz_multzoak') return { valid: false, errors: ['Board mismatch'], warnings };
  const { groups, tiles } = game.board;
  if (new Set(tiles.map(tile => tile.code)).size !== tiles.length || tiles.some(tile => {
    const group = groups.find(g => g.id === tile.groupId);
    return !group?.terms.some(term => term.code === tile.code && term.lemma_eu === tile.label);
  })) errors.push('Fitxak eta taldeak ez datoz bat / Las fichas no coinciden con sus grupos.');
  if (groups.length !== 4) errors.push('Must contain exactly 4 groups.');
  if (tiles.length !== 16) errors.push('Must contain exactly 16 tiles.');
  if(new Set(groups.map(g=>g.id)).size!==groups.length||new Set(groups.map(g=>g.patternMark)).size!==groups.length||new Set(tiles.map(t=>normalizeAnswer(t.label))).size!==tiles.length)errors.push('Duplicate group or displayed lemma.');
  const seenCodes = new Set<string>();
  for (const g of groups) {
    if (g.terms.length !== 4) errors.push(`Group ${g.id} must have 4 terms.`);
    for (const t of g.terms) {
      if (seenCodes.has(t.code)) errors.push(`Duplicate term code ${t.code} across groups.`);
      seenCodes.add(t.code);
    }
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function gradeConnectionsGame(
  game: GameInstance,
  answers: Record<string, string>
): GradeResult {
  if (game.board.kind !== 'hitz_multzoak') {
    return { total: 0, correct: 0, scorePct: 0, itemResults: {} };
  }
  // Answers map tile.code -> chosen group mark ('I'|'II'|'III'|'IV') or groupId.
  // Because the player may assign group numbers I..IV in any permutation, grade by checking
  // whether each assigned bucket matches one of the 4 true groups as a set!
  const byBucket = new Map<string, string[]>();
  for (const tile of game.board.tiles) {
    const val = (answers[tile.code] || '').trim();
    if (val) {
      const list = byBucket.get(val) || [];
      list.push(tile.code);
      byBucket.set(val, list);
    }
  }

  const trueGroupSets = game.board.groups.map((g) => new Set(g.terms.map((t) => t.code)));
  const matchedTileCodes = new Set<string>();

  for (const [, bucketCodes] of byBucket.entries()) {
    if (bucketCodes.length !== 4) continue;
    const isExactGroup = trueGroupSets.some(
      (set) => bucketCodes.every((c) => set.has(c)) && set.size === bucketCodes.length
    );
    if (isExactGroup) {
      bucketCodes.forEach((c) => matchedTileCodes.add(c));
    }
  }

  const itemResults: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  let correct = 0;
  for (const tile of game.board.tiles) {
    if (!answers[tile.code]) {
      itemResults[tile.code] = 'empty';
    } else if (matchedTileCodes.has(tile.code)) {
      itemResults[tile.code] = 'correct';
      correct++;
    } else {
      itemResults[tile.code] = 'wrong';
    }
  }

  return {
    total: 16,
    correct,
    scorePct: Math.round((correct / 16) * 100),
    itemResults,
  };
}

/* ============================================================================
 * 05. HITZKODEA — Código secreto (Target word extracted from solved clues)
 * ========================================================================== */
export function generateSecretCodeGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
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

  const targetLen = Math.max(5, Math.min(9, Math.floor(Number(config.wordCount) || 6)));
  const rng = createSeededRng(config.seed);

  const cleanEntries = entries.filter((e) => {
    const norm = normalizeAnswer(e.lemma_eu);
    return (
      !e.lemma_eu.includes(' ') &&
      !e.lemma_eu.includes('-') &&
      /^[A-Z]{4,13}$/.test(norm) &&
      hasUsableDefinition(e, config.clueLang, config.difficulty) &&
      !normalizeAnswer(e.definition_eu).includes(norm)
    );
  });

  const targetCandidates = shuffleDeterministic(
    cleanEntries.filter((e) => {
      const l = normalizeAnswer(e.lemma_eu).length;
      return l === targetLen || (l >= targetLen - 1 && l <= targetLen + 1);
    }),
    rng
  ).sort(
    (a, b) =>
      Math.abs(normalizeAnswer(a.lemma_eu).length - targetLen) -
      Math.abs(normalizeAnswer(b.lemma_eu).length - targetLen)
  );

  let chosenTarget: OsasunEntry | null = null;
  let builtRows: SecretCodeRow[] | null = null;

  for (const targetEntry of targetCandidates) {
    const targetWord = normalizeAnswer(targetEntry.lemma_eu);
    const pool = sortByDifficulty(
      cleanEntries.filter((e) => e.code !== targetEntry.code),
      config.difficulty,
      rng
    );

    const usedCodes = new Set<string>([targetEntry.code]);
    const usedWords = new Set<string>([targetWord]);
    const usedClues=new Set<string>();
    const rows: SecretCodeRow[] = [];
    let allMatched = true;

    for (let i = 0; i < targetWord.length; i++) {
      const neededLetter = targetWord[i];
      const match = pool.find((e) => {
        const w = normalizeAnswer(e.lemma_eu);
        const clue=normalizeAnswer(buildClueFields(e,config.clueLang,config.difficulty).clue);
        return !usedCodes.has(e.code) && !usedWords.has(w) && !usedClues.has(clue) && w.includes(neededLetter);
      });

      if (!match) {
        allMatched = false;
        break;
      }

      const word = normalizeAnswer(match.lemma_eu);
      // Pick extraction position: basic prefers index 0/1 if available, advanced prefers interior letters
      const indices: number[] = [];
      for (let k = 0; k < word.length; k++) {
        if (word[k] === neededLetter) indices.push(k);
      }
      const extractIndex =
        config.difficulty === 'aurreratua'
          ? indices[indices.length - 1]
          : indices[0];

      usedCodes.add(match.code);
      usedWords.add(word);
      usedClues.add(normalizeAnswer(buildClueFields(match,config.clueLang,config.difficulty).clue));
      rows.push({
        index: i + 1,
        code: match.code,
        word,
        original: match.lemma_eu,
        ...buildClueFields(match, config.clueLang, config.difficulty),
        extractIndex,
        extractedLetter: word[extractIndex],
        meaning_es: match.meaning_es,
        source: formatEntryProvenance(match),
      });
    }

    if (allMatched && rows.length === targetWord.length) {
      chosenTarget = targetEntry;
      builtRows = rows;
      break;
    }
  }

  if (!chosenTarget || !builtRows) {
    throw new Error(
      `Ez da aurkitu ${targetLen} letrako gako-hitz bateragarririk. Hautatu espezialitate gehiago edo beste luzera bat.`
    );
  }

  const targetWord = normalizeAnswer(chosenTarget.lemma_eu);
  const extractedCheck = builtRows.map((r) => r.word[r.extractIndex]).join('');
  if (extractedCheck !== targetWord) {
    throw new Error('Hitzkodearen egiaztapen automatikoak huts egin du.');
  }

  const board: HitzkodeaBoard = {
    kind: 'hitzkodea',
    targetWord,
    targetOriginal: chosenTarget.lemma_eu,
    targetCode: chosenTarget.code,
    targetDefinition: chosenTarget.definition_eu,
    targetMeaningEs: chosenTarget.meaning_es,
    rows: builtRows,
  };

  const solutions: Record<string, string> = { TARGET: targetWord };
  for (const r of builtRows) {
    solutions[r.code] = r.word;
  }

  const now = new Date().toISOString();
  const involvedEntries = [
    chosenTarget,
    ...builtRows.map((r) => cleanEntries.find((e) => e.code === r.code)!).filter(Boolean),
  ];

  return {
    id: `HKD-${shortHash(config.seed + '-' + targetWord)}`,
    gameType: 'hitzkodea',
    seed: config.seed,
    engineVersion: PHASE2_ENGINE_VERSION,
    title: config.title.trim() || 'Hitzkodea · Kode Sekretu Sanitarioa',
    instructions_eu:
      'Ebatzi pista bakoitza eta atera markatutako gelaxkako letra. Ateratako letrek ordenan osasun-termino sekretua osatuko dute.',
    instructions_es:
      'Resuelve cada definición y extrae la letra de la casilla marcada. Las letras extraídas en orden forman la palabra sanitaria secreta.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: involvedEntries.map((e) => ({
      code: e.code,
      lemma_eu: e.lemma_eu,
      meaning_es: e.meaning_es,
      editorial_state: String(e.editorial_state),
      source: formatEntryProvenance(e),
      provisional: provisionalCodes.has(e.code),
      editorial_notes: e.editorial_notes,
    })),
    clues: builtRows.map((r) => ({
      id: r.code,
      label: `${r.index}.`,
      clue: r.clue,
      definition_eu: r.definition_eu,
      translation_es: r.translation_es,
      answer: r.word,
      original: r.original,
      explanation: `${r.original} (${r.meaning_es}) → ${r.extractIndex + 1}. letra: ${r.extractedLetter}`,
      sourceCode: r.code,
      source: r.source,
      meta: { extractPos: r.extractIndex + 1, length: r.word.length },
    })),
    board,
    solutions,
    explanations: [
      {
        code: chosenTarget.code,
        term: `KODEA: ${chosenTarget.lemma_eu.toUpperCase()} (${chosenTarget.meaning_es})`,
        text: chosenTarget.definition_eu,
        source: formatEntryProvenance(chosenTarget),
      },
      ...builtRows.map((r) => ({
        code: r.code,
        term: `${r.index}. ${r.original} (${r.meaning_es})`,
        text: `${r.extractIndex + 1}. letra: ${r.extractedLetter}`,
        source: r.source,
      })),
    ],
    editorialState: involvedEntries.some((e) => e.editorial_state !== 'approved') ? 'pending' : 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: targetWord.length },
  };
}

export function validateSecretCodeGame(game: GameInstance): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (game.board.kind !== 'hitzkodea') return { valid: false, errors: ['Board mismatch'], warnings };
  const { targetWord, rows } = game.board;
  const extracted = rows.map((r) => r.word[r.extractIndex] || '').join('');
  if (extracted !== targetWord) {
    errors.push(`Extracted code "${extracted}" does not match target "${targetWord}".`);
  }
  const seen = new Set(rows.map((r) => r.word));
  if (seen.size !== rows.length || new Set(rows.map(r=>normalizeAnswer(r.clue))).size!==rows.length) errors.push('Duplicate clue rows found.');
  if(rows.length!==targetWord.length||rows.some((r,i)=>r.index!==i+1||r.extractedLetter!==r.word[r.extractIndex]||r.word===targetWord||!Number.isInteger(r.extractIndex)||r.extractIndex<0||r.extractIndex>=r.word.length))errors.push('Invalid extraction metadata.');
  if (!String(game.board.targetDefinition || '').trim()) errors.push('The target word needs a Basque definition.');
  for (const row of rows) {
    if (!isValidDefinitionClue(row, row.word, game.clueLang)) errors.push(`Invalid definition clue: ${row.code}`);
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function gradeSecretCodeGame(
  game: GameInstance,
  answers: Record<string, string>
): GradeResult {
  if (game.board.kind !== 'hitzkodea') {
    return { total: 0, correct: 0, scorePct: 0, itemResults: {} };
  }
  const itemResults: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  let correct = 0;
  for (const r of game.board.rows) {
    const given = normalizeAnswer(answers[r.code] || '');
    if (!given) itemResults[r.code] = 'empty';
    else if (given === r.word) {
      itemResults[r.code] = 'correct';
      correct++;
    } else itemResults[r.code] = 'wrong';
  }
  const givenTarget = normalizeAnswer(answers.TARGET || '');
  if (!givenTarget) itemResults.TARGET = 'empty';
  else if (givenTarget === game.board.targetWord) {
    itemResults.TARGET = 'correct';
    correct++;
  } else itemResults.TARGET = 'wrong';

  const total = game.board.rows.length + 1;
  return {
    total,
    correct,
    scorePct: Math.round((correct / total) * 100),
    itemResults,
  };
}

/* ============================================================================
 * 07. HITZERAIKUNTZA — Puzle de expresiones (Compound phrase reconstruction)
 * ========================================================================== */
/** Rebuild the same expression in the validator and interactive fragment bank. */
export function assembleExpressionFragments(fragments: readonly string[], separator: string = ' '): string {
  return fragments.reduce((result, fragment, index) => {
    const raw = String(fragment || '').trim();
    const previous = index ? String(fragments[index - 1] || '').trim() : '';
    const continuation = previous.endsWith('…') && raw.startsWith('…');
    const clean = raw.replace(/^…+|…+$/g, '');
    return result + (index && !continuation ? separator : '') + clean;
  }, '').trim();
}

function splitCompoundExpression(
  original: string,
  difficulty: GameConfig['difficulty']
): { fragments: string[]; separator: ' ' | '-' } | null {
  const trimmed = original.trim();
  const hasSpace = trimmed.includes(' ');
  const hasHyphen = trimmed.includes('-');

  if (hasSpace) {
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4) {
      if (difficulty === 'aurreratua' && words.length === 2 && words[1].length >= 7) {
        // Visual fragments only; the ellipses indicate continuation of one word.
        const mid = Math.ceil(words[1].length / 2);
        return {
          fragments: [words[0], words[1].slice(0, mid) + '…', '…' + words[1].slice(mid)],
          separator: ' ',
        };
      }
      return { fragments: words, separator: ' ' };
    }
  }
  if (hasHyphen) {
    const parts = trimmed.split('-').filter(Boolean);
    if (parts.length >= 2) {
      return { fragments: parts, separator: '-' };
    }
  }
  return null;
}

export function generateExpressionPuzzleGame(
  corpus: CorpusSnapshot,
  config: GameConfig
): GameInstance {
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

  const targetCount = Math.max(4, Math.min(8, Math.floor(Number(config.wordCount) || 6)));
  const rng = createSeededRng(config.seed);

  // Gather compound entries + validated collocations from osasun_items
  const candidates: ExpressionItem[] = [];
  const seenNormalized = new Set<string>();

  for (const e of entries) {
    if (gameplayRole(e) === 'contextual' || !hasUsableDefinition(e, config.clueLang, config.difficulty)) continue;
    const split = splitCompoundExpression(e.lemma_eu, config.difficulty);
    if (!split) continue;
    const norm = normalizePhrase(e.lemma_eu);
    if (seenNormalized.has(norm)) continue;
    seenNormalized.add(norm);
    candidates.push({
      id: e.code,
      code: e.code,
      original: e.lemma_eu.trim(),
      meaning_es: e.meaning_es,
      ...buildClueFields(e, config.clueLang, config.difficulty),
      fragments: split.fragments,
      separator: split.separator,
      source: formatEntryProvenance(e),
    });
  }

  // Supplement from validated osasun_items collocations if needed
  const validItems = getValidItems(corpus, config).filter(
    (it) => it.item_type === 'collocation' && it.text_eu
  );
  for (const it of validItems) {
    const parent = entries.find((entry) => entry.code === it.entry_code);
    if (!parent) continue;
    const sameExpression = normalizePhrase(parent.lemma_eu) === normalizePhrase(it.text_eu);
    const itemEntry = {
      ...parent, lemma_eu: it.text_eu,
      meaning_es: it.text_es || (sameExpression ? parent.meaning_es : ''),
      definition_eu: it.definition_eu || (sameExpression ? parent.definition_eu : ''),
    };
    if (!hasUsableDefinition(itemEntry, config.clueLang, config.difficulty)) continue;
    const split = splitCompoundExpression(it.text_eu, config.difficulty);
    if (!split) continue;
    const norm = normalizePhrase(it.text_eu);
    if (seenNormalized.has(norm)) continue;
    seenNormalized.add(norm);
    candidates.push({
      id: it.id,
      code: it.entry_code,
      original: it.text_eu.trim(),
      meaning_es: itemEntry.meaning_es,
      ...buildClueFields(itemEntry, config.clueLang, config.difficulty),
      fragments: split.fragments,
      separator: split.separator,
      source: `${corpus.sourceMode === 'demo' ? 'DEMO' : 'Oposik'} · osasun_items · ${it.id}`,
    });
  }

  // Filter out ambiguous duplicate fragments across selected expressions
  const shuffled = shuffleDeterministic(candidates, rng);
  const selected: ExpressionItem[] = [];
  const usedFirstFragments = new Set<string>();

  for (const item of shuffled) {
    if (selected.length >= targetCount) break;
    const firstKey = normalizePhrase(item.fragments[0]);
    if (usedFirstFragments.has(firstKey)) continue;
    usedFirstFragments.add(firstKey);
    selected.push(item);
  }

  if (selected.length < 3) {
    throw new Error(
      `Ez dago nahikoa esamolde konposatu (${selected.length} aurkitu dira). Zabaldu espezialitateak.`
    );
  }

  const pool = shuffleDeterministic(
    selected.flatMap((expr) =>
      expr.fragments.map((frag, idx) => ({
        id: `${expr.id}-F${idx}`,
        text: frag,
        expressionId: expr.id,
        position: idx,
      }))
    ),
    rng
  );

  const board: HitzeraikuntzaBoard = {
    kind: 'hitzeraikuntza',
    expressions: selected,
    pool,
  };

  const solutions: Record<string, string> = {};
  for (const expr of selected) {
    solutions[expr.id] = expr.original;
  }

  const now = new Date().toISOString();

  return {
    id: `HER-${shortHash(config.seed + '-' + selected.map((s) => s.id).join(','))}`,
    gameType: 'hitzeraikuntza',
    seed: config.seed,
    engineVersion: PHASE2_ENGINE_VERSION,
    title: config.title.trim() || 'Hitzeraikuntza · Esamolde Sanitarioen Puzlea',
    instructions_eu:
      'Berreraiki esamolde sanitario konposatuak zatien bankutik abiatuta. Errespetatu marratxoak, zuriuneak eta forma gramatikalak.',
    instructions_es:
      'Reconstruye las expresiones sanitarias compuestas a partir del banco de fragmentos conservando guiones, espacios y concordancia.',
    specialties:
      config.selectedSpecialtyCodes.length > 0
        ? config.selectedSpecialtyCodes
        : config.selectedGroupIds,
    difficulty: config.difficulty,
    clueLang: config.clueLang,
    sourceMode: corpus.sourceMode,
    sourceTerms: selected.map((expr) => {
      const e = corpus.entries.find((x) => x.code === expr.code);
      return {
        code: expr.code,
        lemma_eu: expr.original,
        meaning_es: expr.meaning_es,
        editorial_state: String(e?.editorial_state || 'pending'),
        source: expr.source,
        provisional: provisionalCodes.has(expr.code),
      };
    }),
    clues: selected.map((expr, idx) => ({
      id: expr.id,
      label: `${idx + 1}.`,
      clue: expr.clue,
      definition_eu: expr.definition_eu,
      translation_es: expr.translation_es,
      answer: expr.original,
      original: expr.original,
      explanation: expr.definition_eu || expr.clue,
      sourceCode: expr.code,
      source: expr.source,
      meta: { fragments: expr.fragments.length, separator: expr.separator },
    })),
    board,
    solutions,
    explanations: selected.map((expr) => ({
      code: expr.code,
      term: expr.original,
      text: expr.definition_eu || expr.clue,
      source: expr.source,
    })),
    editorialState: 'draft',
    editorialNotes: '',
    createdAt: now,
    updatedAt: now,
    configSnapshot: { ...config, wordCount: selected.length, includePhrases: true },
  };
}

export function validateExpressionPuzzleGame(game: GameInstance): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (game.board.kind !== 'hitzeraikuntza') return { valid: false, errors: ['Board mismatch'], warnings };
  const { expressions, pool } = game.board;
  const expectedFrags = expressions.reduce((acc, e) => acc + e.fragments.length, 0);
  if (pool.length !== expectedFrags) {
    errors.push('Fragment pool count does not match total expression fragments.');
  }
  const seenOrig = new Set<string>();
  for (const e of expressions) {
    const norm = normalizePhrase(e.original);
    if (seenOrig.has(norm)) errors.push(`Duplicate expression: ${e.original}`);
    seenOrig.add(norm);
    if (!isValidDefinitionClue(e, e.original, game.clueLang)) errors.push(`Invalid definition clue: ${e.id}`);
    const rebuilt = assembleExpressionFragments(e.fragments, e.separator);
    if (normalizePhrase(rebuilt) !== norm) {
      errors.push(`Fragments for "${e.original}" do not reconstruct original expression.`);
    }
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function gradeExpressionPuzzleGame(
  game: GameInstance,
  answers: Record<string, string>
): GradeResult {
  if (game.board.kind !== 'hitzeraikuntza') {
    return { total: 0, correct: 0, scorePct: 0, itemResults: {} };
  }
  const itemResults: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  let correct = 0;
  for (const expr of game.board.expressions) {
    const raw = (answers[expr.id] || '').trim();
    if (!raw) {
      itemResults[expr.id] = 'empty';
    } else if (normalizePhrase(raw) === normalizePhrase(expr.original)) {
      itemResults[expr.id] = 'correct';
      correct++;
    } else {
      itemResults[expr.id] = 'wrong';
    }
  }
  const total = game.board.expressions.length;
  return {
    total,
    correct,
    scorePct: total ? Math.round((correct / total) * 100) : 0,
    itemResults,
  };
}
