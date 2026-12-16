import {personal} from '../storage/account';
import { generateKorapilo, validateKorapilo, gradeKorapilo, korapiloEligible } from './korapiloEngine';
import type {
  CorpusSnapshot,
  GameConfig,
  GameInstance,
  GameType,
  GradeResult,
  ValidationReport,
  StructuredClueFields,
} from '../types/osasun';
import { filterEligibleEntries, describeStudyScopes } from '../data/oposikAdapter';
import {
  uniqueCrosswordCandidates,
  generateCrosswordGame,
  gradeCrosswordGame,
  validateCrosswordGame,
} from './crosswordEngine';
import {
  generateConnectionsGame,
  generateExpressionPuzzleGame,
  generateSecretCodeGame,
  gradeConnectionsGame,
  gradeExpressionPuzzleGame,
  gradeSecretCodeGame,
  validateConnectionsGame,
  validateExpressionPuzzleGame,
  validateSecretCodeGame,
} from './phase2Engines';
import {
  generateConstellationsGame,
  generateDossierGame,
  generateHexahitzGame,
  generateMazeGame,
  generateOsasunmetroGame,
  generateRoscoGame,
  generateSudokuGame,
  generateVerbCircuitGame,
  selectVerbCircuitItems,
  gradePhase3Game,
  validatePhase3Game,
} from './phase3Engines';
import { hasUsableDefinition, isValidDefinitionClue, normalizeAnswer, normalizePhrase, createSeededRng, sortByDifficulty } from './prng';

import { generateNewGame, validateNewGame, gradeNewGame, countNewGameEligible } from './newGames';

export interface GameEngineAdapter {
  type: GameType;
  generate: (corpus: CorpusSnapshot, config: GameConfig) => GameInstance;
  validate: (game: GameInstance) => ValidationReport;
  grade: (game: GameInstance, answers: Record<string, string>) => GradeResult;
  countEligible: (corpus: CorpusSnapshot, config: GameConfig) => number;
}

function defaultEligibleCount(corpus: CorpusSnapshot, config: GameConfig): number {
  const { entries } = filterEligibleEntries(corpus, {
    selectedGroupIds: config.selectedGroupIds,
    selectedSpecialtyCodes: config.selectedSpecialtyCodes,
    excludedCodes: config.excludedCodes,
    includedCodes: config.includedCodes,
    restrictToIncludedCodes: config.restrictToIncludedCodes,
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });
  return entries.length;
}

function definitionEligibleCount(corpus: CorpusSnapshot, config: GameConfig): number {
  const { entries } = filterEligibleEntries(corpus, config);
  return entries.filter((entry) => {
    if (!hasUsableDefinition(entry, config.clueLang, config.difficulty)) return false;
    if (['hexahitz', 'osasunmetro', 'hitzkodea', 'osasun_roskoa'].includes(config.gameType)) {
      return !/[\s-]/.test(entry.lemma_eu) && /^[A-Z]{4,14}$/.test(normalizeAnswer(entry.lemma_eu));
    }
    if (config.gameType === 'hitzeraikuntza') return /[\s-]/.test(entry.lemma_eu);
    return true;
  }).length;
}

export const GAME_REGISTRY: Record<GameType, GameEngineAdapter> = {
  hitz_korapiloak: {type:'hitz_korapiloak',generate:generateKorapilo,validate:validateKorapilo,grade:gradeKorapilo,countEligible:(corpus,config)=>korapiloEligible(corpus,config).length},
  hitz_ezkutua: { type: 'hitz_ezkutua', generate: generateNewGame, validate: validateNewGame, grade: gradeNewGame, countEligible: countNewGameEligible },
  hitz_loturak: { type: 'hitz_loturak', generate: generateNewGame, validate: validateNewGame, grade: gradeNewGame, countEligible: countNewGameEligible },
  kontsulta: { type: 'kontsulta', generate: generateNewGame, validate: validateNewGame, grade: gradeNewGame, countEligible: countNewGameEligible },
  gurutzegrama: {
    type: 'gurutzegrama',
    generate: generateCrosswordGame,
    validate: validateCrosswordGame,
    grade: gradeCrosswordGame,
    countEligible: (corpus, config) => {
      const { entries } = filterEligibleEntries(corpus, {
        selectedGroupIds: config.selectedGroupIds,
        selectedSpecialtyCodes: config.selectedSpecialtyCodes,
        excludedCodes: config.excludedCodes,
        includedCodes: config.includedCodes,
        restrictToIncludedCodes: config.restrictToIncludedCodes,
        includeDrafts: config.includeDrafts,
        allowProvisionalSpecialties: config.allowProvisionalSpecialties,
      });
      return uniqueCrosswordCandidates(sortByDifficulty(entries,config.difficulty,createSeededRng(config.seed)),config).length;
    },
  },
  hitz_multzoak: {
    type: 'hitz_multzoak',
    generate: generateConnectionsGame,
    validate: validateConnectionsGame,
    grade: gradeConnectionsGame,
    countEligible: defaultEligibleCount,
  },
  hexahitz: {
    type: 'hexahitz',
    generate: generateHexahitzGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: definitionEligibleCount,
  },
  osasunmetro: {
    type: 'osasunmetro',
    generate: generateOsasunmetroGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: definitionEligibleCount,
  },
  hitzkodea: {
    type: 'hitzkodea',
    generate: generateSecretCodeGame,
    validate: validateSecretCodeGame,
    grade: gradeSecretCodeGame,
    countEligible: definitionEligibleCount,
  },
  hitzsudokua: {
    type: 'hitzsudokua',
    generate: generateSudokuGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: defaultEligibleCount,
  },
  hitzeraikuntza: {
    type: 'hitzeraikuntza',
    generate: generateExpressionPuzzleGame,
    validate: validateExpressionPuzzleGame,
    grade: gradeExpressionPuzzleGame,
    countEligible: definitionEligibleCount,
  },
  aditz_zirkuitua: {
    type: 'aditz_zirkuitua',
    generate: generateVerbCircuitGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: (corpus, config) => selectVerbCircuitItems(corpus, config).picked.length,
  },
  hitzizarrak: {
    type: 'hitzizarrak',
    generate: generateConstellationsGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: defaultEligibleCount,
  },
  hitzlabirintoa: {
    type: 'hitzlabirintoa',
    generate: generateMazeGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: defaultEligibleCount,
  },
  osasun_roskoa: {
    type: 'osasun_roskoa',
    generate: generateRoscoGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: definitionEligibleCount,
  },
  osasun_espedientea: {
    type: 'osasun_espedientea',
    generate: generateDossierGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: definitionEligibleCount,
  },
};

export function generateGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const engine = GAME_REGISTRY[config.gameType];
  if (!engine) throw new Error(`Unsupported game type: ${config.gameType}`);
  const built = engine.generate(corpus, config);
  const instance: GameInstance = { ...built, studyScopeLabels: describeStudyScopes(corpus, built.configSnapshot) };
  const report = validateGame(instance);
  if (!report.valid) {
    throw new Error(`Balidazio akatsa (${config.gameType}): ${report.errors.join(' ')}`);
  }
  return instance;
}

export function validateGame(game: GameInstance): ValidationReport {
  const report = GAME_REGISTRY[game.gameType].validate(game);
  const errors = [...report.errors];
  const usesDefinitions = ['gurutzegrama', 'hexahitz', 'osasunmetro', 'hitzkodea', 'hitzeraikuntza', 'osasun_roskoa'].includes(game.gameType);
  for (const clue of game.clues) {
    if (!String(clue.clue || '').trim() || (usesDefinitions && !isValidDefinitionClue(clue, clue.answer, game.clueLang))) {
      errors.push(`Invalid or empty clue: ${clue.id}`);
    }
  }
  // Interactive boards and exported clue lists are separate snapshots. Check
  // every copy, including the language fields, before either can be published.
  let definitionRows: [string, StructuredClueFields & { clue: string }][] | undefined;
  switch (game.board.kind) {
    case 'gurutzegrama': definitionRows = game.board.entries.map(row => [row.id, row]); break;
    case 'hexahitz': definitionRows = game.board.petals.map(row => [row.code, row]); break;
    case 'osasunmetro': definitionRows = game.board.stations.filter(row => row.isBlank).map(row => [row.code, row]); break;
    case 'hitzkodea': definitionRows = game.board.rows.map(row => [row.code, row]); break;
    case 'hitzeraikuntza': definitionRows = game.board.expressions.map(row => [row.id, row]); break;
    case 'osasun_roskoa': definitionRows = game.board.slots.map(row => [row.letter, row]); break;
  }
  if (definitionRows) {
    const rows = new Map(definitionRows);
    if (rows.size !== definitionRows.length || rows.size !== game.clues.length || new Set(game.clues.map(clue => clue.id)).size !== rows.size) {
      errors.push('Pista-zerrenda eta taula ez datoz bat / La lista de pistas no coincide con el tablero.');
    }
    for (const clue of game.clues) {
      const row = rows.get(clue.id);
      if (!row || (['clue', 'definition_eu', 'translation_es'] as const).some(field => (row[field] ?? '') !== (clue[field] ?? ''))) {
        errors.push(`Pistaren kopiak ez datoz bat / Copias de la pista incoherentes: ${clue.id}`);
      }
    }
  }
  // The stored answer key must solve the actual board, not a separate list of clues.
  if (GAME_REGISTRY[game.gameType].grade(game, game.solutions).scorePct !== 100) {
    errors.push('Erantzunak eta taula ez datoz bat / Las soluciones no coinciden con el tablero.');
  }
  if (['hexahitz', 'osasunmetro', 'hitzkodea', 'hitzeraikuntza', 'osasun_roskoa', 'osasun_espedientea'].includes(game.gameType)) {
    for (const clue of game.clues) {
      const clean = game.gameType === 'hitzeraikuntza' || game.gameType === 'osasun_espedientea' ? normalizePhrase : normalizeAnswer;
      if (game.solutions[clue.id] === undefined || clean(clue.answer) !== clean(game.solutions[clue.id])) {
        errors.push(`Pista eta erantzuna ez datoz bat / Pista y solución incoherentes: ${clue.id}`);
      }
    }
  }
  return { ...report, valid: errors.length === 0, errors };
}

export function gradeGame(game: GameInstance, answers: Record<string, string>): GradeResult {
  return GAME_REGISTRY[game.gameType].grade(game, answers);
}

export function countEligibleTerms(corpus: CorpusSnapshot, config: GameConfig): number {
  return GAME_REGISTRY[config.gameType].countEligible(corpus, config);
}

/** A data-availability check; generation still checks layout-specific constraints. */
export function getGameAvailability(corpus: CorpusSnapshot, config: GameConfig): {
  available: boolean; eligibleCount: number; reason_eu?: string; reason_es?: string;
} {
  const eligibleCount = countEligibleTerms(corpus, config);
  const minimum = config.gameType === 'hitz_ezkutua' ? 1 : config.gameType === 'kontsulta' ? 1 : config.gameType === 'osasun_espedientea' ? 2 : config.gameType === 'hitzeraikuntza' ? 3 : 4;
  if (eligibleCount >= minimum) return { available: true, eligibleCount };
  if (config.gameType==='kontsulta') return {available:false,eligibleCount,reason_eu:'Ez dago argitaratutako elkarrizketa egokirik.',reason_es:'No hay situaciones comunicativas publicadas para este ámbito.'};
  if (config.gameType==='hitz_ezkutua') return {available:false,eligibleCount,reason_eu:'Gaurko hitza ez dago argitaratuta.',reason_es:'La palabra de hoy no está publicada.'};
  if (config.gameType === 'aditz_zirkuitua') return {
    available: false, eligibleCount,
    reason_eu: 'Gutxienez lau aditz-osagarri bikote argitaratu eta esplizituki dokumentatu behar dira. Ez da testutik segmentaziorik asmatzen.',
    reason_es: 'Se necesitan al menos cuatro pares publicados con verbo y complemento documentados de forma explícita. No se deduce la segmentación del texto.',
  };
  return {
    available: false, eligibleCount,
    reason_eu: 'Ez dago nahikoa termino egoki hautatutako iragazkiekin. Definizio-jokoek euskarazko pista osoa behar dute.',
    reason_es: 'No hay suficientes términos aptos con estos filtros. Los juegos de definiciones necesitan una pista completa en euskera.',
  };
}

/** Apply only to new, unranked play. The chosen exclusion list is part of
 * the resulting config so saved/shared games do not depend on device history. */
export function generatePracticeGame(corpus:CorpusSnapshot,config:GameConfig):GameInstance {
  if(config.gameType!=='gurutzegrama'||config.restrictToIncludedCodes)return generateGame(corpus,config);
  const key='osahitz_crossword_words_v1';
  let recent:string[]=[];
  try{
    const raw=JSON.parse(personal().getItem(key)||'[]');
    if(Array.isArray(raw))recent=raw.filter(w=>typeof w==='string'&&w.length<=30).slice(0,48);
  }catch{/* Device history is optional. */}
  let game:GameInstance|undefined;
  const counts=new Set([recent.length,Math.min(config.wordCount,recent.length)]);
  for(const n of counts){
    if(!n)continue;
    const avoid=new Set(recent.slice(0,n));
    const excluded=corpus.entries.filter(e=>avoid.has(normalizeAnswer(e.lemma_eu))).map(e=>e.code);
    try{
      game=generateGame(corpus,{...config,excludedCodes:[...new Set([...config.excludedCodes,...excluded])]});
      break;
    }catch{/* Small specialty pools may require older vocabulary. */}
  }
  game??=generateGame(corpus,config);
  if(game.board.kind==='gurutzegrama'){
    const words=game.board.entries.map(e=>e.word);
    try{personal().setItem(key,JSON.stringify([...new Set([...words,...recent])].slice(0,48)));}catch{/* optional */}
  }
  return game;
}
