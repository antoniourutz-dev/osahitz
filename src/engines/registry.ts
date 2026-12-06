import type {
  CorpusSnapshot,
  GameConfig,
  GameInstance,
  GameType,
  GradeResult,
  ValidationReport,
} from '../types/osasun';
import { filterEligibleEntries, describeStudyScopes } from '../data/oposikAdapter';
import {
  buildCrosswordCandidate,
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
import { hasUsableDefinition, isValidDefinitionClue, normalizeAnswer, normalizePhrase } from './prng';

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
      const seen = new Set<string>();
      return entries.filter((e) => {
        const c = buildCrosswordCandidate(e, {
          phrases: config.includePhrases,
          clueLang: config.clueLang,
          difficulty: config.difficulty,
        });
        if (!c || seen.has(c.word)) return false;
        seen.add(c.word);
        return true;
      }).length;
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
  const instance: GameInstance = { ...engine.generate(corpus, config), studyScopeLabels: describeStudyScopes(corpus, config) };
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
  const minimum = config.gameType === 'osasun_espedientea' ? 2 : config.gameType === 'hitzeraikuntza' ? 3 : 4;
  if (eligibleCount >= minimum) return { available: true, eligibleCount };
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
