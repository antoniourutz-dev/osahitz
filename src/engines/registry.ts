import type {
  CorpusSnapshot,
  GameConfig,
  GameInstance,
  GameType,
  GradeResult,
  ValidationReport,
} from '../types/osasun';
import { filterEligibleEntries, getValidItems } from '../data/oposikAdapter';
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
  gradePhase3Game,
  validatePhase3Game,
} from './phase3Engines';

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
    includeDrafts: config.includeDrafts,
    allowProvisionalSpecialties: config.allowProvisionalSpecialties,
  });
  return entries.length;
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
    countEligible: defaultEligibleCount,
  },
  osasunmetro: {
    type: 'osasunmetro',
    generate: generateOsasunmetroGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: defaultEligibleCount,
  },
  hitzkodea: {
    type: 'hitzkodea',
    generate: generateSecretCodeGame,
    validate: validateSecretCodeGame,
    grade: gradeSecretCodeGame,
    countEligible: defaultEligibleCount,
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
    countEligible: (corpus, config) => {
      const { entries } = filterEligibleEntries(corpus, {
        selectedGroupIds: config.selectedGroupIds,
        selectedSpecialtyCodes: config.selectedSpecialtyCodes,
        excludedCodes: config.excludedCodes,
        includedCodes: config.includedCodes,
        includeDrafts: config.includeDrafts,
        allowProvisionalSpecialties: config.allowProvisionalSpecialties,
      });
      const phrases = entries.filter((e) => e.lemma_eu.includes(' ') || e.lemma_eu.includes('-'));
      const colls = getValidItems(corpus).filter((i) => i.item_type === 'collocation');
      return phrases.length + colls.length;
    },
  },
  aditz_zirkuitua: {
    type: 'aditz_zirkuitua',
    generate: generateVerbCircuitGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: (corpus) =>
      getValidItems(corpus).filter((i) => i.item_type === 'collocation' && i.verb_eu).length,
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
    countEligible: defaultEligibleCount,
  },
  osasun_espedientea: {
    type: 'osasun_espedientea',
    generate: generateDossierGame,
    validate: validatePhase3Game,
    grade: gradePhase3Game,
    countEligible: (corpus) =>
      getValidItems(corpus).filter((i) => i.item_type === 'example').length,
  },
};

export function generateGame(corpus: CorpusSnapshot, config: GameConfig): GameInstance {
  const engine = GAME_REGISTRY[config.gameType];
  if (!engine) throw new Error(`Unsupported game type: ${config.gameType}`);
  const instance = engine.generate(corpus, config);
  const report = engine.validate(instance);
  if (!report.valid) {
    throw new Error(`Balidazio akatsa (${config.gameType}): ${report.errors.join(' ')}`);
  }
  return instance;
}

export function validateGame(game: GameInstance): ValidationReport {
  return GAME_REGISTRY[game.gameType].validate(game);
}

export function gradeGame(game: GameInstance, answers: Record<string, string>): GradeResult {
  return GAME_REGISTRY[game.gameType].grade(game, answers);
}

export function countEligibleTerms(corpus: CorpusSnapshot, config: GameConfig): number {
  return GAME_REGISTRY[config.gameType].countEligible(corpus, config);
}
