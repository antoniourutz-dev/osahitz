import {personal} from '../storage/account';
const KEY = 'osahitz_lexiko_saved_v1';

/** Local bookmarks are not evidence of solving a word in a game. */
export function loadLexikoBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(personal().getItem(KEY) || '[]');
    return Array.isArray(value) ? value.filter((code): code is string => typeof code === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleLexikoBookmark(codes: string[], code: string): string[] {
  if (!code) return codes;
  const set = new Set(codes);
  if (set.has(code)) set.delete(code);
  else set.add(code);
  return [...set];
}

export function saveLexikoBookmarks(codes: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    personal().setItem(KEY, JSON.stringify([...new Set(codes)]));
  } catch {
    throw new Error('No se pudieron guardar las palabras favoritas en este navegador.');
  }
}
