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
