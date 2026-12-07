import { PRINT_BRAND, PRINT_ACCENT, sheetLabel, printInstructions } from '../utils/printPresentation';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  HeightRule,
  ImageRun,
  LineRuleType,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  type ISectionOptions,
} from 'docx';
import type {
  GameInstance,
  MagazineIssue,
  PrintSettings,
  UILang,
} from '../types/osasun';
import { validateCrosswordBoard } from '../engines/crosswordEngine';
import { getGameMeta, UI_COPY } from '../i18n/translations';
import { formatClueText } from '../utils/clueFormatter';
import { assertGameExportable } from './exportValidation';
import type { VisualMagazinePage } from '../types/osasun';
import { resolveVisualMagazinePage, validateVisualMagazinePages, visualPageTitle } from '../data/visualMagazine';
import { crosswordCells as visualCells, visualCredits } from '../data/visualLexicon';
import { loadVisualMagazineImages, visualImage, type VisualImageMap } from './visualImages';

export interface WordExportOptions {
  teacher: boolean;
  settings: PrintSettings;
  lang: UILang;
}

const NONE_BORDER = { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' } as const;
const NO_TABLE_BORDERS = {
  top: NONE_BORDER,
  bottom: NONE_BORDER,
  left: NONE_BORDER,
  right: NONE_BORDER,
  insideHorizontal: NONE_BORDER,
  insideVertical: NONE_BORDER,
};

function solidBorder(color = '000000', size = 9) {
  return { style: BorderStyle.SINGLE, size, color } as const;
}

function fourBorders(border: { style: (typeof BorderStyle)[keyof typeof BorderStyle]; size: number; color: string }) {
  return { top: border, bottom: border, left: border, right: border };
}

function getWordColors(colorMode: PrintSettings['colorMode']) {
  if (colorMode === 'bw') {
    return {
      ink: '000000',
      muted: '4A4A4A',
      accent: '000000',
      answer: '000000',
      fillSoft: 'EEEEEE',
    };
  }
  return {
    ink: '172026',
    muted: '52626D',
    accent: PRINT_ACCENT,
    answer: '0E4D52',
    fillSoft: 'E8F4F3',
  };
}

function pageDimensions(format: PrintSettings['format']) {
  // Exact ISO 216 dimensions in DXA (1 mm = 56.6929 DXA)
  if (format === 'A5') {
    return { width: 8391, height: 11906, margin: 567, contentWidth: 8391 - 1134 };
  }
  return { width: 11906, height: 16838, margin: 685, contentWidth: 11906 - 1370 };
}

/**
 * Builds native editable Word paragraphs and tables for a single GameInstance.
 * Adapted from SUSTRAI's hitzbira-export.js with crisp #000000 borders (w:sz="9")
 * and strict zero-answer student safety.
 */
function buildGameWordBlocks(
  game: GameInstance,
  options: WordExportOptions
): (Paragraph | Table)[] {
  assertGameExportable(game);
  const colors = getWordColors(options.settings.colorMode);
  const dims = pageDimensions(options.settings.format);
  const meta = getGameMeta(game.gameType);
  const diffLabel = UI_COPY[options.lang].difficulty[game.difficulty];
  const metaParts = [`ID ${game.id}`];
  if (game.editorialState !== 'approved') metaParts.push(options.lang === 'eu' ? 'ZIRRIBORROA' : 'BORRADOR');
  if (options.settings.showDifficulty) metaParts.push(diffLabel);
  const scopeLabels = game.studyScopeLabels?.[options.lang] || game.specialties;
  if (options.settings.showSpecialty && scopeLabels.length) metaParts.push(scopeLabels.join(', '));
  if (options.settings.showProvenance) metaParts.push(game.sourceMode === 'demo' ? 'Demo corpusa' : 'Osahitz');

  const run = (text: string, opts: Record<string, unknown> = {}) =>
    new TextRun({ text, font: 'Arial', size: 19, color: colors.ink, ...opts });

  const para = (children: TextRun[], opts: Record<string, unknown> = {}) =>
    new Paragraph({ children, spacing: { before: 0, after: 90 }, ...opts });

  const sheetKind = options.teacher
    ? options.lang === 'eu'
      ? 'SOLUZIONARIOA · IRAKASLEA'
      : 'SOLUCIONARIO · DOCENTE'
    : options.lang === 'eu'
      ? 'IKASLEAREN FITXA'
      : 'FICHA DEL ESTUDIANTE';

  const blocks: (Paragraph | Table)[] = [
    new Table({
      width: { size: dims.contentWidth, type: WidthType.DXA },
      columnWidths: [Math.floor(dims.contentWidth * .5), Math.ceil(dims.contentWidth * .5)],
      layout: TableLayoutType.FIXED, borders: NO_TABLE_BORDERS,
      rows: [new TableRow({ children: [
        new TableCell({ shading: { fill: colors.accent }, borders: fourBorders(NONE_BORDER),
          children: [para([run(PRINT_BRAND, { bold: true, size: 40, color: 'FFFFFF' })]),
            para([run('OSASUN EUSKARA IKASTEKO', { bold: true, size: 13, color: 'FFFFFF' })])] }),
        new TableCell({ shading: { fill: colors.accent }, borders: fourBorders(NONE_BORDER), verticalAlign: VerticalAlign.CENTER,
          children: [para([run(sheetLabel(options.teacher, options.lang), { bold: true, size: 17, color: 'FFFFFF' })], { alignment: AlignmentType.RIGHT })] }),
      ] })],
    }),
    para([run(metaParts.join('  ·  '), { size: 15, color: colors.muted })], { spacing: { before: 100, after: 100 } }),
    para([run(game.title, { bold: true, size: 34 })], { alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 60, after: 180 } }),
    ...(printInstructions(game, options.lang) ? [para([run(printInstructions(game, options.lang))])] : []),
  ];

  const border = solidBorder('000000', 9);

  switch (game.board.kind) {
    case 'hitz_loturak': {
      const board=game.board;
      blocks.push(para([run((options.lang==='eu'?'Hasiera: ':'Inicio: ')+board.startClue,{bold:true})]));
      blocks.push(para([run(options.teacher?board.solutionOrder.join(' - '):board.tiles.map(()=> '____').join(' - '))]));
      const tiles=options.teacher?board.solutionOrder.map(id=>board.tiles.find(t=>t.id===id)!):board.tiles;
      const left=Math.floor(dims.contentWidth*.36);
      blocks.push(new Table({width:{size:dims.contentWidth,type:WidthType.DXA},columnWidths:[left,dims.contentWidth-left],layout:TableLayoutType.FIXED,
        rows:tiles.map(tile=>new TableRow({cantSplit:true,children:[
          new TableCell({borders:fourBorders(border),children:[para([run(tile.id+' · '+tile.term,{bold:true})])]}),
          new TableCell({borders:fourBorders(border),children:[para([run(tile.nextClue||(options.lang==='eu'?'AMAIERA':'FIN'))])]})
        ]}))}));
      break;
    }
    case 'kontsulta': {
      const board=game.board;
      board.cards.forEach((card,i)=>{
        blocks.push(para([run((i+1)+'. '+(options.lang==='eu'?card.title_eu:card.title_es)+' · '+card.level,{bold:true})],{keepNext:true,spacing:{before:200,after:90}}));
        blocks.push(para([run(options.lang==='eu'?card.context_eu:card.context_es)]));
        card.turns.forEach(t=>blocks.push(para([run((options.lang==='eu'?t.speaker_eu:t.speaker_es)+': ',{bold:true}),run(t.text_eu)])));
        blocks.push(para([run((options.lang==='eu'?card.target_speaker_eu:card.target_speaker_es)+': ',{bold:true}),run(options.teacher?card.answer:'________________')]));
        blocks.push(para([run(options.lang==='eu'?card.prompt_eu:card.prompt_es,{bold:true})]));
        card.options.forEach((o,j)=>blocks.push(para([run((options.teacher&&o===card.answer?'[X] ':'[ ] ')+String.fromCharCode(65+j)+'. '+o)])));
        if(options.teacher)blocks.push(para([run(options.lang==='eu'?card.explanation_eu:card.explanation_es)]));
        blocks.push(para([run(card.source,{size:15,color:colors.muted})]));
      });
      break;
    }
    case 'gurutzegrama': {
      const board = game.board;
      const cells = validateCrosswordBoard(board, game.clueLang);
      const cellSize = Math.min(
        480,
        Math.max(250, Math.floor((dims.contentWidth - 120) / board.grid_cols))
      );

      const rows = Array.from({ length: board.grid_rows }, (_, r) => {
        return new TableRow({
          cantSplit: true,
          height: { value: cellSize, rule: HeightRule.EXACT },
          children: Array.from({ length: board.grid_cols }, (_, c) => {
            const cell = cells.get(`${r},${c}`);
            const active = Boolean(cell);
            return new TableCell({
              width: { size: cellSize, type: WidthType.DXA },
              borders: fourBorders(active ? border : NONE_BORDER),
              margins: { top: 0, bottom: 0, left: 18, right: 18 },
              shading: { fill: active && options.teacher ? colors.fillSoft : 'FFFFFF' },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  children: [
                    run(cell?.number ? String(cell.number) : '', {
                      size: 12,
                      bold: true,
                      color: colors.muted,
                    }),
                  ],
                  spacing: { before: 0, after: 0, line: 120, lineRule: LineRuleType.EXACT },
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    // STRICT STUDENT SAFETY: empty string when teacher === false
                    run(active && options.teacher ? cell!.letter : '', {
                      size: 20,
                      bold: true,
                      color: colors.answer,
                    }),
                  ],
                  spacing: { before: 0, after: 0, line: 190, lineRule: LineRuleType.EXACT },
                }),
              ],
            });
          }),
        });
      });

      blocks.push(
        new Table({
          width: { size: cellSize * board.grid_cols, type: WidthType.DXA },
          columnWidths: Array(board.grid_cols).fill(cellSize),
          alignment: AlignmentType.CENTER,
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows,
        })
      );

      const dirs: ['H' | 'V', string][] = [
        ['H', options.lang === 'eu' ? 'Horizontalak' : 'Horizontales'],
        ['V', options.lang === 'eu' ? 'Bertikalak' : 'Verticales'],
      ];
      for (const [dir, heading] of dirs) {
        blocks.push(
          para([run(heading, { bold: true, size: 20, color: colors.accent })], {
            spacing: { before: 160, after: 60 },
            keepNext: true,
          })
        );
        const list = board.entries
          .filter((e) => e.dir === dir)
          .sort((a, b) => a.number - b.number);
        for (const w of list) {
          blocks.push(
            para(
              [
                run(`${w.number}. `, { bold: true, color: colors.accent }),
                run(formatClueText(w, game.clueLang)),
                run(` (${w.word.length})`, { size: 16, color: colors.muted }),
                ...(options.teacher
                  ? [run(`  ·  ${w.word}`, { bold: true, color: colors.answer })]
                  : []),
              ],
              { spacing: { after: 60 }, keepLines: true }
            )
          );
        }
      }
      break;
    }

    case 'hitz_multzoak': {
      const board = game.board;
      const colW = Math.floor(dims.contentWidth / 4);
      const rows = [0, 1, 2, 3].map(
        (r) =>
          new TableRow({
            cantSplit: true,
            height: { value: 780, rule: HeightRule.ATLEAST },
            children: [0, 1, 2, 3].map((c) => {
              const tile = board.tiles[r * 4 + c];
              const grp = board.groups.find((g) => g.id === tile.groupId);
              return new TableCell({
                width: { size: colW, type: WidthType.DXA },
                borders: fourBorders(border),
                shading: { fill: options.teacher ? colors.fillSoft : 'FFFFFF' },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 80, bottom: 80, left: 80, right: 80 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      run(options.teacher && grp ? `[${grp.patternMark}]` : '[   ]', {
                        size: 14,
                        bold: true,
                        color: colors.muted,
                      }),
                    ],
                    spacing: { after: 40 },
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [run(tile.label.toUpperCase(), { bold: true, size: 19 })],
                    spacing: { after: 0 },
                  }),
                ],
              });
            }),
          })
      );

      blocks.push(
        new Table({
          width: { size: colW * 4, type: WidthType.DXA },
          columnWidths: [colW, colW, colW, colW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows,
        })
      );

      blocks.push(para([run('')], { spacing: { before: 120 } }));
      (['I', 'II', 'III', 'IV'] as const).forEach((mark, idx) => {
        const g = board.groups[idx];
        blocks.push(
          para(
            options.teacher && g
              ? [
                  run(`${mark}. ${g.title_eu} (${g.title_es}): `, {
                    bold: true,
                    color: colors.accent,
                  }),
                  run(g.terms.map((t) => `${t.lemma_eu} (${t.meaning_es})`).join(' · ')),
                ]
              : [
                  run(`${mark}. ____________________________________________________________`, {
                    color: colors.ink,
                  }),
                ]
          )
        );
      });
      break;
    }

    case 'hitzsudokua': {
      const board = game.board;
      board.concepts.forEach((c) => {
        blocks.push(
          para([
            run(`[${c.symbol}] `, { bold: true, color: colors.accent }),
            run(`${c.lemma_eu}  ↔  ${c.meaning_es}`),
          ])
        );
      });

      const colW = Math.floor(dims.contentWidth / 4);
      const thick = solidBorder('000000', 16);
      const thin = solidBorder('444444', 6);
      const rows = [0, 1, 2, 3].map(
        (r) =>
          new TableRow({
            cantSplit: true,
            height: { value: 920, rule: HeightRule.ATLEAST },
            children: [0, 1, 2, 3].map((c) => {
              const cell = board.cells.find((x) => x.r === r && x.c === c)!;
              const concept = board.concepts.find((k) => k.symbol === cell.solutionSymbol)!;
              const show = cell.given || options.teacher;
              const text = show
                ? `[${concept.symbol}] ${
                    cell.displayLang === 'eu' ? concept.shortLabel_eu : concept.shortLabel_es
                  }`
                : '';
              return new TableCell({
                width: { size: colW, type: WidthType.DXA },
                borders: {
                  top: r === 0 || r === 2 ? thick : thin,
                  bottom: r === 3 ? thick : thin,
                  left: c === 0 || c === 2 ? thick : thin,
                  right: c === 3 ? thick : thin,
                },
                shading: { fill: cell.given ? colors.fillSoft : 'FFFFFF' },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      run(text, {
                        bold: cell.given,
                        color: cell.given ? colors.ink : colors.answer,
                      }),
                    ],
                  }),
                ],
              });
            }),
          })
      );
      blocks.push(
        new Table({
          width: { size: colW * 4, type: WidthType.DXA },
          columnWidths: [colW, colW, colW, colW],
          layout: TableLayoutType.FIXED,
          rows,
        })
      );
      break;
    }

    case 'hitzlabirintoa': {
      const board = game.board;
      const colW = Math.floor(dims.contentWidth / board.cols);
      blocks.push(
        para([
          run(options.lang === 'eu' ? board.rule_eu : board.rule_es, {
            bold: true,
            color: colors.accent,
          }),
        ])
      );
      const rows = Array.from({ length: board.rows }, (_, r) =>
        new TableRow({
          cantSplit: true,
          height: { value: 820, rule: HeightRule.ATLEAST },
          children: Array.from({ length: board.cols }, (_, c) => {
            const cell = board.cells.find((x) => x.r === r && x.c === c)!;
            const highlight = options.teacher && cell.inSolutionPath;
            return new TableCell({
              width: { size: colW, type: WidthType.DXA },
              borders: fourBorders(border),
              shading: { fill: highlight ? colors.fillSoft : 'FFFFFF' },
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    ...(cell.isStart
                      ? [run('IRTEERA / SALIDA\n', { size: 12, bold: true, color: colors.accent })]
                      : []),
                    ...(cell.isGoal
                      ? [run('HELMUGA / META\n', { size: 12, bold: true, color: colors.accent })]
                      : []),
                    run(cell.lemma_eu, { bold: highlight }),
                  ],
                }),
              ],
            });
          }),
        })
      );
      blocks.push(
        new Table({
          width: { size: colW * board.cols, type: WidthType.DXA },
          columnWidths: Array(board.cols).fill(colW),
          layout: TableLayoutType.FIXED,
          rows,
        })
      );
      break;
    }

    case 'hitzkodea': {
      for (const row of game.board.rows) {
        blocks.push(para([
          run(`${row.index}. `, { bold: true }),
          run(formatClueText(row, game.clueLang)),
          run(` (${options.lang === 'eu' ? 'hartu letra' : 'extrae la letra'} ${row.extractIndex + 1})`, {
            size: 16,
            color: colors.muted,
          }),
        ], { keepNext: true, spacing: { before: 150, after: 60 } }));
        const cellWidth = Math.min(420, Math.floor(dims.contentWidth / row.word.length));
        blocks.push(new Table({
          width: { size: cellWidth * row.word.length, type: WidthType.DXA },
          columnWidths: Array(row.word.length).fill(cellWidth),
          layout: TableLayoutType.FIXED,
          rows: [new TableRow({
            cantSplit: true,
            height: { value: 380, rule: HeightRule.ATLEAST },
            children: Array.from(row.word).map((letter, index) => {
              const marked = index === row.extractIndex;
              return new TableCell({
                width: { size: cellWidth, type: WidthType.DXA },
                borders: fourBorders(solidBorder(colors.ink, marked ? 18 : 9)),
                shading: { fill: marked ? colors.fillSoft : 'FFFFFF' },
                verticalAlign: VerticalAlign.CENTER,
                children: [para([run(options.teacher ? letter : '\u00a0', {
                  bold: true,
                  color: colors.ink,
                })], { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 } })],
              });
            }),
          })],
        }));
      }
      blocks.push(para([
        run(options.lang === 'eu' ? 'KODE SEKRETUA: ' : 'PALABRA CLAVE: ', { bold: true }),
        run(options.teacher ? `${game.board.targetWord} (${game.board.targetMeaningEs})` : '_ '.repeat(game.board.targetWord.length), { bold: true, size: 22 }),
      ], { spacing: { before: 180 } }));
      break;
    }

    default: {
      // Structured native Word table for all remaining puzzle mechanics
      // (Hitzeraikuntza, Hexahitz, Osasunmetro, Aditz Zirkuitua, Hitzizarrak, Rosco, Espedientea)
      if (game.board.kind === 'hitzeraikuntza') {
        blocks.push(
          para(
            [
              run(
                `${options.lang === 'eu' ? 'Zatien bankua' : 'Banco de fragmentos'}:  `,
                { bold: true, color: colors.accent }
              ),
              run(game.board.pool.map((f) => `[${f.text}]`).join('  ')),
            ],
            { spacing: { after: 160 } }
          )
        );
      }
      if (game.board.kind === 'aditz_zirkuitua') {
        blocks.push(
          para(
            [
              run(`${options.lang === 'eu' ? 'Aditzak' : 'Verbos'}:  `, {
                bold: true,
                color: colors.accent,
              }),
              run(game.board.verbs.map((v, i) => `${String.fromCharCode(65 + i)}. ${v}`).join('   ·   ')),
            ],
            { spacing: { after: 160 } }
          )
        );
      }

      const col1 = Math.floor(dims.contentWidth * 0.14);
      const col2 = Math.floor(dims.contentWidth * 0.56);
      const col3 = dims.contentWidth - col1 - col2;

      const headerRow = new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: col1, type: WidthType.DXA },
            borders: fourBorders(border),
            shading: { fill: colors.fillSoft },
            children: [para([run('#', { bold: true })])],
          }),
          new TableCell({
            width: { size: col2, type: WidthType.DXA },
            borders: fourBorders(border),
            shading: { fill: colors.fillSoft },
            children: [
              para([run(options.lang === 'eu' ? 'Pista / Ataza' : 'Pista / Consigna', { bold: true })]),
            ],
          }),
          new TableCell({
            width: { size: col3, type: WidthType.DXA },
            borders: fourBorders(border),
            shading: { fill: colors.fillSoft },
            children: [
              para([run(options.lang === 'eu' ? 'Erantzuna' : 'Respuesta', { bold: true })]),
            ],
          }),
        ],
      });

      const dataRows = game.clues.map(
        (cl) =>
          new TableRow({
            cantSplit: true,
            height: { value: 520, rule: HeightRule.ATLEAST },
            children: [
              new TableCell({
                width: { size: col1, type: WidthType.DXA },
                borders: fourBorders(border),
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                children: [para([run(cl.label, { bold: true, color: colors.accent })])],
              }),
              new TableCell({
                width: { size: col2, type: WidthType.DXA },
                borders: fourBorders(border),
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                children: [para([run(formatClueText(cl, game.clueLang))])],
              }),
              new TableCell({
                width: { size: col3, type: WidthType.DXA },
                borders: fourBorders(border),
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                shading: { fill: options.teacher ? colors.fillSoft : 'FFFFFF' },
                children: [
                  para([
                    run(options.teacher ? cl.original : '', {
                      bold: true,
                      color: colors.answer,
                    }),
                  ]),
                ],
              }),
            ],
          })
      );

      blocks.push(
        new Table({
          width: { size: dims.contentWidth, type: WidthType.DXA },
          columnWidths: [col1, col2, col3],
          layout: TableLayoutType.FIXED,
          rows: [headerRow, ...dataRows],
        })
      );

      break;
    }
  }

  return blocks;
}

export function buildGameWordDocument(game: GameInstance, options: WordExportOptions): Document {
  const dims = pageDimensions(options.settings.format);
  const colors = getWordColors(options.settings.colorMode);

  const header = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: PRINT_BRAND,
            font: 'Arial',
            size: 14,
            color: colors.muted,
          }),
        ],
      }),
    ],
  });

  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: `${PRINT_BRAND}  ·  `,
            font: 'Arial',
            size: 14,
            color: colors.muted,
          }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: 'Arial',
            size: 14,
            color: colors.muted,
          }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'Osahitz',
    title: `${options.settings.collectionName} · ${game.title}`,
    description: options.teacher ? 'Solucionario docente' : 'Ficha del estudiante',
    sections: [
      {
        properties: {
          page: {
            size: { width: dims.width, height: dims.height },
            margin: {
              top: dims.margin,
              bottom: dims.margin,
              left: dims.margin,
              right: dims.margin,
            },
          },
        },
        headers: { default: header },
        footers: { default: footer },
        children: buildGameWordBlocks(game, options),
      },
    ],
  });
}

export async function buildGameWordBuffer(
  game: GameInstance,
  options: WordExportOptions
): Promise<Uint8Array> {
  const doc = buildGameWordDocument(game, options);
  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}

export async function downloadGameWord(
  game: GameInstance,
  options: WordExportOptions
): Promise<void> {
  const doc = buildGameWordDocument(game, options);
  const blob = await Packer.toBlob(doc);
  const suffix = options.teacher ? 'soluzioak' : 'ikaslea';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${game.id}-${game.gameType}-${suffix}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/**
 * Exports a complete editable Word Magazine (.docx) with cover, TOC, student puzzles, and answer key.
 */
function buildVisualWordBlocks(page:VisualMagazinePage,settings:PrintSettings,lang:UILang,teacher:boolean,images?:VisualImageMap):(Paragraph|Table)[]{
 const {cards,board}=resolveVisualMagazinePage(page),dims=pageDimensions(settings.format),a5=settings.format==='A5',colors=getWordColors(settings.colorMode);
 const blocks:(Paragraph|Table)[]=[new Paragraph({children:[new TextRun({text:settings.collectionName+' · '+visualPageTitle(page,lang),bold:true,size:24,color:colors.ink})],spacing:{after:100}}),new Paragraph({children:[new TextRun({text:(teacher?(lang==='eu'?'Erantzunak':'Soluciones'):(lang==='eu'?'Idatzi hitzak euskaraz':'Escribe las palabras en euskera'))+' · '+(lang==='eu'?'Laneko zirriborroa':'Borrador didáctico'),size:17,color:colors.muted})],spacing:{after:100}})];
 const border=fourBorders(solidBorder('555555',4));
 if(board){
  const cells=visualCells(board,{},teacher),width=Math.min(a5?255:340,Math.floor(dims.contentWidth/board.cols));
  const rows=Array.from({length:board.rows},(_,r)=>new TableRow({cantSplit:true,height:{value:width,rule:HeightRule.EXACT},children:Array.from({length:board.cols},(_,c)=>{
   const cell=cells.get(r+','+c);return new TableCell({width:{size:width,type:WidthType.DXA},borders:cell?border:fourBorders(NONE_BORDER),margins:{top:0,bottom:0,left:5,right:5},verticalAlign:VerticalAlign.CENTER,children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:(cell?.number?String(cell.number)+' ':'')+(teacher?cell?.letter||'':''),size:11})],spacing:{before:0,after:0}})]});
  })}));
  blocks.push(new Table({rows,columnWidths:Array(board.cols).fill(width),width:{size:width*board.cols,type:WidthType.DXA},layout:TableLayoutType.FIXED,borders:NO_TABLE_BORDERS}));
 }
 const items=board?board.entries.map(e=>({card:e.card,label:e.number+' '+e.dir})):cards.map((card,i)=>({card,label:String(i+1)}));
 const img=board?(a5?42:62):(a5?67:88),width=Math.floor(dims.contentWidth/2);
 const rows:TableRow[]=[];for(let i=0;i<items.length;i+=2){
  rows.push(new TableRow({cantSplit:true,children:Array.from({length:2},(_,j)=>{
   const item=items[i+j];if(!item)return new TableCell({children:[new Paragraph('')],borders:fourBorders(NONE_BORDER),width:{size:width,type:WidthType.DXA}});
   return new TableCell({width:{size:width,type:WidthType.DXA},borders:border,margins:{top:50,bottom:50,left:80,right:80},children:[
    new Paragraph({children:[new TextRun({text:item.label,size:14,bold:true})],spacing:{after:0}}),
    new Paragraph({alignment:AlignmentType.CENTER,children:[new ImageRun({type:'png',data:visualImage(images,item.card.id),transformation:{width:img,height:img}})],spacing:{before:0,after:0}}),
    new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:teacher?item.card.eu:'____________________',size:18,bold:teacher})],spacing:{before:0,after:20}})
   ]});
  })}));
 }
 blocks.push(new Table({rows,columnWidths:[width,width],width:{size:dims.contentWidth,type:WidthType.DXA},layout:TableLayoutType.FIXED,borders:NO_TABLE_BORDERS}));
 for(const line of visualCredits(cards,true))blocks.push(new Paragraph({children:[new TextRun({text:line,size:13,color:colors.muted})],spacing:{before:0,after:0}}));
 return blocks;
}

export function buildMagazineWordDocument(
  issue: MagazineIssue,
  games: GameInstance[],
  settings: PrintSettings,
  lang: UILang,
  visualImages?:VisualImageMap
): Document {
  const visualPages=issue.visualPages||[];validateVisualMagazinePages(issue.visualPages);
  for(const p of visualPages)for(const card of resolveVisualMagazinePage(p).cards)visualImage(visualImages,card.id);
  const effectiveSettings: PrintSettings = {
    ...settings,
    format: issue.format,
    colorMode: issue.colorMode,
  };
  const dims = pageDimensions(issue.format);
  const colors = getWordColors(issue.colorMode);

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      children: [
        new TextRun({
          text: `${effectiveSettings.collectionName.toUpperCase()}  ·  N.º ${issue.issueNumber}`,
          font: 'Arial',
          bold: true,
          size: 20,
          color: colors.accent,
        }),
      ],
      spacing: { before: 600, after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: issue.title,
          font: 'Georgia',
          bold: true,
          size: 48,
          color: colors.ink,
        }),
      ],
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: issue.subtitle || issue.theme,
          font: 'Arial',
          size: 24,
          color: colors.muted,
        }),
      ],
      spacing: { after: 400 },
    }),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [
        new TextRun({
          text: lang === 'eu' ? 'Aurkibidea' : 'Sumario',
          font: 'Georgia',
          bold: true,
          size: 32,
          color: colors.accent,
        }),
      ],
      spacing: { after: 200 },
    }),
    ...games.map(
      (g, idx) =>
        new Paragraph({
          children: [
            new TextRun({
              text: `${String(idx + 1).padStart(2, '0')}.  ${g.title}  (${g.id})`,
              font: 'Arial',
              size: 20,
            }),
          ],
          spacing: { after: 100 },
        })
    ),
    ...visualPages.map((p,i)=>new Paragraph({children:[new TextRun({text:String(games.length+i+1).padStart(2,'0')+'.  '+visualPageTitle(p,lang),size:20})],spacing:{after:100}})),
    ...(issue.includeAnswerKey?[new Paragraph({children:[new TextRun({text:lang==='eu'?'Soluzionarioa':'Solucionario',bold:true,size:20})]})]:[]),
  ];

  // Student pages
  for (const g of games) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      ...buildGameWordBlocks(g, { teacher: false, settings: effectiveSettings, lang })
    );
  }

  for(const p of visualPages){children.push(new Paragraph({children:[new PageBreak()]}),...buildVisualWordBlocks(p,effectiveSettings,lang,false,visualImages));}
  // Answer key
  if (issue.includeAnswerKey) {
    for (const g of games) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      children.push(
        ...buildGameWordBlocks(g, { teacher: true, settings: effectiveSettings, lang })
      );
    }
    for(const p of visualPages){children.push(new Paragraph({children:[new PageBreak()]}),...buildVisualWordBlocks(p,effectiveSettings,lang,true,visualImages));}
  }

  const section: ISectionOptions = {
    properties: {
      page: {
        size: { width: dims.width, height: dims.height },
        margin: {
          top: dims.margin,
          bottom: dims.margin,
          left: dims.margin,
          right: dims.margin,
        },
      },
    },
    children,
  };

  return new Document({creator:'Osahitz',title:issue.title+' · #'+issue.issueNumber,sections:[section]});
}
export async function downloadMagazineWord(issue:MagazineIssue,games:GameInstance[],settings:PrintSettings,lang:UILang):Promise<void>{
  const images=await loadVisualMagazineImages(issue.visualPages,issue.colorMode);
  const doc=buildMagazineWordDocument(issue,games,settings,lang,images);
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `OsasunJokoak-Aldizkaria-${issue.issueNumber}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
