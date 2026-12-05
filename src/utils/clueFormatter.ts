import type { UILang } from '../types/osasun';

export interface ParsedClue {
  main: string;
  helperEs: string | null;
}

/**
 * Separates technical bilingual annotations like "[ES: pastilla]" from the main clue text
 * so interactive game boards can present a clean primary clue plus an optional "Ver traducción" helper.
 */
export function parseClueText(rawClue: string): ParsedClue {
  const trimmed = (rawClue || '').trim();
  if (!trimmed) return { main: '', helperEs: null };

  // Match trailing [ES: ...] or (ES: ...) with optional punctuation
  const match = trimmed.match(/^(.*?)\s*[\[(]\s*ES\s*:\s*([^\])]+)\s*[\])]\s*$/i);
  if (!match) {
    return { main: trimmed, helperEs: null };
  }

  const main = match[1].trim();
  const helperEs = match[2].trim();
  if (!main) {
    return { main: helperEs, helperEs: null };
  }
  return { main, helperEs: helperEs || null };
}

/**
 * Translates known engine validation/editorial warnings into the active UI language
 * so Spanish UI does not leak raw Basque database notices.
 */
export function localizeEditorialWarning(warning: string, lang: UILang): string {
  if (lang === 'eu') return warning;
  const w = (warning || '').trim();
  if (w.includes('proposatutako espezialitate-sailkapena')) {
    return 'Algunos términos tienen clasificación de especialidad provisional (pendiente de revisión).';
  }
  if (w.includes('balidatu gabeko') || w.includes('berrikusi')) {
    return 'Algunos elementos lingüísticos incluidos están pendientes de validación editorial.';
  }
  return w;
}
