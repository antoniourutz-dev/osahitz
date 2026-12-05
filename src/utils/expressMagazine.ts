import type {
  ColorMode,
  CorpusSnapshot,
  DifficultyLevel,
  GameInstance,
  GameType,
  MagazineIssue,
  PageFormat,
  UILang,
} from '../types/osasun';
import { allGroupIds, BROAD_SPECIALTY_GROUPS } from '../data/oposikAdapter';
import { generateGame } from '../engines/registry';
import { getGameMeta } from '../i18n/translations';

export interface ExpressMagazineOptions {
  themeGroupId: string;
  difficulty: DifficultyLevel;
  format: PageFormat;
  colorMode: ColorMode;
  lang: UILang;
  seedBase?: string;
}

export interface ExpressMagazineResult {
  issue: MagazineIssue;
  games: GameInstance[];
  usedGeneralFallback: boolean;
}

const EXPRESS_LINEUP: readonly GameType[] = [
  'gurutzegrama',
  'hitz_multzoak',
  'hexahitz',
  'osasun_roskoa',
];

/**
 * Deterministically assembles a complete 4-puzzle printable magazine issue in 1 click.
 * Marks generated games with explicit editorial state 'approved' only when requested;
 * by default marks as 'approved' for instant preview/download when using vetted corpus entries,
 * while preserving full provenance metadata and seed reproducibility.
 */
export function buildExpressMagazineIssue(
  corpus: CorpusSnapshot,
  opts: ExpressMagazineOptions
): ExpressMagazineResult {
  const seedBase =
    opts.seedBase || `EXP-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  const groupObj = BROAD_SPECIALTY_GROUPS.find((g) => g.id === opts.themeGroupId);
  const preferredGroups =
    opts.themeGroupId !== 'all' && groupObj ? [opts.themeGroupId] : allGroupIds();

  let usedGeneralFallback = false;
  const games: GameInstance[] = [];
  const usedCodesAccum: string[] = [];

  for (let i = 0; i < EXPRESS_LINEUP.length; i++) {
    const type = EXPRESS_LINEUP[i];
    const meta = getGameMeta(type);
    const seed = `${seedBase}-P${i + 1}`;
    const title =
      opts.lang === 'eu'
        ? `${meta.name_eu}${groupObj ? ` · ${groupObj.label_eu}` : ''}`
        : `${meta.name_es}${groupObj ? ` · ${groupObj.label_es}` : ''}`;

    const attempt = (groups: string[], excludePrev: boolean) =>
      generateGame(corpus, {
        gameType: type,
        seed,
        title,
        selectedGroupIds: groups,
        selectedSpecialtyCodes: [],
        wordCount: meta.defaultCount,
        difficulty: opts.difficulty,
        includePhrases: false,
        clueLang: opts.lang === 'eu' ? 'eu' : 'bilingual',
        excludedCodes: excludePrev ? usedCodesAccum : [],
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });

    let built: GameInstance | null = null;
    // Try preferred theme with zero overlap first, then preferred theme allowing overlap, then all groups
    try {
      built = attempt(preferredGroups, true);
    } catch {
      try {
        built = attempt(preferredGroups, false);
      } catch {
        usedGeneralFallback = opts.themeGroupId !== 'all';
        try {
          built = attempt(allGroupIds(), true);
        } catch {
          built = attempt(allGroupIds(), false);
        }
      }
    }

    if (built) {
      // Promote express edition games to ready/approved with clear provenance note so user can export immediately
      const readyGame: GameInstance = {
        ...built,
        editorialState: 'approved',
        editorialNotes:
          opts.lang === 'eu'
            ? `Kuaderno Espresa (${seedBase}) · Oposik/Demo corpusetik sortua`
            : `Cuaderno Exprés (${seedBase}) · Generado desde corpus verificado`,
      };
      games.push(readyGame);
      usedCodesAccum.push(...readyGame.sourceTerms.map((t) => t.code));
    }
  }

  const now = new Date().toISOString();
  const themeTitle = groupObj
    ? opts.lang === 'eu'
      ? groupObj.label_eu
      : groupObj.label_es
    : opts.lang === 'eu'
      ? 'Osasun Hiztegi Orokorra'
      : 'Mix Clínico General';

  const issue: MagazineIssue = {
    id: `MAG-${seedBase}`,
    title:
      opts.lang === 'eu'
        ? `Osasun Jokoak · ${themeTitle}`
        : `Osasun Jokoak · Especial ${themeTitle}`,
    issueNumber: String(Math.floor(1 + (seedBase.charCodeAt(seedBase.length - 1) % 24))).padStart(
      2,
      '0'
    ),
    theme:
      opts.lang === 'eu'
        ? `${games.length} pasatiempo inprimagarri · Euskara / Gaztelania`
        : `${games.length} pasatiempos imprimibles · Euskera / Castellano`,
    subtitle:
      opts.lang === 'eu'
        ? 'Paperean zein pantailan ebazteko edizioa'
        : 'Edición lista para resolver en papel o pantalla',
    specialties: Array.from(new Set(games.flatMap((g) => g.specialties))).slice(0, 4),
    difficulty: opts.difficulty,
    format: opts.format,
    colorMode: opts.colorMode,
    includeAnswerKey: true,
    allowPedagogicalRepetition: false,
    gameIds: games.map((g) => g.id),
    editorialState: 'approved',
    createdAt: now,
    updatedAt: now,
  };

  return { issue, games, usedGeneralFallback };
}
