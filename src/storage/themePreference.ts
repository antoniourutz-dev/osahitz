export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'osahitz_theme_v1';

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'auto';
}

export function loadThemePreference(storage?: Pick<Storage, 'getItem'>): ThemePreference {
  try {
    const source = storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = source?.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveThemePreference(pref: ThemePreference, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const target = storage || (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Theme preference is optional and must never disrupt gameplay.
  }
}

export function resolveTheme(pref: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function nextThemePreference(current: ThemePreference): ThemePreference {
  if (current === 'auto') return 'dark';
  if (current === 'dark') return 'light';
  return 'auto';
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemeToDocument(pref: ThemePreference, systemPrefersDark = getSystemPrefersDark()): ResolvedTheme {
  const resolved = resolveTheme(pref, systemPrefersDark);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.themePref = pref;
    root.style.colorScheme = resolved;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.content = resolved === 'dark' ? '#0F181C' : '#0D7A82';
    }
  }
  return resolved;
}
