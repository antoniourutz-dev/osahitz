import { PRINT_BRAND, PRINT_ACCENT, sheetLabel, printInstructions } from '../utils/printPresentation';
import { jsPDF } from 'jspdf';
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

export interface PdfExportOptions {
  teacher: boolean;
  settings: PrintSettings;
  lang: UILang;
  pageNumber?: number;
}

interface PdfPalette {
  ink: [number, number, number];
  muted: [number, number, number];
  accent: [number, number, number];
  secondary: [number, number, number];
  fillSoft: [number, number, number];
  borderStrong: [number, number, number];
}

function getPalette(colorMode: PrintSettings['colorMode']): PdfPalette {
  if (colorMode === 'bw') {
    return {
      ink: [0, 0, 0],
      muted: [72, 72, 72],
      accent: [0, 0, 0],
      secondary: [35, 35, 35],
      fillSoft: [238, 238, 238],
      borderStrong: [0, 0, 0],
    };
  }
  return {
    ink: [25, 59, 74],
    muted: [82, 98, 109],
    accent: [0, 165, 191],
    secondary: [29, 92, 140],
    fillSoft: [236, 245, 244],
    borderStrong: [15, 23, 28],
  };
}

function createDoc(format: PrintSettings['format'], title: string, subject: string): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: format.toLowerCase() as 'a4' | 'a5',
    compress: true,
  });
  // Strict Student Safety: never put solutions into PDF document metadata
  doc.setProperties({
    title,
    subject,
    creator: 'Osahitz',
  });
  return doc;
}

function drawRunningHeaderFooter(
  doc: jsPDF,
  game: GameInstance,
  options: PdfExportOptions,
  pal: PdfPalette,
  pageNum: number
): { topY: number; bottomY: number; marginX: number; contentW: number } {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const isA5 = options.settings.format === 'A5';
  const marginX = isA5 ? 11 : 15;
  const contentW = pageW - marginX * 2;
  const meta = getGameMeta(game.gameType);
  const diffLabel = UI_COPY[options.lang].difficulty[game.difficulty];

  // Reference layout: full-width brand band, centered title and quiet identifier.
  doc.setFillColor(...pal.accent);
  doc.rect(0, 0, pageW, isA5 ? 15 : 17, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isA5 ? 21 : 26);
  doc.text(PRINT_BRAND, marginX, isA5 ? 8 : 9);
  doc.setFontSize(isA5 ? 6 : 7);
  doc.text('OSASUN EUSKARA IKASTEKO', marginX, isA5 ? 12 : 14);
  doc.setFontSize(isA5 ? 7 : 10);
  doc.text(sheetLabel(options.teacher, options.lang), pageW - marginX, isA5 ? 8 : 10, { align: 'right' });
  doc.setTextColor(...pal.ink);
  doc.setFontSize(isA5 ? 14 : 18);
  let y = isA5 ? 26 : 31;
  const titleLines = doc.splitTextToSize(game.title, contentW);
  doc.text(titleLines, pageW / 2, y, { align: 'center' });
  y += titleLines.length * (isA5 ? 5.2 : 6.8);

  // Clean unboxed metadata separated by typographic middots
  const metaParts: string[] = [`ID ${game.id}`];
  if (game.editorialState !== 'approved') metaParts.push(options.lang === 'eu' ? 'ZIRRIBORROA' : 'BORRADOR');
  if (options.settings.showDifficulty) metaParts.push(diffLabel);
  const scopeLabels = game.studyScopeLabels?.[options.lang] || game.specialties;
  if (options.settings.showSpecialty && scopeLabels.length) {
    metaParts.push(scopeLabels.join(', '));
  }
  if (options.settings.showProvenance) {
    metaParts.push(game.sourceMode === 'demo' ? 'Demo corpusa' : 'Osahitz');
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isA5 ? 7 : 8);
  doc.setTextColor(...pal.muted);
  const metadataLines = doc.splitTextToSize(metaParts.join('  ·  '), contentW);
  doc.text(metadataLines, marginX, y);
  y += metadataLines.length * (isA5 ? 4 : 4.8);

  const instructions = printInstructions(game, options.lang);
  if (instructions) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(isA5 ? 8 : 9);
    doc.setTextColor(...pal.ink);
    const lines = doc.splitTextToSize(instructions, contentW);
    doc.text(lines, marginX, y);
    y += lines.length * 4;
  }
  y += 4;

  // Footer
  const footerY = pageH - 8;
  doc.setDrawColor(...pal.muted);
  doc.setLineWidth(0.2);
  doc.line(marginX, footerY - 3.5, pageW - marginX, footerY - 3.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...pal.muted);
  doc.text(
    PRINT_BRAND,
    marginX,
    footerY
  );
  doc.text(`${pageNum}`, pageW - marginX, footerY, { align: 'right' });

  return { topY: y, bottomY: footerY - 6, marginX, contentW };
}

function drawPolygon(
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  startAngle = -Math.PI / 2,
  fill = false
) {
  const pts: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * 2 * Math.PI) / sides;
    pts.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  const deltas: [number, number][] = [];
  for (let i = 1; i < pts.length; i++) {
    deltas.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
  }
  doc.lines(deltas, pts[0][0], pts[0][1], [1, 1], fill ? 'FD' : 'S', true);
}

/**
 * Renders a single GameInstance into the given jsPDF document starting on the current page.
 * Handles automatic page overflow for long clue lists so nothing is ever clipped.
 */
export function renderGamePageToPdf(
  doc: jsPDF,
  game: GameInstance,
  options: PdfExportOptions,
  startPageNum: number
): number {
  assertGameExportable(game);
  const pal = getPalette(options.settings.colorMode);
  const isA5 = options.settings.format === 'A5';
  const fontBoost = options.settings.fontScale === 'large' ? 1.12 : 1;
  let pageNum = startPageNum;

  let { topY: y, bottomY, marginX, contentW } = drawRunningHeaderFooter(
    doc,
    game,
    options,
    pal,
    pageNum
  );

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomY) {
      const font = doc.getFont();
      const fontSize = doc.getFontSize();
      const textColor = doc.getTextColor();
      const drawColor = doc.getDrawColor();
      const fillColor = doc.getFillColor();
      const lineWidth = doc.getLineWidth();
      doc.addPage();
      pageNum++;
      const next = drawRunningHeaderFooter(doc, game, options, pal, pageNum);
      y = next.topY;
      bottomY = next.bottomY;
      doc.setFont(font.fontName, font.fontStyle);
      doc.setFontSize(fontSize);
      doc.setTextColor(textColor);
      doc.setDrawColor(drawColor);
      doc.setFillColor(fillColor);
      doc.setLineWidth(lineWidth);
    }
  };

  switch (game.board.kind) {
    case 'hitz_loturak': {
      const board=game.board;
      const line=(value:string,bold=false)=>{
        doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize((isA5?8:9)*fontBoost);doc.setTextColor(...pal.ink);
        const lines=doc.splitTextToSize(value,contentW);
        ensureSpace(lines.length*4+3);doc.text(lines,marginX,y+3);y+=lines.length*4+3;
      };
      line((options.lang==='eu'?'Hasiera: ':'Inicio: ')+board.startClue,true);
      line(options.teacher?board.solutionOrder.join(' - '):board.tiles.map(()=> '____').join(' - '));
      const tiles=options.teacher?board.solutionOrder.map(id=>board.tiles.find(t=>t.id===id)!):board.tiles;
      for(const tile of tiles){
        doc.setFont('helvetica','normal');doc.setFontSize((isA5?8:9)*fontBoost);doc.setTextColor(...pal.ink);
        const leftW=contentW*.36;
        const left=doc.splitTextToSize(tile.id+' · '+tile.term,leftW-6);
        const right=doc.splitTextToSize(tile.nextClue||(options.lang==='eu'?'AMAIERA':'FIN'),contentW-leftW-6);
        const h=Math.max(16,Math.max(left.length,right.length)*4+7);
        ensureSpace(h+3);doc.setDrawColor(...pal.borderStrong);doc.rect(marginX,y,contentW,h,'S');doc.line(marginX+leftW,y,marginX+leftW,y+h);
        doc.text(left,marginX+3,y+5);doc.text(right,marginX+leftW+3,y+5);y+=h+3;
      }
      break;
    }
    case 'kontsulta': {
      const board=game.board;
      const line=(value:string,bold=false)=>{
        doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize((isA5?8:9)*fontBoost);doc.setTextColor(...pal.ink);
        const lines=doc.splitTextToSize(value,contentW);
        // Long dialogue excerpts can span a page safely.
        for(const row of lines){ensureSpace(5);doc.text(row,marginX,y+3);y+=4;}y+=1;
      };
      board.cards.forEach((card,i)=>{
        ensureSpace(22);
        line((i+1)+'. '+(options.lang==='eu'?card.title_eu:card.title_es)+' · '+card.level,true);
        line(options.lang==='eu'?card.context_eu:card.context_es);
        card.turns.forEach(t=>line((options.lang==='eu'?t.speaker_eu:t.speaker_es)+': '+t.text_eu));
        line((options.lang==='eu'?card.target_speaker_eu:card.target_speaker_es)+': '+(options.teacher?card.answer:'________________'));
        line(options.lang==='eu'?card.prompt_eu:card.prompt_es,true);
        card.options.forEach((o,j)=>line((options.teacher&&o===card.answer?'[X] ':'[ ] ')+String.fromCharCode(65+j)+'. '+o));
        if(options.teacher)line(options.lang==='eu'?card.explanation_eu:card.explanation_es);
        line(card.source);y+=4;
      });
      break;
    }
    case 'gurutzegrama': {
      const board = game.board;
      const cells = validateCrosswordBoard(board, game.clueLang);
      const maxBoardH = (bottomY - y) * 0.48;
      const cellSize = Math.min(
        isA5 ? 7.2 : 9.2,
        contentW / board.grid_cols,
        maxBoardH / board.grid_rows
      );
      const gridW = cellSize * board.grid_cols;
      const startX = marginX + (contentW - gridW) / 2;

      for (let r = 0; r < board.grid_rows; r++) {
        for (let c = 0; c < board.grid_cols; c++) {
          const cell = cells.get(`${r},${c}`);
          if (!cell) continue;
          const x = startX + c * cellSize;
          const cy = y + r * cellSize;
          doc.setDrawColor(...pal.borderStrong);
          doc.setLineWidth(0.35);
          if (options.teacher) {
            doc.setFillColor(...pal.fillSoft);
            doc.rect(x, cy, cellSize, cellSize, 'FD');
          } else {
            doc.setFillColor(255, 255, 255);
            doc.rect(x, cy, cellSize, cellSize, 'FD');
          }
          if (cell.number) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(Math.max(5.2, cellSize * 0.62));
            doc.setTextColor(...pal.muted);
            doc.text(String(cell.number), x + 0.7, cy + Math.max(2.1, cellSize * 0.28));
          }
          // STRICT STUDENT SAFETY: only draw letter when teacher === true
          if (options.teacher) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(Math.max(7.5, cellSize * 1.15));
            doc.setTextColor(...pal.accent);
            doc.text(cell.letter, x + cellSize / 2, cy + cellSize * 0.76, {
              align: 'center',
            });
          }
        }
      }

      y += cellSize * board.grid_rows + 5;

      // Two-column clues (Horizontalak / Bertikalak) with overflow pagination
      const sections: ['H' | 'V', string][] = [
        ['H', options.lang === 'eu' ? 'Horizontalak' : 'Horizontales'],
        ['V', options.lang === 'eu' ? 'Bertikalak' : 'Verticales'],
      ];

      for (const [dir, heading] of sections) {
        const list = board.entries
          .filter((e) => e.dir === dir)
          .sort((a, b) => a.number - b.number);
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize((isA5 ? 8.5 : 10) * fontBoost);
        doc.setTextColor(...pal.accent);
        doc.text(heading.toUpperCase(), marginX, y);
        y += 4.2;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 8 : 10) * fontBoost);
        doc.setTextColor(...pal.ink);

        for (const w of list) {
          const lineText = options.teacher
            ? `${w.number}. ${formatClueText(w, game.clueLang)} (${w.word.length})  —  ${w.word} [${w.id}]`
            : `${w.number}. ${formatClueText(w, game.clueLang)} (${w.word.length})`;
          const wrapped = doc.splitTextToSize(lineText, contentW);
          ensureSpace(wrapped.length * 3.8 + 1.4);
          doc.text(wrapped, marginX, y);
          y += wrapped.length * 3.7 + 1.2;
        }
        y += 2;
      }
      break;
    }

    case 'hitz_multzoak': {
      const board = game.board;
      const gap = 3;
      const boxW = (contentW - gap * 3) / 4;
      const boxH = isA5 ? 16 : 20;

      board.tiles.forEach((tile, idx) => {
        const r = Math.floor(idx / 4);
        const c = idx % 4;
        const x = marginX + c * (boxW + gap);
        const cy = y + r * (boxH + gap);
        const grp = board.groups.find((g) => g.id === tile.groupId);

        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(0.35);
        doc.setFillColor(...(options.teacher ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
        doc.rect(x, cy, boxW, boxH, 'FD');

        // Corner mark box for student to write I / II / III / IV
        doc.setLineWidth(0.25);
        doc.rect(x + boxW - 7.5, cy + 1.5, 6, 5.2, 'S');
        if (options.teacher && grp) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(...pal.accent);
          doc.text(grp.patternMark, x + boxW - 4.5, cy + 5.1, { align: 'center' });
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize((isA5 ? 8.5 : 10) * fontBoost);
        doc.setTextColor(...pal.ink);
        const lbl = doc.splitTextToSize(tile.label.toUpperCase(), boxW - 4);
        doc.text(lbl, x + boxW / 2, cy + boxH / 2 + 2.5, { align: 'center' });
      });

      y += 4 * (boxH + gap) + 6;

      // Writing lines for 4 groups
      const marks = ['I', 'II', 'III', 'IV'] as const;
      marks.forEach((mark, i) => {
        ensureSpace(14);
        const grp = board.groups[i];
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9 * fontBoost);
        doc.setTextColor(...pal.accent);
        if (options.teacher && grp) {
          doc.text(
            `${mark}. ${grp.title_eu} / ${grp.title_es}`,
            marginX,
            y
          );
          y += 4.2;
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...pal.ink);
          doc.text(
            grp.terms.map((t) => `${t.lemma_eu} (${t.meaning_es})`).join(' · '),
            marginX + 4,
            y
          );
          y += 6;
        } else {
          const lbl = options.lang === 'eu' ? `Taldea ${mark}:` : `Familia ${mark}:`;
          doc.text(lbl, marginX, y);
          doc.setDrawColor(...pal.muted);
          doc.setLineWidth(0.25);
          doc.line(marginX + 24, y + 0.5, marginX + contentW, y + 0.5);
          y += 9;
        }
      });
      break;
    }

    case 'hexahitz': {
      const board = game.board;
      const cx = marginX + contentW / 2;
      const radius = isA5 ? 12.5 : 16;
      const ringR = radius * 1.92;
      const centerY = y + ringR + radius + 4;

      // Central hexagon
      doc.setDrawColor(...pal.accent);
      doc.setFillColor(...pal.fillSoft);
      doc.setLineWidth(0.5);
      drawPolygon(doc, cx, centerY, radius, 6, 0, true);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isA5 ? 7.5 : 9);
      doc.setTextColor(...pal.ink);
      const centerLines = doc.splitTextToSize(
        (options.lang === 'eu' ? board.centerLabel_eu : board.centerLabel_es).toUpperCase(),
        radius * 1.6
      );
      doc.text(centerLines, cx, centerY - (centerLines.length - 1) * 1.8 + 1, { align: 'center' });

      // Outer adaptive petals
      board.petals.forEach((p, idx) => {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / board.petals.length;
        const px = cx + ringR * Math.cos(angle);
        const py = centerY + ringR * Math.sin(angle);
        doc.setDrawColor(...pal.borderStrong);
        doc.setFillColor(255, 255, 255);
        doc.setLineWidth(0.35);
        drawPolygon(doc, px, py, radius, 6, 0, true);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...pal.muted);
        doc.text(`H${p.index}`, px, py - radius * 0.45, { align: 'center' });

        if (options.teacher) {
          doc.setFontSize(8.5);
          doc.setTextColor(...pal.accent);
          doc.text(p.answer, px, py + 2.5, { align: 'center' });
        } else {
          doc.setDrawColor(...pal.muted);
          doc.line(px - radius * 0.55, py + 3, px + radius * 0.55, py + 3);
        }
      });

      y = centerY + ringR + radius + 8;

      for (const p of board.petals) {
        const line = options.teacher
          ? `H${p.index}. ${formatClueText(p, game.clueLang)} (${p.answer.length}) — ${p.original} (${p.meaning_es})`
          : `H${p.index}. ${formatClueText(p, game.clueLang)} (${p.answer.length} letrak)`;
        const wrapped = doc.splitTextToSize(line, contentW);
        ensureSpace(wrapped.length * 4 + 3);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 8 : 9.2) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(wrapped, marginX, y);
        y += wrapped.length * 4 + 2.5;
      }
      break;
    }

    case 'osasunmetro': {
      const board = game.board;
      const mapH = isA5 ? 58 : 74;
      const mapTop = y + 2;

      // Draw frame
      doc.setDrawColor(...pal.muted);
      doc.setLineWidth(0.25);
      doc.rect(marginX, mapTop, contentW, mapH, 'S');

      const toX = (nx: number) => marginX + 10 + (nx / 100) * (contentW - 20);
      const toY = (ny: number) => mapTop + 8 + (ny / 100) * (mapH - 16);

      // Draw lines with distinct monochrome-safe dash patterns
      board.lines.forEach((line, lIdx) => {
        const pts = line.stationIds
          .map((id) => board.stations.find((s) => s.id === id))
          .filter(Boolean);
        doc.setDrawColor(...(lIdx === 0 ? pal.accent : pal.secondary));
        doc.setLineWidth(0.9);
        if (line.strokeStyle === 'dashed') doc.setLineDashPattern([3, 2], 0);
        else if (line.strokeStyle === 'dotted') doc.setLineDashPattern([1, 1.8], 0);
        else doc.setLineDashPattern([], 0);

        for (let i = 0; i < pts.length - 1; i++) {
          doc.line(toX(pts[i]!.x), toY(pts[i]!.y), toX(pts[i + 1]!.x), toY(pts[i + 1]!.y));
        }
        doc.setLineDashPattern([], 0);
      });

      // Draw stations with distinct shapes (circle / square / diamond)
      let blankCounter = 0;
      const blankNumMap = new Map<string, number>();
      board.stations.forEach((st) => {
        if (st.isBlank) {
          blankCounter++;
          blankNumMap.set(st.id, blankCounter);
        }
        const sx = toX(st.x);
        const sy = toY(st.y);
        const primaryLine = board.lines.find((l) => l.id === st.lineIds[0]);

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(st.isInterchange ? 0.65 : 0.4);

        if (st.isInterchange) {
          doc.circle(sx, sy, 3.2, 'FD');
          doc.circle(sx, sy, 1.8, 'S');
        } else if (primaryLine?.markerShape === 'square') {
          doc.rect(sx - 2.3, sy - 2.3, 4.6, 4.6, 'FD');
        } else if (primaryLine?.markerShape === 'diamond') {
          drawPolygon(doc, sx, sy, 2.8, 4, 0, true);
        } else {
          doc.circle(sx, sy, 2.3, 'FD');
        }

        doc.setFont('helvetica', st.isBlank ? 'bold' : 'normal');
        doc.setFontSize(isA5 ? 6.5 : 7.5);
        doc.setTextColor(...pal.ink);
        const label =
          !st.isBlank || options.teacher
            ? st.lemma_eu.toUpperCase()
            : `[ #${blankNumMap.get(st.id)} ]`;
        doc.text(label, sx, sy - 4.2, { align: 'center' });
      });

      y = mapTop + mapH + 5;

      // Legend (monochrome-safe)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...pal.ink);
      const legendText = board.lines
        .map(
          (l) =>
            `${l.code} (${l.strokeStyle}/${l.markerShape}): ${
              options.lang === 'eu' ? l.name_eu : l.name_es
            }`
        )
        .join('   ·   ');
      const legLines = doc.splitTextToSize(legendText, contentW);
      doc.text(legLines, marginX, y);
      y += legLines.length * 4 + 3;

      // Clues for blank stations
      board.stations
        .filter((s) => s.isBlank)
        .forEach((st) => {
          const num = blankNumMap.get(st.id);
          const text = options.teacher
            ? `#${num} (${st.lineIds.join('+')}) ${formatClueText(st, game.clueLang)} — ${st.lemma_eu.toUpperCase()} (${st.meaning_es})`
            : `#${num} (${st.lineIds.join('+')}) ${formatClueText(st, game.clueLang)} (${st.lemma_eu.length} letrak)  ________________`;
          const wrapped = doc.splitTextToSize(text, contentW);
          ensureSpace(wrapped.length * 4 + 2);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize((isA5 ? 7.8 : 9) * fontBoost);
          doc.text(wrapped, marginX, y);
          y += wrapped.length * 4 + 2;
        });
      break;
    }

    case 'hitzkodea': {
      const board = game.board;
      const boxS = isA5 ? 5.6 : 6.8;

      for (const row of board.rows) {
        const clueText = `${row.index}. ${formatClueText(row, game.clueLang)}`;
        const clueLines = doc.splitTextToSize(clueText, contentW);
        ensureSpace(clueLines.length * 3.8 + boxS + 4);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 7.8 : 9) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(clueLines, marginX, y);
        y += clueLines.length * 3.8 + 1.2;

        // Draw letter boxes with double-bordered extraction slot
        for (let i = 0; i < row.word.length; i++) {
          const x = marginX + i * (boxS + 0.8);
          const isExtract = i === row.extractIndex;
          doc.setDrawColor(...pal.borderStrong);
          doc.setLineWidth(isExtract ? 0.65 : 0.25);
          doc.setFillColor(...(isExtract ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
          doc.rect(x, y, boxS, boxS, 'FD');
          if (isExtract) {
            doc.setLineWidth(0.2);
            doc.rect(x + 0.7, y + 0.7, boxS - 1.4, boxS - 1.4, 'S');
          }
          if (options.teacher) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(isA5 ? 8 : 9.5);
            doc.setTextColor(...pal.accent);
            doc.text(row.word[i], x + boxS / 2, y + boxS * 0.72, { align: 'center' });
          }
        }
        y += boxS + 3.8;
      }

      // Final Secret Code Box
      ensureSpace(18);
      y += 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...pal.accent);
      doc.text(
        options.lang === 'eu' ? 'KODE SEKRETUA:' : 'PALABRA CLAVE:',
        marginX,
        y
      );
      y += 3;

      const finalS = isA5 ? 7.5 : 9;
      for (let i = 0; i < board.targetWord.length; i++) {
        const x = marginX + i * (finalS + 1.2);
        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(0.55);
        doc.setFillColor(...(options.teacher ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
        doc.rect(x, y, finalS, finalS, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.setTextColor(...pal.muted);
        doc.text(String(i + 1), x + 1, y + 2.3);
        if (options.teacher) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(...pal.accent);
          doc.text(board.targetWord[i], x + finalS / 2, y + finalS * 0.75, {
            align: 'center',
          });
        }
      }
      break;
    }

    case 'hitzsudokua': {
      const board = game.board;
      // Bilingual Legend Table
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...pal.accent);
      doc.text(
        options.lang === 'eu' ? 'KONTZEPTU ELEBIDUNAK:' : 'CONCEPTOS BILINGÜES:',
        marginX,
        y
      );
      y += 4.5;

      board.concepts.forEach((c) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 8 : 9.2) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(`[${c.symbol}]  ${c.lemma_eu}  ↔  ${c.meaning_es}`, marginX + 2, y);
        y += 4.6;
      });

      y += 4;
      const cellW = Math.min(isA5 ? 28 : 36, contentW / 4);
      const cellH = isA5 ? 18 : 23;
      const startX = marginX + (contentW - cellW * 4) / 2;

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const cell = board.cells.find((x) => x.r === r && x.c === c)!;
          const concept = board.concepts.find((k) => k.symbol === cell.solutionSymbol)!;
          const x = startX + c * cellW;
          const cy = y + r * cellH;
          doc.setDrawColor(...pal.muted);
          doc.setLineWidth(0.25);
          doc.setFillColor(...(cell.given ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
          doc.rect(x, cy, cellW, cellH, 'FD');

          if (cell.given || options.teacher) {
            const txt =
              cell.displayLang === 'eu' ? concept.shortLabel_eu : concept.shortLabel_es;
            doc.setFont('helvetica', cell.given ? 'bold' : 'normal');
            doc.setFontSize(isA5 ? 8 : 9.5);
            doc.setTextColor(...(cell.given ? pal.ink : pal.accent));
            doc.text(`[${concept.symbol}]`, x + 1.5, cy + 4);
            doc.text(txt, x + cellW / 2, cy + cellH * 0.62, { align: 'center' });
          }
        }
      }

      // Bold 2x2 outer and inner dividers
      doc.setDrawColor(...pal.borderStrong);
      doc.setLineWidth(0.9);
      doc.rect(startX, y, cellW * 4, cellH * 4, 'S');
      doc.line(startX + cellW * 2, y, startX + cellW * 2, y + cellH * 4);
      doc.line(startX, y + cellH * 2, startX + cellW * 4, y + cellH * 2);
      break;
    }

    case 'hitzeraikuntza': {
      const board = game.board;
      // Fragment Bank Box
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...pal.accent);
      doc.text(options.lang === 'eu' ? 'ZATIEN BANKUA' : 'BANCO DE FRAGMENTOS', marginX, y);
      y += 4;

      const bankText = board.pool.map((f) => `[ ${f.text} ]`).join('   ');
      const bankLines = doc.splitTextToSize(bankText, contentW - 6);
      const bankH = bankLines.length * 4.5 + 5;
      doc.setDrawColor(...pal.borderStrong);
      doc.setLineWidth(0.35);
      doc.rect(marginX, y, contentW, bankH, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize((isA5 ? 8 : 9.2) * fontBoost);
      doc.setTextColor(...pal.ink);
      doc.text(bankLines, marginX + 3, y + 5.2);
      y += bankH + 7;

      board.expressions.forEach((expr, idx) => {
        const clueLines = doc.splitTextToSize(`${idx + 1}. ${formatClueText(expr, game.clueLang)}`, contentW);
        ensureSpace(clueLines.length * 4 + 10);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 8 : 9.2) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(clueLines, marginX, y);
        y += clueLines.length * 4 + 1.5;

        if (options.teacher) {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...pal.accent);
          doc.text(`${expr.original}  (${expr.meaning_es})`, marginX + 4, y);
          y += 6.5;
        } else {
          doc.setDrawColor(...pal.muted);
          doc.setLineWidth(0.25);
          doc.line(marginX + 4, y + 1.5, marginX + contentW, y + 1.5);
          y += 7.5;
        }
      });
      break;
    }

    case 'aditz_zirkuitua': {
      const board = game.board;
      const colW = contentW * 0.56;
      const rightX = marginX + contentW * 0.66;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...pal.accent);
      doc.text(options.lang === 'eu' ? 'OSAGARRIAK' : 'COMPLEMENTOS', marginX, y);
      doc.text(options.lang === 'eu' ? 'ADITZAK' : 'VERBOS', rightX, y);
      y += 5;

      const rowH = isA5 ? 11 : 13;
      board.pairs.forEach((pair, idx) => {
        ensureSpace(rowH + 4);
        const cy = y + idx * rowH;
        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(0.3);
        doc.rect(marginX, cy, colW, rowH - 2.5, 'S');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 8 : 9.2) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(`${idx + 1}. ${pair.complement_eu}`, marginX + 2.5, cy + (rowH - 2.5) * 0.62);
        doc.circle(marginX + colW + 2, cy + (rowH - 2.5) / 2, 1.1, 'S');

        const verb = board.verbs[idx];
        if (verb) {
          doc.rect(rightX, cy, contentW - (rightX - marginX), rowH - 2.5, 'S');
          doc.setFont('helvetica', 'bold');
          doc.text(
            `${String.fromCharCode(65 + idx)}. ${verb}`,
            rightX + 2.5,
            cy + (rowH - 2.5) * 0.62
          );
          doc.circle(rightX - 2, cy + (rowH - 2.5) / 2, 1.1, 'S');
        }
      });

      y += board.pairs.length * rowH + 6;
      if (options.teacher) {
        for (const p of board.pairs) {
          const line = `• ${p.full_eu} (${p.full_es}) — ${p.example_eu}`;
          const wrapped = doc.splitTextToSize(line, contentW);
          ensureSpace(wrapped.length * 4 + 2);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.2);
          doc.setTextColor(...pal.accent);
          doc.text(wrapped, marginX, y);
          y += wrapped.length * 3.8 + 1.5;
        }
      }
      break;
    }

    case 'hitzizarrak': {
      const board = game.board;
      const chartH = isA5 ? 72 : 95;
      doc.setDrawColor(...pal.borderStrong);
      doc.setLineWidth(0.35);
      doc.rect(marginX, y, contentW, chartH, 'S');

      const toX = (nx: number) => marginX + 12 + (nx / 100) * (contentW - 24);
      const toY = (ny: number) => y + 10 + (ny / 100) * (chartH - 20);

      if (options.teacher) {
        board.edges.forEach((ed) => {
          const a = board.nodes.find((n) => n.id === ed.fromId);
          const b = board.nodes.find((n) => n.id === ed.toId);
          if (!a || !b) return;
          doc.setDrawColor(...pal.accent);
          doc.setLineWidth(0.6);
          doc.line(toX(a.x), toY(a.y), toX(b.x), toY(b.y));
        });
      }

      board.nodes.forEach((n) => {
        const nx = toX(n.x);
        const ny = toY(n.y);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(0.4);
        doc.circle(nx, ny, 2.2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...pal.ink);
        doc.text(n.label, nx, ny - 3.6, { align: 'center' });
      });

      y += chartH + 6;
      board.clusters.forEach((cl, idx) => {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...pal.accent);
        const text = options.teacher
          ? `${idx + 1}. ${cl.title_eu} (${cl.title_es}): ${board.nodes
              .filter((n) => n.clusterId === cl.id)
              .map((n) => n.label)
              .join(' — ')}`
          : `${idx + 1}. ${cl.title_eu} / ${cl.title_es}: ______________________________________`;
        doc.text(text, marginX, y);
        y += 6.5;
      });
      break;
    }

    case 'hitzlabirintoa': {
      const board = game.board;
      const cellW = contentW / board.cols;
      const cellH = isA5 ? 16 : 21;

      for (let r = 0; r < board.rows; r++) {
        for (let c = 0; c < board.cols; c++) {
          const cell = board.cells.find((x) => x.r === r && x.c === c)!;
          const x = marginX + c * cellW;
          const cy = y + r * cellH;

          doc.setDrawColor(...pal.borderStrong);
          doc.setLineWidth(cell.isStart || cell.isGoal ? 0.75 : 0.3);
          const shaded = options.teacher && cell.inSolutionPath;
          doc.setFillColor(...(shaded ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
          doc.rect(x, cy, cellW, cellH, 'FD');

          if (cell.isStart || cell.isGoal) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(...pal.accent);
            doc.text(
              cell.isStart
                ? options.lang === 'eu'
                  ? 'IRTEERA'
                  : 'SALIDA'
                : options.lang === 'eu'
                  ? 'HELMUGA'
                  : 'META',
              x + 1.5,
              cy + 3.5
            );
          }
          doc.setFont('helvetica', shaded ? 'bold' : 'normal');
          doc.setFontSize((isA5 ? 8 : 9.5) * fontBoost);
          doc.setTextColor(...pal.ink);
          doc.text(cell.lemma_eu, x + cellW / 2, cy + cellH * 0.6, { align: 'center' });
        }
      }
      y += board.rows * cellH + 6;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(...pal.muted);
      doc.text(
        options.lang === 'eu' ? board.rule_eu : board.rule_es,
        marginX,
        y
      );
      break;
    }

    case 'osasun_roskoa': {
      const board = game.board;
      // Circular letter diagram at top
      const rRing = isA5 ? 20 : 25;
      const cx = marginX + contentW / 2;
      const cy = y + rRing + 5;

      board.slots.forEach((slot, idx) => {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / board.slots.length;
        const lx = cx + rRing * Math.cos(angle);
        const ly = cy + rRing * Math.sin(angle);
        doc.setDrawColor(...pal.borderStrong);
        doc.setFillColor(...(options.teacher ? pal.fillSoft : ([255, 255, 255] as [number, number, number])));
        doc.setLineWidth(0.35);
        doc.circle(lx, ly, isA5 ? 3.2 : 3.8, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(isA5 ? 7 : 8.5);
        doc.setTextColor(...pal.ink);
        doc.text(slot.letter, lx, ly + 1.2, { align: 'center' });
      });

      y = cy + rRing + 10;
      for (const slot of board.slots) {
        const ruleLbl =
          slot.rule === 'starts'
            ? options.lang === 'eu'
              ? 'Hasten da'
              : 'Empieza por'
            : options.lang === 'eu'
              ? 'Dauka'
              : 'Contiene';
        const line = options.teacher
          ? `${slot.letter} (${ruleLbl}): ${formatClueText(slot, game.clueLang)} — ${slot.original.toUpperCase()} (${slot.meaning_es})`
          : `${slot.letter} (${ruleLbl}): ${formatClueText(slot, game.clueLang)}  ________________`;
        const wrapped = doc.splitTextToSize(line, contentW);
        ensureSpace(wrapped.length * 4 + 2);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize((isA5 ? 7.6 : 8.8) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(wrapped, marginX, y);
        y += wrapped.length * 3.8 + 1.6;
      }
      break;
    }

    case 'osasun_espedientea': {
      const board = game.board;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.8);
      doc.setTextColor(...pal.muted);
      const disc = doc.splitTextToSize(
        options.lang === 'eu' ? board.disclaimer_eu : board.disclaimer_es,
        contentW
      );
      doc.text(disc, marginX, y);
      y += disc.length * 3.6 + 4;

      board.tasks.forEach((task, idx) => {
        const prompt = options.lang === 'eu' ? task.prompt_eu : task.prompt_es;
        const excerpt = options.lang === 'eu' ? task.contextExcerpt_eu : task.contextExcerpt_es;
        const pLines = doc.splitTextToSize(`${idx + 1}. ${prompt}`, contentW - 6);
        const eLines = doc.splitTextToSize(`«${excerpt}»`, contentW - 8);
        const blockH = (pLines.length + eLines.length) * 4 + 13;
        ensureSpace(blockH + 3);

        doc.setDrawColor(...pal.borderStrong);
        doc.setLineWidth(0.3);
        doc.rect(marginX, y, contentW, blockH, 'S');
        let ty = y + 5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize((isA5 ? 8 : 9) * fontBoost);
        doc.setTextColor(...pal.ink);
        doc.text(pLines, marginX + 3, ty);
        ty += pLines.length * 4 + 1;

        doc.setFont('helvetica', 'italic');
        doc.setTextColor(...pal.muted);
        doc.text(eLines, marginX + 4, ty);
        ty += eLines.length * 4 + 2;

        if (options.teacher) {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...pal.accent);
          doc.text(`→ ${task.answer} · ${task.explanation_eu}`, marginX + 4, ty + 1);
        } else {
          doc.setDrawColor(...pal.muted);
          doc.line(marginX + 4, ty + 2, marginX + contentW - 4, ty + 2);
        }
        y += blockH + 4;
      });
      break;
    }
  }

  return pageNum;
}

export function buildGamePdfBytes(game: GameInstance, options: PdfExportOptions): Uint8Array {
  const doc = createDoc(
    options.settings.format,
    `${options.settings.collectionName} — ${game.title}`,
    options.teacher ? 'Solucionario' : 'Ficha del estudiante'
  );
  renderGamePageToPdf(doc, game, options, options.pageNumber || 1);
  return new Uint8Array(doc.output('arraybuffer'));
}

export function downloadGamePdf(game: GameInstance, options: PdfExportOptions): void {
  const bytes = buildGamePdfBytes(game, options);
  const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  const suffix = options.teacher ? 'soluzioak' : 'ikaslea';
  triggerBlobDownload(blob, `${game.id}-${game.gameType}-${suffix}.pdf`);
}

/**
 * Exports a complete editorial Magazine PDF:
 * Cover -> Table of Contents (Sumario) -> Student Puzzle Pages -> Consolidated Answer Key.
 */
function renderVisualMagazinePdf(doc:jsPDF,page:VisualMagazinePage,settings:PrintSettings,lang:UILang,teacher:boolean,pageNum:number,images:VisualImageMap|undefined):void{
 const {cards,board}=resolveVisualMagazinePage(page),pal=getPalette(settings.colorMode),a5=settings.format==='A5';
 const w=doc.internal.pageSize.getWidth(),h=doc.internal.pageSize.getHeight(),m=a5?11:15,gap=4,content=w-2*m,cw=(content-gap)/2;
 doc.setFont('helvetica','bold');doc.setTextColor(...pal.accent);doc.setFontSize(a5?11:13);
 doc.text(settings.collectionName+' · '+visualPageTitle(page,lang),m,m+5);
 doc.setFont('helvetica','normal');doc.setTextColor(...pal.muted);doc.setFontSize(8);
 doc.text((teacher?(lang==='eu'?'Erantzunak':'Soluciones'):(lang==='eu'?'Idatzi hitzak euskaraz':'Escribe las palabras en euskera'))+' · '+(lang==='eu'?'Laneko zirriborroa':'Borrador didáctico'),m,m+10);
 let y=m+17;
 if(board){
  const cells=visualCells(board,{},teacher),cell=Math.min(a5?4.5:6,content/board.cols,(a5?66:92)/board.rows),x0=(w-board.cols*cell)/2;
  doc.setDrawColor(...pal.borderStrong);doc.setLineWidth(.25);doc.setTextColor(...pal.ink);
  for(const [k,c] of cells){const [r,col]=k.split(',').map(Number),x=x0+col*cell,yy=y+r*cell;doc.rect(x,yy,cell,cell);if(c.number){doc.setFontSize(4.5);doc.text(String(c.number),x+.45,yy+1.6);}if(teacher){doc.setFontSize(a5?7:9);doc.text(c.letter,x+cell/2,yy+cell*.73,{align:'center'});}}
  y+=board.rows*cell+5;
 }
 const list=board?board.entries.map(e=>({card:e.card,label:e.number+' '+e.dir})):cards.map((card,i)=>({card,label:String(i+1)}));
 const credits=visualCredits(cards,true);
 const height=Math.min(board?(a5?28:38):(a5?39:52),(h-m-12-y-gap*(Math.ceil(list.length/2)-1))/Math.ceil(list.length/2));
 if(height<21)throw Error('La página visual no cabe en el formato seleccionado.');
 const imageSize=Math.min(board?(a5?15:23):(a5?23:32),height-12);
 list.forEach(({card,label},i)=>{const x=m+(i%2)*(cw+gap),yy=y+Math.floor(i/2)*(height+gap);
  doc.setDrawColor(...pal.borderStrong);doc.setLineWidth(.2);doc.rect(x,yy,cw,height);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(...pal.ink);doc.text(label,x+2,yy+4);
  doc.addImage(visualImage(images,card.id),'PNG',x+(cw-imageSize)/2,yy+1.5,imageSize,imageSize,card.id,'FAST');
  if(teacher){doc.setFontSize(a5?8:9);const lines=doc.splitTextToSize(card.eu,cw-4);doc.text(lines,x+cw/2,yy+imageSize+5,{align:'center'});}
  else{doc.setDrawColor(...pal.muted);doc.line(x+5,yy+height-5,x+cw-5,yy+height-5);}
 });
 doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(...pal.muted);credits.forEach((line,i)=>doc.text(line,m,h-7-(credits.length-1-i)*3.2));doc.text(String(pageNum),w-m,h-7,{align:'right'});
}

export function buildMagazinePdfBytes(
  issue: MagazineIssue,
  games: GameInstance[],
  settings: PrintSettings,
  lang: UILang,
  visualImages?:VisualImageMap
): Uint8Array {
  const visualPages=issue.visualPages||[];
  validateVisualMagazinePages(issue.visualPages);
  for(const p of visualPages)for(const card of resolveVisualMagazinePage(p).cards)visualImage(visualImages,card.id);
  const effectiveSettings: PrintSettings = {
    ...settings,
    format: issue.format,
    colorMode: issue.colorMode,
  };
  const pal = getPalette(issue.colorMode);
  const doc = createDoc(issue.format, `${issue.title} · #${issue.issueNumber}`, issue.theme);
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = issue.format === 'A5' ? 14 : 20;

  // PAGE 1: EDITORIAL COVER
  doc.setDrawColor(...pal.accent);
  doc.setLineWidth(1.2);
  doc.rect(margin - 4, margin - 4, pageW - (margin - 4) * 2, pageH - (margin - 4) * 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...pal.accent);
  doc.text(
    `${effectiveSettings.collectionName.toUpperCase()}  ·  N.º ${issue.issueNumber}`,
    margin + 2,
    margin + 12
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(issue.format === 'A5' ? 24 : 32);
  doc.setTextColor(...pal.ink);
  const coverTitle = doc.splitTextToSize(issue.title, pageW - margin * 2 - 4);
  doc.text(coverTitle, margin + 2, margin + 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(issue.format === 'A5' ? 11 : 13);
  doc.setTextColor(...pal.muted);
  const subLines = doc.splitTextToSize(
    issue.subtitle || issue.theme,
    pageW - margin * 2 - 4
  );
  doc.text(subLines, margin + 2, margin + 62);

  // Geometric editorial rule
  doc.setDrawColor(...pal.accent);
  doc.setLineWidth(0.5);
  doc.line(margin + 2, pageH - 58, pageW - margin - 2, pageH - 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...pal.ink);
  doc.text(
    `${games.length+visualPages.length} ${lang === 'eu' ? 'osasun-denborapasa' : 'pasatiempos sanitarios'}  ·  ${
      issue.format
    }  ·  ${issue.colorMode === 'bw' ? 'B/N' : 'Editorial'}`,
    margin + 2,
    pageH - 48
  );
  doc.text(
    issue.specialties.length
      ? `${lang === 'eu' ? 'Espezialitateak' : 'Especialidades'}: ${issue.specialties.join(', ')}`
      : lang === 'eu'
        ? 'Osasun-hiztegi orokorra'
        : 'Vocabulario sanitario general',
    margin + 2,
    pageH - 40
  );

  // Reserve enough contents pages first; fill their page references only after
  // the actual puzzle layout (including continuation pages) has been rendered.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  let tocPage = 2;
  let tocY = margin + 26;
  const tocTitles=[...games.map(game=>{const meta=getGameMeta(game.gameType);return game.title+' ('+(lang==='eu'?meta.name_eu:meta.name_es)+')';}),...visualPages.map(p=>visualPageTitle(p,lang))];
  const tocRows = tocTitles.map((title, index) => {
    const lines: string[] = doc.splitTextToSize(
      title,
      pageW - margin * 2 - 30
    );
    const height = Math.max(8, lines.length * 4.2 + 3);
    if (tocY + height > pageH - margin) {
      tocPage++;
      tocY = margin + 26;
    }
    const row = { index, lines, page: tocPage, y: tocY };
    tocY += height;
    return row;
  });
  if (issue.includeAnswerKey && tocY + 12 > pageH - margin) {
    tocPage++;
    tocY = margin + 26;
  }
  const answerKeyToc = { page: tocPage, y: tocY + 4 };
  for (let page = 2; page <= tocPage; page++) doc.addPage();
  let pageNum = tocPage;
  const gameStartPages: number[] = [];

  for (const game of games) {
    doc.addPage();
    pageNum++;
    gameStartPages.push(pageNum);
    pageNum = renderGamePageToPdf(
      doc, game, { teacher: false, settings: effectiveSettings, lang }, pageNum
    );
  }

  for(const page of visualPages){doc.addPage();pageNum++;gameStartPages.push(pageNum);renderVisualMagazinePdf(doc,page,effectiveSettings,lang,false,pageNum,visualImages);}
  const answerKeyStartPage = pageNum + 1;
  if (issue.includeAnswerKey) {
    for (const game of games) {
      doc.addPage();
      pageNum++;
      pageNum = renderGamePageToPdf(
        doc, game, { teacher: true, settings: effectiveSettings, lang }, pageNum
      );
    }
    for(const page of visualPages){doc.addPage();pageNum++;renderVisualMagazinePdf(doc,page,effectiveSettings,lang,true,pageNum,visualImages);}
  }

  for (let page = 2; page <= tocPage; page++) {
    doc.setPage(page);
    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...pal.ink);
    doc.text(lang === 'eu' ? 'Aurkibidea' : 'Sumario', margin, margin + 10);
    doc.setDrawColor(...pal.accent);
    doc.setLineWidth(0.5);
    doc.line(margin, margin + 14, pageW - margin, margin + 14);
  }
  for (const row of tocRows) {
    doc.setPage(row.page);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...pal.accent);
    doc.text(`${String(row.index + 1).padStart(2, '0')}.`, margin, row.y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...pal.ink);
    doc.text(row.lines, margin + 10, row.y);
    doc.setTextColor(...pal.muted);
    doc.text(`p. ${gameStartPages[row.index]}`, pageW - margin, row.y, { align: 'right' });
  }
  if (issue.includeAnswerKey && (games.length+visualPages.length)) {
    doc.setPage(answerKeyToc.page);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...pal.accent);
    doc.text(lang === 'eu' ? 'Soluzionario osoa' : 'Solucionario completo', margin, answerKeyToc.y);
    doc.text(`p. ${answerKeyStartPage}`, pageW - margin, answerKeyToc.y, { align: 'right' });
  }

  return new Uint8Array(doc.output('arraybuffer'));
}

export async function downloadMagazinePdf(
  issue: MagazineIssue,
  games: GameInstance[],
  settings: PrintSettings,
  lang: UILang
): Promise<void> {
  const images=await loadVisualMagazineImages(issue.visualPages,issue.colorMode);
  const bytes = buildMagazinePdfBytes(issue, games, settings, lang,images);
  const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  triggerBlobDownload(blob, `OsasunJokoak-Aldizkaria-${issue.issueNumber}.pdf`);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
