import type { DifficultyLevel, GameType, UILang } from '../types/osasun';
import { formatElapsedTime } from '../storage/playerProgress';

const VALID_GAME_TYPES: ReadonlySet<string> = new Set<GameType>([
  'gurutzegrama',
  'hitz_multzoak',
  'hexahitz',
  'osasunmetro',
  'hitzkodea',
  'hitzsudokua',
  'hitzeraikuntza',
  'aditz_zirkuitua',
  'hitzizarrak',
  'hitzlabirintoa',
  'osasun_roskoa',
  'osasun_espedientea',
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
}

/**
 * Encodes a deterministic board challenge into a clean shareable URL.
 */
export function encodeChallengeUrl(baseUrl: string, spec: ChallengeSpec): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  params.set('challenge', '1');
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
  return `${cleanBase}?${params.toString()}`;
}

/**
 * Safely parses and validates an incoming challenge query string.
 * Returns null if the query is not a valid challenge link.
 */
export function parseChallengeFromSearch(search: string): ChallengeSpec | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (params.get('challenge') !== '1') return null;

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

  return {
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
    ? `🎯 Erronka Osasun Jokoak-en: ${params.gameName}!${timeTag}\n${params.url}`
    : `🎯 ¡Te reto en Osasun Jokoak (${params.gameName})!${timeTag}\n${params.url}`;
}
