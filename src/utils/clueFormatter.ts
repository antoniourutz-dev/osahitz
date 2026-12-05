import type { ClueLang, UILang } from '../types/osasun';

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

  // Old saved games embedded the translation in one string. Balance the
  // annotation delimiters so meanings such as "cita (acepción asistencial)"
  // remain intact. An ES-only annotation is never a Basque definition.
  const marker = /[\[(]\s*ES\s*:\s*/gi;
  for (const match of trimmed.matchAll(marker)) {
    const start = match.index!;
    const opening = trimmed[start];
    const closing = opening === '[' ? ']' : ')';
    let depth = 1;
    for (let i = start + 1; i < trimmed.length; i++) {
      if (trimmed[i] === opening) depth++;
      if (trimmed[i] !== closing || --depth !== 0) continue;
      if (!/^[\s.]*$/.test(trimmed.slice(i + 1))) break;
      const helperEs = trimmed.slice(start + match[0].length, i).trim();
      return { main: trimmed.slice(0, start).trim(), helperEs: helperEs || null };
    }
  }
  return { main: trimmed, helperEs: null };
}

export interface ClueTextSource {
  clue: string;
  definition_eu?: string;
  translation_es?: string;
}

/** Read structured clues, retaining support for older library/JSON snapshots. */
export function getClueParts(source: string | ClueTextSource, clueLang?: ClueLang): ParsedClue {
  if (typeof source === 'string') return parseClueText(source);
  const legacy = parseClueText(source.clue);
  return {
    main: clueLang !== 'es' && source.definition_eu !== undefined
      ? source.definition_eu.trim()
      : legacy.main,
    helperEs: (source.translation_es ?? legacy.helperEs)?.trim() || null,
  };
}

/** The same explicit language policy is used on paper and in the preview. */
export function formatClueText(source: string | ClueTextSource, clueLang: ClueLang = 'eu'): string {
  const { main, helperEs } = getClueParts(source, clueLang);
  if (!main) return '';
  return clueLang === 'bilingual' && helperEs ? `${main} (ES: ${helperEs})` : main;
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
