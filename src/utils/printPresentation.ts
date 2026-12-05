import type { GameInstance, UILang } from '../types/osasun';

export const PRINT_BRAND = 'Osahitz';
export const PRINT_ACCENT = '00A5BF';

export function sheetLabel(teacher: boolean, lang: UILang): string {
  return teacher ? (lang === 'eu' ? 'IRAKASLEAREN ERANTZUNAK' : 'SOLUCIONARIO DOCENTE')
    : (lang === 'eu' ? 'IKASLEAREN FITXA' : 'FICHA DEL ESTUDIANTE');
}

/** Also cleans legacy saved instructions without changing the saved game. */
export function printInstructions(game: GameInstance, lang: UILang): string {
  if (game.gameType === 'gurutzegrama') return '';
  return (lang === 'eu' ? game.instructions_eu : game.instructions_es)
    .replace(/\s*\((?:azenturik gabe|sin (?:tildes|acentos))\)/gi, '');
}

/** SVG center labels wrap at word boundaries; long compounds can wrap too. */
export function wrapPanalLabel(label: string, width = 12): string[] {
  const words = label.replace(/-/g, '- ').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const word of words) {
    for (let i = 0; i < word.length; i += width) {
      const part = word.slice(i, i + width);
      const last = lines.length - 1;
      if (last >= 0 && lines[last].length + part.length + 1 <= width) lines[last] += ' ' + part;
      else lines.push(part);
    }
  }
  return lines;
}
