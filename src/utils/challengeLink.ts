import {releaseOrigin} from '../data/lexicon/origin';
import type { CorpusSnapshot, DifficultyLevel, GameConfig, GameInstance, GameType, UILang } from '../types/osasun';
import { generateGame } from '../engines/registry';
import { formatElapsedTime } from '../storage/playerProgress';

const VALID_GAME_TYPES: ReadonlySet<string> = new Set<GameType>([
  'hitz_korapiloak',
  'gurutzegrama',
  'hexahitz',
  'osasunmetro',
  'hitzkodea',
  'hitzsudokua',
  'hitzeraikuntza',
  'aditz_zirkuitua',
  'hitzizarrak',
  'hitzlabirintoa',
  'osasun_roskoa',
  'hitz_loturak',
  'kontsulta',
]);

const VALID_DIFFICULTIES: ReadonlySet<string> = new Set<DifficultyLevel>([
  'oinarrizkoa',
  'ertaina',
  'aurreratua',
]);

export interface ChallengeSpec {
  gameType: GameType;
  seed: string;
  difficulty: DifficultyLevel;
  groupId?: string;
  challengerTimeSec?: number;
  challengerHints?: number;
  version?: 2;
  config?: GameConfig;
  sourceMode?: CorpusSnapshot['sourceMode'];
  corpusHash?: string;
  boardHash?: string;
  engineVersion?: string;
}

const MAX_CHALLENGE_URL_LENGTH = 12000;
const HASH_PATTERN = /^[a-f0-9]{64}$/;

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().filter((key) => record[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

async function fingerprint(value: unknown): Promise<string> {
  const data = new TextEncoder().encode(canonicalJson(value));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fingerprintCorpus(corpus: CorpusSnapshot): Promise<string> {
  // loadedAt is intentionally excluded; all source data and its order remain part of the guard.
  const { loadedAt: _loadedAt, sourceLabel: _label, loadWarnings: _warnings, ...data } = corpus;
  return fingerprint(data);
}

function fingerprintBoard(game: GameInstance): Promise<string> {
  return fingerprint({
    gameType: game.gameType, seed: game.seed, difficulty: game.difficulty,
    clueLang: game.clueLang, board: game.board, clues: game.clues, solutions: game.solutions,
  });
}

function readConfig(value: unknown): GameConfig | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const c = value as Record<string, unknown>;
  const strings = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 512
    && v.every((item) => typeof item === 'string' && item.length <= 128);
  if (typeof c.gameType !== 'string' || !VALID_GAME_TYPES.has(c.gameType)
    || typeof c.seed !== 'string' || !c.seed.trim() || c.seed.length > 64
    || typeof c.title !== 'string' || c.title.length > 200
    || typeof c.difficulty !== 'string' || !VALID_DIFFICULTIES.has(c.difficulty)
    || !['eu', 'es', 'bilingual'].includes(String(c.clueLang))
    || !Number.isInteger(c.wordCount) || Number(c.wordCount) < 1 || Number(c.wordCount) > 100
    || typeof c.includePhrases !== 'boolean'
    || !strings(c.selectedGroupIds) || !strings(c.selectedSpecialtyCodes)
    || !strings(c.excludedCodes) || !strings(c.includedCodes)
    || (c.restrictToIncludedCodes !== undefined && typeof c.restrictToIncludedCodes !== 'boolean')
    || (c.includeDrafts !== undefined && typeof c.includeDrafts !== 'boolean')
    || (c.allowProvisionalSpecialties !== undefined && typeof c.allowProvisionalSpecialties !== 'boolean')) return null;
  return {
    gameType: c.gameType as GameType, seed: c.seed, title: c.title,
    selectedGroupIds: [...c.selectedGroupIds], selectedSpecialtyCodes: [...c.selectedSpecialtyCodes],
    wordCount: Number(c.wordCount), difficulty: c.difficulty as DifficultyLevel,
    includePhrases: c.includePhrases, clueLang: c.clueLang as GameConfig['clueLang'],
    excludedCodes: [...c.excludedCodes], includedCodes: [...c.includedCodes],
    restrictToIncludedCodes: c.restrictToIncludedCodes as boolean | undefined,
    includeDrafts: c.includeDrafts as boolean | undefined,
    allowProvisionalSpecialties: c.allowProvisionalSpecialties as boolean | undefined,
  };
}

/** A short, guarded recipe: never silently regenerate a different board from a shared link. */
export async function createChallengeSpec(
  game: GameInstance,
  corpus: CorpusSnapshot,
  metrics?: { elapsedSec: number; hintsUsed: number }
): Promise<ChallengeSpec> {
  const config = readConfig(game.configSnapshot);
  if (!config) throw new Error('Esta partida no tiene una configuración válida para compartir.');
  const previous=releaseOrigin.get(corpus);
  let regenerated:GameInstance;
  try { regenerated=generateGame(corpus,config); }
  catch(error){
    if(previous)return createChallengeSpec(game,previous,metrics);
    throw error;
  }
  const [boardHash, expectedHash, corpusHash] = await Promise.all([
    fingerprintBoard(game), fingerprintBoard(regenerated), fingerprintCorpus(corpus),
  ]);
  if (regenerated.engineVersion !== game.engineVersion || boardHash !== expectedHash) {
    if(previous)return createChallengeSpec(game,previous,metrics);
    throw new Error('Esta partida pertenece a otra versión o corpus. Genera una partida nueva para compartir el mismo tablero.');
  }
  return {
    version: 2, gameType: game.gameType, seed: game.seed, difficulty: game.difficulty,
    config, sourceMode: corpus.sourceMode, corpusHash, boardHash, engineVersion: game.engineVersion,
    groupId: config.selectedGroupIds.length === 1 ? config.selectedGroupIds[0] : undefined,
    challengerTimeSec: metrics?.elapsedSec, challengerHints: metrics?.hintsUsed,
  };
}

export async function restoreChallengeGame(corpus: CorpusSnapshot, spec: ChallengeSpec): Promise<GameInstance> {
  if (spec.version !== 2 || !spec.config || !spec.boardHash || !spec.corpusHash) {
    throw new Error('Este enlace antiguo no permite verificar el tablero. Pide un nuevo enlace de reto.');
  }
  if (corpus.sourceMode !== spec.sourceMode || await fingerprintCorpus(corpus) !== spec.corpusHash) {
    const previous=releaseOrigin.get(corpus);
    if(previous)return restoreChallengeGame(previous,spec);
    throw new Error('El corpus de este reto no coincide con el disponible. No se ha abierto otro tablero: pide un enlace generado con el corpus actual.');
  }
  const game = generateGame(corpus, spec.config);
  if (game.engineVersion !== spec.engineVersion || await fingerprintBoard(game) !== spec.boardHash) {
    throw new Error('La versión o el tablero de este reto ha cambiado. Pide un nuevo enlace para jugar el mismo tablero.');
  }
  return game;
}

/**
 * Encodes a deterministic board challenge into a clean shareable URL.
 */
export function encodeChallengeUrl(baseUrl: string, spec: ChallengeSpec): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  params.set('challenge', spec.version === 2 ? '2' : '1');
  params.set('type', spec.gameType);
  params.set('seed', spec.seed.trim().slice(0, 64));
  params.set('diff', spec.difficulty);
  if (spec.groupId && spec.groupId !== 'all') {
    params.set('grp', spec.groupId.slice(0, 32));
  }
  if (typeof spec.challengerTimeSec === 'number' && spec.challengerTimeSec > 0) {
    params.set('t', String(Math.round(spec.challengerTimeSec)));
  }
  if (typeof spec.challengerHints === 'number' && spec.challengerHints >= 0) {
    params.set('h', String(Math.round(spec.challengerHints)));
  }
  if (spec.version === 2) {
    if (!spec.config || !spec.corpusHash || !spec.boardHash || !spec.engineVersion || !spec.sourceMode) {
      throw new Error('El reto no tiene todos los datos de verificación.');
    }
    params.set('cfg', JSON.stringify(spec.config));
    params.set('corpus', spec.corpusHash);
    params.set('board', spec.boardHash);
    params.set('engine', spec.engineVersion);
    params.set('source', spec.sourceMode);
  }
  const url = `${cleanBase}?${params.toString()}`;
  if (url.length > MAX_CHALLENGE_URL_LENGTH) {
    throw new Error('La selección de esta partida es demasiado grande para un enlace. Reduce los filtros o comparte una partida nueva.');
  }
  return url;
}

/**
 * Safely parses and validates an incoming challenge query string.
 * Returns null if the query is not a valid challenge link.
 */
export function parseChallengeFromSearch(search: string): ChallengeSpec | null {
  if (!search || search.length > MAX_CHALLENGE_URL_LENGTH) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const version = params.get('challenge');
  if (version !== '1' && version !== '2') return null;

  const rawType = params.get('type') || '';
  const rawSeed = (params.get('seed') || '').trim();
  const rawDiff = params.get('diff') || 'ertaina';

  if (!VALID_GAME_TYPES.has(rawType) || !rawSeed || rawSeed.length > 64) {
    return null;
  }

  const difficulty: DifficultyLevel = VALID_DIFFICULTIES.has(rawDiff)
    ? (rawDiff as DifficultyLevel)
    : 'ertaina';

  const grp = (params.get('grp') || '').trim();
  const rawT = Number(params.get('t'));
  const rawH = Number(params.get('h'));
  let guarded: Partial<ChallengeSpec> = {};
  if (version === '2') {
    let config: GameConfig | null;
    try { config = readConfig(JSON.parse(params.get('cfg') || 'null')); } catch { return null; }
    const corpusHash = params.get('corpus') || '';
    const boardHash = params.get('board') || '';
    const engineVersion = params.get('engine') || '';
    const sourceMode = params.get('source');
    if (!config || config.gameType !== rawType || config.seed !== rawSeed || config.difficulty !== difficulty
      || !HASH_PATTERN.test(corpusHash) || !HASH_PATTERN.test(boardHash)
      || !engineVersion || engineVersion.length > 80 || !['demo', 'oposik'].includes(sourceMode || '')) return null;
    guarded = { version: 2, config, corpusHash, boardHash, engineVersion, sourceMode: sourceMode as CorpusSnapshot['sourceMode'] };
  }

  return {
    ...guarded,
    gameType: rawType as GameType,
    seed: rawSeed,
    difficulty,
    groupId: grp && grp !== 'all' ? grp : undefined,
    challengerTimeSec: Number.isFinite(rawT) && rawT > 0 && rawT < 36000 ? Math.round(rawT) : undefined,
    challengerHints: Number.isFinite(rawH) && rawH >= 0 && rawH < 100 ? Math.round(rawH) : undefined,
  };
}

export function buildChallengeInviteText(params: {
  gameName: string;
  url: string;
  lang: UILang;
  challengerTimeSec?: number;
}): string {
  const timeTag =
    params.challengerTimeSec && params.challengerTimeSec > 0
      ? params.lang === 'eu'
        ? ` Nire marka: ${formatElapsedTime(params.challengerTimeSec)} — gai al zara hobetzeko?`
        : ` Mi marca: ${formatElapsedTime(params.challengerTimeSec)} — ¿eres capaz de superarla?`
      : params.lang === 'eu'
        ? ' Ea nork osatzen duen azkarrago taula bera!'
        : ' ¡A ver quién resuelve antes este mismo tablero!';

  return params.lang === 'eu'
    ? `🎯 Erronka Osahitz-en: ${params.gameName}!${timeTag}\n${params.url}`
    : `🎯 ¡Te reto en Osahitz (${params.gameName})!${timeTag}\n${params.url}`;
}
