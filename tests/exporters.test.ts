import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import { buildGamePdfBytes, buildMagazinePdfBytes } from '../src/exporters/pdfExporter';
import { buildGameWordBuffer } from '../src/exporters/wordExporter';
import { DEFAULT_PRINT_SETTINGS } from '../src/storage/editorialLibrary';
import type { MagazineIssue } from '../src/types/osasun';
import { wrapPanalLabel } from '../src/utils/printPresentation';

test('long panal scopes preserve every letter and fit the central hexagon', () => {
  for (const label of ['Osasun-kudeaketa', 'Urgencias, críticos y cirugía', 'Errehabilitazioa']) {
    const lines = wrapPanalLabel(label);
    assert.ok(lines.every(line => line.length <= 12));
    assert.equal(lines.join('').replace(/\s/g, ''), label.replace(/\s/g, ''));
  }
});

test('reference sheet branding and legacy instruction cleanup apply to student and teacher exports', async () => {
  const game = makeExportGame('gurutzegrama', 10);
  game.instructions_eu += ' (azenturik gabe)';
  for (const teacher of [false, true]) {
    const options = { teacher, settings: DEFAULT_PRINT_SETTINGS, lang: 'eu' as const };
    const xml = readDocxXml(await buildGameWordBuffer(game, options));
    assert.match(xml, /Osahitz/);
    assert.match(xml, /00A5BF/);
    assert.ok(xml.includes(teacher ? 'IRAKASLEAREN ERANTZUNAK' : 'IKASLEAREN FITXA'));
    assert.doesNotMatch(xml, /azenturik gabe|Osasun Jokoak Studio/);
    const streams = readPdfPageStreams(buildGamePdfBytes(game, options)).join('\n');
    assert.match(streams, /Osahitz/);
    assert.doesNotMatch(streams, /azenturik gabe|Osasun Jokoak Studio/);
  }
});

/**
 * Unpacks DOCX zip entries (adapted from SUSTRAI's tests/crossword-export.test.cjs)
 * to inspect word/document.xml programmatically.
 */
function readDocxXml(bytes: Uint8Array): string {
  const buf = Buffer.from(bytes);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  assert.ok(eocd >= 0, 'Valid ZIP central directory expected in DOCX');
  let offset = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);

  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeader = buf.readUInt32LE(offset + 42);
    const name = buf.toString('utf8', offset + 46, offset + 46 + nameLen);
    offset += 46 + nameLen + extraLen + commentLen;

    if (name === 'word/document.xml') {
      const lNameLen = buf.readUInt16LE(localHeader + 26);
      const lExtraLen = buf.readUInt16LE(localHeader + 28);
      const start = localHeader + 30 + lNameLen + lExtraLen;
      const slice = buf.subarray(start, start + compSize);
      const content = method === 8 ? zlib.inflateRawSync(slice) : slice;
      return content.toString('utf8');
    }
  }
  throw new Error('word/document.xml not found in DOCX');
}

const corpus = buildDemoCorpus();

test('Crossword Word (.docx) preserves crisp borders, all clues, and leaks ZERO answers in student sheet', async () => {
  const game = generateGame(corpus, {
    gameType: 'gurutzegrama',
    seed: 'EXPORT-TEST-CW',
    title: 'Kardiologia eta Erizaintza',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 10,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  const studentBytes = await buildGameWordBuffer(game, {
    teacher: false,
    settings: { ...DEFAULT_PRINT_SETTINGS, format: 'A4', colorMode: 'bw' },
    lang: 'eu',
  });
  const teacherBytes = await buildGameWordBuffer(game, {
    teacher: true,
    settings: { ...DEFAULT_PRINT_SETTINGS, format: 'A4', colorMode: 'bw' },
    lang: 'eu',
  });

  const studentXml = readDocxXml(studentBytes);
  const teacherXml = readDocxXml(teacherBytes);

  // Crisp printable B&W borders matching SUSTRAI export quality
  assert.match(studentXml, /w:color="000000"/);
  assert.match(studentXml, /w:sz="9"/);
  assert.match(studentXml, /Horizontalak/);
  assert.match(studentXml, /Bertikalak/);

  assert.equal(game.board.kind, 'gurutzegrama');
  for (const w of game.board.entries) {
    assert.ok(studentXml.includes(w.clue), `Missing clue in student DOCX: ${w.id}`);
    // Student DOCX must NOT contain the answer tag or solved word
    assert.equal(
      studentXml.includes(`·  ${w.word}`),
      false,
      `Answer leaked into student DOCX for ${w.word}`
    );
    assert.ok(
      teacherXml.includes(`·  ${w.word}`),
      `Missing answer in teacher DOCX for ${w.word}`
    );
  }
});

test('Hitzkodea Word (.docx) keeps secret target word completely absent from student document', async () => {
  const game = generateGame(corpus, {
    gameType: 'hitzkodea',
    seed: 'EXPORT-TEST-CODE',
    title: 'Kode Sekretua Proba',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 6,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  assert.equal(game.board.kind, 'hitzkodea');
  const studentXml = readDocxXml(
    await buildGameWordBuffer(game, {
      teacher: false,
      settings: DEFAULT_PRINT_SETTINGS,
      lang: 'eu',
    })
  );
  const teacherXml = readDocxXml(
    await buildGameWordBuffer(game, {
      teacher: true,
      settings: DEFAULT_PRINT_SETTINGS,
      lang: 'eu',
    })
  );

  assert.equal(
    studentXml.includes(game.board.targetWord),
    false,
    'Secret target word must NEVER appear in student DOCX'
  );
  assert.ok(
    teacherXml.includes(game.board.targetWord),
    'Secret target word must appear in teacher DOCX'
  );
});

test('Vector PDF exporter generates valid A4, A5, and full multi-page Magazine PDFs', () => {
  const g1 = generateGame(corpus, {
    gameType: 'gurutzegrama',
    seed: 'PDF-G1',
    title: 'Gurutzegrama A4',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 8,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'eu',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });
  const g2 = generateGame(corpus, {
    gameType: 'hitzsudokua',
    seed: 'PDF-G2',
    title: 'Sudoku A5',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 4,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'bilingual',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  const a4Bytes = buildGamePdfBytes(g1, {
    teacher: false,
    settings: { ...DEFAULT_PRINT_SETTINGS, format: 'A4', colorMode: 'bw' },
    lang: 'eu',
  });
  assert.equal(Buffer.from(a4Bytes.slice(0, 5)).toString('ascii'), '%PDF-');
  assert.ok(a4Bytes.length > 1500);

  const a5Bytes = buildGamePdfBytes(g2, {
    teacher: true,
    settings: { ...DEFAULT_PRINT_SETTINGS, format: 'A5', colorMode: 'editorial' },
    lang: 'es',
  });
  assert.equal(Buffer.from(a5Bytes.slice(0, 5)).toString('ascii'), '%PDF-');

  const issue: MagazineIssue = {
    id: 'MAG-TEST-01',
    title: 'Osasun Jokoak #01',
    issueNumber: '01',
    theme: 'Monografikoa',
    subtitle: 'Euskara sanitarioa',
    specialties: ['Kardiologia'],
    difficulty: 'ertaina',
    format: 'A4',
    colorMode: 'bw',
    includeAnswerKey: true,
    allowPedagogicalRepetition: false,
    gameIds: [g1.id, g2.id],
    editorialState: 'approved',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const magPdf = buildMagazinePdfBytes(issue, [g1, g2], DEFAULT_PRINT_SETTINGS, 'eu');
  assert.equal(Buffer.from(magPdf.slice(0, 5)).toString('ascii'), '%PDF-');
  assert.ok(magPdf.length > a4Bytes.length, 'Magazine PDF should be larger than a single sheet');
});

function makeExportGame(gameType: 'gurutzegrama' | 'hitzkodea' | 'hitzsudokua', wordCount: number) {
  return generateGame(corpus, {
    gameType, seed: `EXPORT-REGRESSION-${gameType}`, title: `EXPORT-${gameType}`,
    selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [], wordCount,
    difficulty: 'ertaina', includePhrases: false, clueLang: 'eu',
    excludedCodes: [], includedCodes: [], allowProvisionalSpecialties: true,
  });
}

/** Read actual PDF page objects and their compressed content, without relying on layout estimates. */
function readPdfPageStreams(bytes: Uint8Array): string[] {
  const text = Buffer.from(bytes).toString('latin1');
  const objects = new Map<number, string>();
  for (const match of text.matchAll(/^(\d+) 0 obj\r?\n([\s\S]*?)\r?\nendobj/gm)) {
    objects.set(Number(match[1]), match[2]);
  }
  const pages: string[] = [];
  for (const object of objects.values()) {
    if (!/\/Type \/Page\b/.test(object)) continue;
    const reference = object.match(/\/Contents (\d+) 0 R/);
    assert.ok(reference, 'Page content reference expected');
    const content = objects.get(Number(reference[1]))!;
    const offset = content.indexOf('stream\n') + 'stream\n'.length;
    const length = Number(content.match(/\/Length (\d+)/)![1]);
    const buffer = Buffer.from(content.slice(offset, offset + length), 'latin1');
    pages.push((/\/FlateDecode/.test(content) ? zlib.inflateSync(buffer) : buffer).toString('latin1'));
  }
  return pages;
}

test('Hitzkodea DOCX includes one marked letter box per answer and follows changed extraction positions', async () => {
  const game = makeExportGame('hitzkodea', 6);
  assert.equal(game.board.kind, 'hitzkodea');
  const options = { teacher: false, settings: { ...DEFAULT_PRINT_SETTINGS, colorMode: 'bw' as const }, lang: 'eu' as const };
  const originalXml = readDocxXml(await buildGameWordBuffer(game, options));
  const tables = (originalXml.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g) ?? []).filter(table => !table.includes('OSASUN EUSKARA IKASTEKO'));
  assert.equal(tables.length, game.board.rows.length);
  for (const [index, row] of game.board.rows.entries()) {
    const cells = tables[index].match(/<w:tc>[\s\S]*?<\/w:tc>/g) ?? [];
    assert.equal(cells.length, row.word.length);
    const marked = cells.map((cell, cellIndex) => /w:fill="EEEEEE"/.test(cell) ? cellIndex : -1).filter((value) => value >= 0);
    assert.deepEqual(marked, [row.extractIndex]);
    assert.equal(originalXml.includes(`>${row.word}<`), false, 'Student table must stay unsolved');
  }

  const changed = structuredClone(game);
  assert.equal(changed.board.kind, 'hitzkodea');
  const row = changed.board.rows.find((candidate) => Array.from(candidate.word).some((letter, index) => letter === candidate.extractedLetter && index !== candidate.extractIndex));
  assert.ok(row, 'Fixture must have an alternative position containing the same extracted letter');
  row.extractIndex = Array.from(row.word).findIndex((letter, index) => letter === row.extractedLetter && index !== row.extractIndex);
  const clue = changed.clues.find((candidate) => candidate.id === row.code)!;
  clue.meta = { ...clue.meta, extractPos: row.extractIndex + 1 };
  const changedXml = readDocxXml(await buildGameWordBuffer(changed, options));
  assert.notEqual(changedXml, originalXml, 'Changing an extraction position must change the printed puzzle');
  const changedTables = changedXml.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g)!.filter(table => !table.includes('OSASUN EUSKARA IKASTEKO'));
  const changedCells = changedTables[changed.board.rows.indexOf(row)].match(/<w:tc>[\s\S]*?<\/w:tc>/g)!;
  assert.equal(changedCells.findIndex((cell) => /w:fill="EEEEEE"/.test(cell)), row.extractIndex);
});

test('PDF contents point to real pages after a long puzzle overflows', () => {
  const first = makeExportGame('gurutzegrama', 10);
  const second = makeExportGame('hitzsudokua', 4);
  first.title = 'FIRST-PAGINATION-FIXTURE';
  second.title = 'SECOND-PAGINATION-FIXTURE';
  assert.equal(first.board.kind, 'gurutzegrama');
  for (const entry of first.board.entries) {
    entry.definition_eu = `${entry.definition_eu || entry.clue} ${'Hemen azaltzen da hautatutako kontzeptuaren erabilera eta dagokion testuingurua. '.repeat(8)}`;
    entry.clue = entry.definition_eu;
    const clue = first.clues.find((candidate) => candidate.id === entry.id)!;
    clue.clue = entry.clue;
    clue.definition_eu = entry.definition_eu;
  }
  const now = new Date().toISOString();
  const issue: MagazineIssue = {
    id: 'PAGINATION', title: 'Pagination', issueNumber: '1', theme: '', subtitle: '',
    specialties: [], difficulty: 'ertaina', format: 'A5', colorMode: 'bw', includeAnswerKey: true,
    allowPedagogicalRepetition: false, gameIds: [first.id, second.id], editorialState: 'pending', createdAt: now, updatedAt: now,
  };
  const pages = readPdfPageStreams(buildMagazinePdfBytes(issue, [first, second], DEFAULT_PRINT_SETTINGS, 'eu'));
  const secondStart = pages.findIndex((page, index) => index > 1 && page.includes('SECOND-PAGINATION-FIXTURE')) + 1;
  assert.ok(secondStart > 4, 'Long crossword must occupy more than one physical page');
  assert.ok(pages[1].includes(`(p. ${secondStart})`), `Contents must refer to actual page ${secondStart}`);
  const answerKeyStart = pages.findIndex((page, index) => index >= secondStart && page.includes('FIRST-PAGINATION-FIXTURE')) + 1;
  assert.ok(pages[1].includes(`(p. ${answerKeyStart})`), 'Contents must point to the actual solution section');
});

test('student PDF and Word render Spanish translations only in explicitly bilingual games', async () => {
  const game = makeExportGame('gurutzegrama', 8);
  assert.equal(game.board.kind, 'gurutzegrama');
  const marker = 'CASTELLANO-SENTINEL (acepcion)';
  game.board.entries[0].translation_es = marker;
  const firstEntryId = game.board.entries[0].id;
  const clue = game.clues.find((candidate) => candidate.id === firstEntryId)!;
  clue.translation_es = marker;
  const options = { teacher: false, settings: DEFAULT_PRINT_SETTINGS, lang: 'es' as const };
  const euWord = readDocxXml(await buildGameWordBuffer(game, options));
  const euPdf = readPdfPageStreams(buildGamePdfBytes(game, options)).join('\n');
  assert.equal(euWord.includes('CASTELLANO-SENTINEL'), false);
  assert.equal(euPdf.includes('CASTELLANO-SENTINEL'), false);
  const bilingual = { ...game, clueLang: 'bilingual' as const };
  assert.ok(readDocxXml(await buildGameWordBuffer(bilingual, options)).includes(marker));
  assert.ok(readPdfPageStreams(buildGamePdfBytes(bilingual, options)).join('\n').includes('CASTELLANO-SENTINEL'));
});
