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
import { resolveStudyScopes, BROAD_SPECIALTY_GROUPS } from '../data/oposikAdapter';
import { STUDY_AREAS } from '../data/studyAreas';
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
 * Leaves games pending editorial review and preserves their source metadata.
 * UI language changes titles and instructions, never the default clue language.
 */
export function buildExpressMagazineIssue(
  corpus: CorpusSnapshot,
  opts: ExpressMagazineOptions
): ExpressMagazineResult {
  const seedBase =
    opts.seedBase || `EXP-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  const groupObj = [...STUDY_AREAS, ...BROAD_SPECIALTY_GROUPS].find((g) => g.id === opts.themeGroupId);
  const detail = opts.themeGroupId.startsWith('sp:') ? corpus.specialties.find((sp) => sp.code === opts.themeGroupId.slice(3)) : undefined;
  const selection = resolveStudyScopes([opts.themeGroupId]);
  const themeName = groupObj ? (opts.lang === 'eu' ? groupObj.label_eu : groupObj.label_es) :
    detail ? (opts.lang === 'eu' ? detail.name_eu : detail.name_es) : '';

  const usedGeneralFallback = false;
  const games: GameInstance[] = [];
  const usedCodesAccum: string[] = [];

  for (let i = 0; i < EXPRESS_LINEUP.length; i++) {
    const type = EXPRESS_LINEUP[i];
    const meta = getGameMeta(type);
    const seed = `${seedBase}-P${i + 1}`;
    const title = (opts.lang === 'eu' ? meta.name_eu : meta.name_es) + (themeName ? ' · ' + themeName : '');

    const attempt = (excludePrev: boolean) =>
      generateGame(corpus, {
        gameType: type,
        seed,
        title,
        ...selection,
        wordCount: meta.defaultCount,
        difficulty: opts.difficulty,
        includePhrases: false,
        clueLang: 'eu',
        excludedCodes: excludePrev ? usedCodesAccum : [],
        includedCodes: [],
        allowProvisionalSpecialties: true,
      });

    let built: GameInstance | null = null;
    // Repetition can be allowed within the chosen scope, never outside it.
    try {
      built = attempt(true);
    } catch {
      built = attempt(false);
    }

    if (built) {
      // Express generation prepares material for review; it does not perform linguistic approval.
      const readyGame: GameInstance = {
        ...built,
        editorialState: 'pending',
        editorialNotes:
          opts.lang === 'eu'
            ? `Kuaderno Espresa (${seedBase}) · Oposik/Demo corpusetik sortua`
            : `Cuaderno Exprés (${seedBase}) · Generado para revisión editorial`,
      };
      games.push(readyGame);
      usedCodesAccum.push(...readyGame.sourceTerms.map((t) => t.code));
    }
  }

  const now = new Date().toISOString();
  const themeTitle = themeName || (opts.lang === 'eu' ? 'Osasun Hiztegi Orokorra' : 'Mix Clínico General');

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
        ? `${games.length} denborapasa inprimagarri · Euskara / Gaztelania`
        : `${games.length} pasatiempos imprimibles · Euskera / Castellano`,
    subtitle:
      opts.lang === 'eu'
        ? 'Paperean zein pantailan ebazteko edizioa'
        : 'Edición lista para resolver en papel o pantalla',
    specialties: Array.from(new Set(games.flatMap((g) => g.studyScopeLabels?.[opts.lang] || g.specialties))),
    difficulty: opts.difficulty,
    format: opts.format,
    colorMode: opts.colorMode,
    includeAnswerKey: true,
    allowPedagogicalRepetition: false,
    gameIds: games.map((g) => g.id),
    editorialState: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  return { issue, games, usedGeneralFallback };
}
