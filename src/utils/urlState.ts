import type { AppSection, GameType } from '../types/osasun';
import { isAvailableGame } from '../i18n/translations';

export type VisualTabMode = 'dictionary' | 'identify' | 'pairs' | 'crossword' | 'sheets' | 'atlas';

export interface ParsedAppRoute {
  section: AppSection;
  gameType?: GameType;
  visualMode?: VisualTabMode;
  query?: string;
  marathon?:boolean;
}

const PUBLIC_URL_SECTIONS: readonly AppSection[] = ['home','kontsulta','word','soup','rebus','signs','league', 'daily', 'catalog', 'dictionary', 'visual', 'progress', 'play'];
const VALID_VISUAL_MODES: readonly VisualTabMode[] = ['dictionary', 'identify', 'pairs', 'crossword', 'sheets', 'atlas'];

export function parseAppRouteFromSearch(search: string): ParsedAppRoute | null {
  try {
    const params = new URLSearchParams(search || '');
    // Preserve shareable challenge links without interfering with challenge restoration.
    if (params.get('challenge') === '1') return null;

    const rawSection = params.get('section') as AppSection | null;
    if (!rawSection || !PUBLIC_URL_SECTIONS.includes(rawSection)) return null;

    const rawGame = params.get('game') as GameType | null;
    const gameType = rawGame && isAvailableGame(rawGame) ? rawGame : undefined;

    const rawMode = params.get('mode') as VisualTabMode | null;
    const visualMode = rawMode && VALID_VISUAL_MODES.includes(rawMode) ? rawMode : undefined;

    const query = params.get('q')?.trim() || undefined;
    return { section: rawSection, gameType, visualMode, query, ...(rawSection==='play'&&params.get('run')==='marathon'?{marathon:true}:{}) };
  } catch {
    return null;
  }
}

export function buildSectionUrl(
  baseUrl: string,
  route: { section: AppSection; gameType?: GameType; visualMode?: VisualTabMode; query?: string; marathon?: boolean }
): string {
  const url = new URL(baseUrl);
  url.search = '';
  url.hash = '';
  if (route.section !== 'home' && PUBLIC_URL_SECTIONS.includes(route.section)) {
    url.searchParams.set('section', route.section);
    if (route.section === 'play' && route.gameType && isAvailableGame(route.gameType)) {
      url.searchParams.set('game', route.gameType);
      if(route.marathon)url.searchParams.set('run','marathon');
    }
    if (route.section === 'visual' && route.visualMode && VALID_VISUAL_MODES.includes(route.visualMode)) {
      url.searchParams.set('mode', route.visualMode);
    }
    if ((route.section === 'dictionary' || route.section === 'visual') && route.query?.trim()) {
      url.searchParams.set('q', route.query.trim());
    }
  }
  return url.toString();
}

/**
 * Syncs browser address bar for public learning sections so users can bookmark,
 * share, and use browser Back/Forward without altering studio reload flows.
 */
export function syncBrowserUrlForRoute(
  route: { section: AppSection; gameType?: GameType; visualMode?: VisualTabMode; query?: string; marathon?: boolean },
  mode: 'push' | 'replace' = 'replace'
): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    const currentParams = new URLSearchParams(window.location.search);
    if (currentParams.get('challenge') === '1' && route.section === 'play') return;
    const target = buildSectionUrl(`${window.location.origin}${window.location.pathname}`, route);
    if (target === window.location.href) return;
    if (mode === 'push') {
      window.history.pushState({ osahitzSection: route.section }, '', target);
    } else {
      window.history.replaceState({ osahitzSection: route.section }, '', target);
    }
  } catch {
    // Ignore history API restrictions in embedded/sandboxed contexts.
  }
}
