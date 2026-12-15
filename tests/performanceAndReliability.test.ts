import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { activityFixture } from './activityFixture';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import {
  WORDLE_EXCLUDED_FORMS,
  WORDLE_REVIEWED_MEDICAL_GUESSES,
  wordleDictionary,
} from '../src/engines/newGames';
import {
  buildCachedCorpusRecord,
  computeCorpusContentVersion,
  CORPUS_CACHE_SCHEMA_VERSION,
  isCachedCorpusStale,
  normalizeCacheOrigin,
  validateCachedCorpusRecord,
} from '../src/storage/corpusCache';

test('Corpus cache validates schema, strips credentials/dailyWordle, detects corruption, and invalidates retracted entries', () => {
  assert.equal(
    normalizeCacheOrigin('https://abc123.supabase.co/rest/v1/osasun_entries?apikey=SECRET'),
    'https://abc123.supabase.co'
  );
  assert.equal(normalizeCacheOrigin('not-a-url'), '');

  // Demo corpus is never cached as a live snapshot.
  assert.equal(buildCachedCorpusRecord('https://example.supabase.co', buildDemoCorpus()), null);

  const liveCorpus = { ...activityFixture(), sourceMode: 'oposik' as const };
  const record = buildCachedCorpusRecord(
    'https://example.supabase.co/rest/v1',
    liveCorpus,
    '2026-12-10T10:00:00.000Z'
  );
  assert.ok(record);
  assert.equal(record.meta.schemaVersion, CORPUS_CACHE_SCHEMA_VERSION);
  assert.equal(record.meta.sourceOrigin, 'https://example.supabase.co');
  // Daily Wordle must never persist in corpus cache so stale dates can never be served.
  assert.equal(record.corpus.dailyWordle, undefined);

  // Valid record passes validation.
  const validated = validateCachedCorpusRecord(record, 'https://example.supabase.co');
  assert.ok(validated);
  assert.equal(validated.corpus.entries.length, liveCorpus.entries.length);

  // Wrong origin, wrong schema, or corrupted entry fails closed.
  assert.equal(validateCachedCorpusRecord(record, 'https://other.supabase.co'), null);
  assert.equal(
    validateCachedCorpusRecord({ ...record, meta: { ...record.meta, schemaVersion: 999 } }, 'https://example.supabase.co'),
    null
  );
  assert.equal(
    validateCachedCorpusRecord(
      { ...record, corpus: { ...record.corpus, entries: [{ broken: true }] } },
      'https://example.supabase.co'
    ),
    null
  );

  // Removing/blocking an entry produces a distinct contentVersion so atomic replacement invalidates old entries.
  const versionBefore = computeCorpusContentVersion(liveCorpus);
  const retractedCorpus = {
    ...liveCorpus,
    entries: liveCorpus.entries.slice(1),
  };
  assert.notEqual(computeCorpusContentVersion(retractedCorpus), versionBefore);

  // Staleness check (24h threshold).
  const t0 = Date.parse('2026-12-10T10:00:00.000Z');
  assert.equal(isCachedCorpusStale(record.meta, 24 * 3600 * 1000, t0 + 3600 * 1000), false);
  assert.equal(isCachedCorpusStale(record.meta, 24 * 3600 * 1000, t0 + 25 * 3600 * 1000), true);
});

test('Wordle excludes corrupted LMAUB, DICOM, and sigla entries while accepting reviewed MINAK and SUERO as guesses-only', () => {
  const baseCorpus = activityFixture();
  const sample = baseCorpus.entries[0];
  const corpus = {
    ...baseCorpus,
    entries: [
      ...baseCorpus.entries,
      { ...sample, code: 'TEST-LMAUB', lemma_eu: 'lmaub', status: 'published' as const },
      { ...sample, code: 'TEST-DICOM', lemma_eu: 'DICOM', status: 'published' as const },
      { ...sample, code: 'TEST-SIGLA', lemma_eu: 'elisa', entry_type: 'sigla', status: 'published' as const },
    ],
  };

  const dict5 = wordleDictionary(corpus, 5);
  assert.ok(WORDLE_EXCLUDED_FORMS.has('LMAUB'));
  assert.ok(!dict5.includes('LMAUB'), 'Corrupted LMAUB must be excluded');
  assert.ok(!dict5.includes('DICOM'), 'Unlexicalized DICOM acronym must be excluded');
  assert.ok(!dict5.includes('ELISA'), 'Entries typed as sigla must be excluded');
  assert.ok(!dict5.includes('OSASU'), 'Non-word OSASU must remain excluded');
  assert.ok(dict5.includes('MINAK'), 'Standard Basque plural MINAK must be accepted as a guess');
  assert.ok(WORDLE_REVIEWED_MEDICAL_GUESSES.includes('SUERO'));
  assert.ok(dict5.includes('SUERO'), 'Standard medical loanword SUERO must be accepted as a guess');

  // Holding base MIN or SUERO excludes them cleanly.
  const heldCorpus = {
    ...corpus,
    entries: [
      ...corpus.entries,
      { ...sample, code: 'HOLD-MIN', lemma_eu: 'min', editorial_state: 'blocked' },
      { ...sample, code: 'HOLD-SUERO', lemma_eu: 'suero', editorial_state: 'blocked' },
    ],
  };
  const heldDict5 = wordleDictionary(heldCorpus, 5);
  assert.ok(!heldDict5.includes('MINAK'));
  assert.ok(!heldDict5.includes('SUERO'));

  // Reviewed guesses can never become daily solutions.
  for (const word_eu of ['MINAK', 'SUERO']) {
    assert.throws(() =>
      generateGame(
        { ...corpus, dailyWordle: { ...corpus.dailyWordle!, word_eu } },
        {
          gameType: 'hitz_ezkutua',
          seed: 'DAILY-CHECK-' + word_eu,
          title: 'Test',
          selectedGroupIds: allGroupIds(),
          selectedSpecialtyCodes: [],
          wordCount: 5,
          difficulty: 'ertaina',
          includePhrases: false,
          clueLang: 'eu',
          excludedCodes: [],
          includedCodes: [],
        }
      )
    );
  }
});

test('Production bundle adheres to initial JS size budget and excludes unused hero asset when dist is present', () => {
  const distAssetsDir = path.resolve(process.cwd(), 'dist', 'assets');
  if (!fs.existsSync(distAssetsDir)) return;

  const files = fs.readdirSync(distAssetsDir);
  const entryJs = files.find((f) => /^index-.*\.js$/.test(f));
  assert.ok(entryJs, 'Expected main entry chunk index-*.js in dist/assets');
  const entrySize = fs.statSync(path.join(distAssetsDir, entryJs)).size;
  assert.ok(
    entrySize <= 145 * 1024,
    `Initial entry bundle exceeded 145 KB budget: ${(entrySize / 1024).toFixed(1)} KB`
  );

  // Only the authenticated endpoint may return a printable module.
  const protectedCode = fs.readFileSync('server/studio.generated.mjs','utf8');
  for(const name of ['pdfExporter','wordExporter','PrintSheetPreview','VisualPaper','GameGeneratorView']){
    assert.ok(!files.some(f=>f.startsWith(name+'-')), name+' leaked into assets');
    assert.ok(protectedCode.includes('"'+name+'-'), name+' missing from workshop');
  }
  assert.ok(!protectedCode.includes('__VITE_PRELOAD__'));
  // Initial HTML must NOT eagerly preload heavy engines, Supabase SDK, visual lexicon, demo corpus, or studio library.
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'dist', 'index.html'), 'utf8');
  for (const forbidden of ['game-engines-', 'vendor-supabase-', 'visualLexicon-', 'demoCorpus-', 'editorialLibrary-']) {
    assert.equal(
      indexHtml.includes(forbidden),
      false,
      `dist/index.html must not eagerly preload lazy chunk "${forbidden}" on first paint`
    );
  }

  // Unused 881 KB hero image must not be copied into dist/src/assets.
  const heroPath = path.resolve(process.cwd(), 'dist', 'src', 'assets', 'images', 'puzzle_arcade_hero_1796369279702.jpg');
  assert.equal(fs.existsSync(heroPath), false, 'Unused oversized hero image should not be shipped in dist/');
});

test('voluntary reduce-motion preference persists cleanly and SectionSkeleton renders accessible status markup', async () => {
  const { loadReduceMotionPreference, saveReduceMotionPreference } = await import('../src/storage/themePreference');
  const { SectionSkeleton } = await import('../src/components/ui/OsahitzUI');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const React = await import('react');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  };
  assert.equal(loadReduceMotionPreference(mockStorage), false);
  saveReduceMotionPreference(true, mockStorage);
  assert.equal(loadReduceMotionPreference(mockStorage), true);
  saveReduceMotionPreference(false, mockStorage);
  assert.equal(loadReduceMotionPreference(mockStorage), false);

  const html = renderToStaticMarkup(React.createElement(SectionSkeleton, { variant: 'board', label: 'Cargando tablero' }));
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('data-testid="skeleton-board"'));
  assert.ok(html.includes('Cargando tablero'));
});

