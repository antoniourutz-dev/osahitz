import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoCorpus } from '../src/data/demoCorpus';
import { allGroupIds } from '../src/data/oposikAdapter';
import { generateGame } from '../src/engines/registry';
import { createChallengeSpec, encodeChallengeUrl, parseChallengeFromSearch, restoreChallengeGame } from '../src/utils/challengeLink';

const corpus = buildDemoCorpus();
const config = {
  gameType: 'gurutzegrama' as const, seed: 'SHARE-INTEGRITY-08', title: 'Eight-word challenge',
  selectedGroupIds: allGroupIds(), selectedSpecialtyCodes: [], wordCount: 8,
  difficulty: 'ertaina' as const, includePhrases: false, clueLang: 'eu' as const,
  excludedCodes: ['UNUSED-EXCLUSION'], includedCodes: [], allowProvisionalSpecialties: true,
};

test('shared challenge preserves actual config and verifies the exact board across reloads', async () => {
  const game = generateGame(corpus, config);
  const spec = await createChallengeSpec(game, corpus, { elapsedSec: 123, hintsUsed: 2 });
  const url = encodeChallengeUrl('https://example.test/play?old=1', spec);
  assert.ok(url.length < 12000);
  const parsed = parseChallengeFromSearch(new URL(url).search)!;
  assert.equal(parsed.version, 2);
  assert.equal(parsed.config?.wordCount, 8);
  assert.equal(parsed.config?.clueLang, 'eu');
  assert.deepEqual(parsed.config?.excludedCodes, config.excludedCodes);
  const restored = await restoreChallengeGame({ ...corpus, loadedAt: 'A later reload' }, parsed);
  assert.deepEqual(restored.board, game.board);
  assert.deepEqual(restored.clues, game.clues);
  assert.deepEqual(restored.solutions, game.solutions);
  assert.equal(parsed.challengerHints, 2);
});

test('a changed corpus or config fails closed instead of opening a different puzzle', async () => {
  const game = generateGame(corpus, config);
  const spec = await createChallengeSpec(game, corpus);
  const changedCorpus = { ...corpus, entries: corpus.entries.map((entry, index) => index ? entry : { ...entry, definition_eu: `${entry.definition_eu} Beste azalpen bat.` }) };
  await assert.rejects(restoreChallengeGame(changedCorpus, spec), /corpus/);
  await assert.rejects(restoreChallengeGame(corpus, { ...spec, engineVersion: 'other-engine' }), /versión/);
  await assert.rejects(restoreChallengeGame(corpus, { ...spec, config: { ...spec.config!, wordCount: 12 } }), /tablero/);
});

test('legacy, malformed and oversized challenge payloads cannot bypass verification', async () => {
  const legacy = parseChallengeFromSearch('?challenge=1&type=gurutzegrama&seed=OLD')!;
  await assert.rejects(restoreChallengeGame(corpus, legacy), /antiguo/);
  const game = generateGame(corpus, config);
  const spec = await createChallengeSpec(game, corpus);
  const url = new URL(encodeChallengeUrl('https://example.test/', spec));
  url.searchParams.set('cfg', JSON.stringify({ ...config, wordCount: 500000 }));
  assert.equal(parseChallengeFromSearch(url.search), null);
  url.searchParams.set('cfg', JSON.stringify(config));
  url.searchParams.set('board', 'invalid');
  assert.equal(parseChallengeFromSearch(url.search), null);
  assert.equal(parseChallengeFromSearch('?' + 'x'.repeat(12001)), null);
});
