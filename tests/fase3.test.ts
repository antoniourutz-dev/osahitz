import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import {
  extractDiscoveredWordsFromGame,
  filterDiscoveredWords,
  mergeDiscoveredWords,
} from '../src/storage/discoveredWords';
import { buildExpressMagazineIssue } from '../src/utils/expressMagazine';
import { buildVictoryCardLines } from '../src/utils/victoryCard';
import { findNextUnsolvedCrosswordId } from '../src/utils/boardInteractions';
import { buildMagazinePdfBytes } from '../src/exporters/pdfExporter';
import { DEFAULT_PRINT_SETTINGS } from '../src/storage/editorialLibrary';

test('discoveredWords extracts authentic corpus terms, merges counts, and filters accurately', () => {
  const corpus = buildDemoCorpus();
  const game = generateGame(corpus, {
    gameType: 'gurutzegrama',
    seed: 'ALBUM-TEST-01',
    title: 'Album Crossword',
    selectedGroupIds: allGroupIds(),
    selectedSpecialtyCodes: [],
    wordCount: 8,
    difficulty: 'ertaina',
    includePhrases: false,
    clueLang: 'bilingual',
    excludedCodes: [],
    includedCodes: [],
    allowProvisionalSpecialties: true,
  });

  const batch1 = extractDiscoveredWordsFromGame(game, corpus, '2026-12-03');
  assert.ok(batch1.length >= 6, 'Expected at least 6 extracted terms from crossword');
  assert.ok(batch1.every((w) => Boolean(w.code && w.lemma_eu && w.meaning_es)));

  const mergedOnce = mergeDiscoveredWords([], batch1);
  assert.equal(mergedOnce.length, batch1.length);
  assert.equal(mergedOnce[0].timesSolved, 1);

  // Solving a second game with overlapping terms increments timesSolved cleanly
  const batch2 = extractDiscoveredWordsFromGame(game, corpus, '2026-12-04');
  const mergedTwice = mergeDiscoveredWords(mergedOnce, batch2);
  assert.equal(mergedTwice.length, batch1.length);
  assert.ok(mergedTwice.every((w) => w.timesSolved === 2 && w.lastSeenDate === '2026-12-04'));

  const first = mergedTwice[0];
  const byLemma = filterDiscoveredWords(mergedTwice, first.lemma_eu.slice(0, 4));
  assert.ok(byLemma.some((w) => w.code === first.code));

  const bySpec = filterDiscoveredWords(mergedTwice, '', first.specialty);
  assert.ok(bySpec.length >= 1 && bySpec.every((w) => w.specialty === first.specialty));
});

test('buildExpressMagazineIssue assembles a pending 4-game issue with a draft vector PDF', () => {
  const corpus = buildDemoCorpus();
  const built = buildExpressMagazineIssue(corpus, {
    themeGroupId: 'all',
    difficulty: 'ertaina',
    format: 'A4',
    colorMode: 'editorial',
    lang: 'es',
    seedBase: 'EXP-TEST-2026',
  });

  assert.equal(built.games.length, 4);
  assert.equal(built.issue.gameIds.length, 4);
  assert.equal(built.issue.editorialState, 'pending');
  assert.ok(built.games.every((game) => game.editorialState === 'pending'));
  assert.equal(new Set(built.games.map((g) => g.gameType)).size, 4);

  // A draft preview is exportable; generation itself must not claim editorial approval.
  const pdfBytes = buildMagazinePdfBytes(built.issue, built.games, DEFAULT_PRINT_SETTINGS, 'es');
  assert.ok(pdfBytes.byteLength > 4000, 'Expected substantial multi-page magazine PDF');
  const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});

test('buildVictoryCardLines and findNextUnsolvedCrosswordId behave deterministically', () => {
  const esLines = buildVictoryCardLines({
    gameName: 'Crucigrama',
    accentHex: '#0D7A82',
    scorePct: 100,
    elapsedSec: 64,
    hintsUsed: 0,
    pointsAwarded: 180,
    streakDays: 4,
    maxCombo: 5,
    lang: 'es',
    isNewBestTime: true,
    beatRival: true,
  });
  assert.equal(esLines.headline, 'Crucigrama');
  assert.equal(esLines.stats[0].value, '01:04');
  assert.equal(esLines.stats[1].value, '+180');
  assert.ok(esLines.footer.includes('Combo ×5'));
  assert.ok(esLines.footer.includes('Nuevo récord'));
  assert.ok(esLines.footer.includes('Reto superado'));

  const entries: { id: string; dir: 'H' | 'V'; number: number }[] = [
    { id: 'v2', dir: 'V', number: 2 },
    { id: 'h1', dir: 'H', number: 1 },
    { id: 'h3', dir: 'H', number: 3 },
    { id: 'v4', dir: 'V', number: 4 },
  ];
  // Reading order is h1 -> h3 -> v2 -> v4
  assert.equal(findNextUnsolvedCrosswordId(entries, 'h1', new Set(['h1', 'h3'])), 'v2');
  assert.equal(findNextUnsolvedCrosswordId(entries, 'v2', new Set(['v2', 'v4'])), 'h1');
});
