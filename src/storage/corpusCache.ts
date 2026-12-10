import type { CorpusSnapshot } from '../types/osasun';

export const CORPUS_CACHE_SCHEMA_VERSION = 1;
const DB_NAME = 'osahitz_corpus_cache_v1';
const STORE_NAME = 'snapshots';
export const DEFAULT_CACHE_STALE_MS = 24 * 60 * 60 * 1000;

export interface CachedCorpusMeta {
  schemaVersion: number;
  sourceOrigin: string;
  contentVersion: string;
  updatedAt: string;
  entryCount: number;
  consultationCount: number;
}

export interface CachedCorpusRecord {
  key: string;
  meta: CachedCorpusMeta;
  corpus: CorpusSnapshot;
}

/**
 * Extracts only the public origin (protocol + host) for cache keying.
 * Never persists API keys, tokens, query parameters, or user data.
 */
export function normalizeCacheOrigin(rawUrl: string): string {
  try {
    return new URL(rawUrl).origin.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Deterministic lightweight fingerprint of published corpus content so
 * updates, retractions, or editorial holds always produce a new version token.
 */
export function computeCorpusContentVersion(corpus: CorpusSnapshot): string {
  let hash = 2166136261;
  const mix = (text: string) => {
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  };
  const entries = corpus.entries
    .map((e) => `${e.code}:${e.lemma_eu}:${e.status}:${e.editorial_state}`)
    .sort();
  for (const row of entries) mix(row);
  mix(`|items:${corpus.items.length}|senses:${corpus.senses.length}|cons:${corpus.consultations?.length || 0}`);
  return `v${CORPUS_CACHE_SCHEMA_VERSION}-${entries.length}-${(hash >>> 0).toString(36)}`;
}

export function buildCachedCorpusRecord(
  sourceUrl: string,
  corpus: CorpusSnapshot,
  nowIso = new Date().toISOString()
): CachedCorpusRecord | null {
  const origin = normalizeCacheOrigin(sourceUrl);
  if (!origin || corpus.sourceMode !== 'oposik' || !Array.isArray(corpus.entries) || corpus.entries.length === 0) {
    return null;
  }
  // Never store dailyWordle in the reusable corpus cache so stale daily solutions can never leak.
  const sanitizedCorpus: CorpusSnapshot = {
    ...corpus,
    dailyWordle: undefined,
  };
  return {
    key: `corpus:${origin}`,
    meta: {
      schemaVersion: CORPUS_CACHE_SCHEMA_VERSION,
      sourceOrigin: origin,
      contentVersion: computeCorpusContentVersion(sanitizedCorpus),
      updatedAt: nowIso,
      entryCount: sanitizedCorpus.entries.length,
      consultationCount: sanitizedCorpus.consultations?.length || 0,
    },
    corpus: sanitizedCorpus,
  };
}

export function validateCachedCorpusRecord(
  raw: unknown,
  expectedOrigin: string
): CachedCorpusRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Partial<CachedCorpusRecord>;
  if (!rec.meta || !rec.corpus || typeof rec.key !== 'string') return null;
  if (rec.meta.schemaVersion !== CORPUS_CACHE_SCHEMA_VERSION) return null;
  if (rec.meta.sourceOrigin !== expectedOrigin) return null;
  if (!Number.isFinite(Date.parse(rec.meta.updatedAt))) return null;
  const c = rec.corpus;
  if (c.sourceMode !== 'oposik' || !Array.isArray(c.entries) || c.entries.length === 0) return null;
  if (!Array.isArray(c.specialties) || !Array.isArray(c.assignments)) return null;
  if (!Array.isArray(c.items) || !Array.isArray(c.senses) || !Array.isArray(c.sources) || !Array.isArray(c.evidence)) {
    return null;
  }
  // Verify core shape of first & last entries to detect corrupted records fast.
  const sample = [c.entries[0], c.entries[c.entries.length - 1]];
  if (sample.some((e) => !e || typeof e.code !== 'string' || typeof e.lemma_eu !== 'string')) {
    return null;
  }
  // Ensure dailyWordle is stripped even if an older record somehow carried one.
  return {
    key: rec.key,
    meta: rec.meta,
    corpus: { ...c, dailyWordle: undefined },
  };
}

export function isCachedCorpusStale(
  meta: Pick<CachedCorpusMeta, 'updatedAt'>,
  maxAgeMs = DEFAULT_CACHE_STALE_MS,
  nowMs = Date.now()
): boolean {
  const ts = Date.parse(meta.updatedAt);
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts > maxAgeMs;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, CORPUS_CACHE_SCHEMA_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCachedCorpus(
  sourceUrl: string
): Promise<CachedCorpusRecord | null> {
  const origin = normalizeCacheOrigin(sourceUrl);
  if (!origin) return null;
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(`corpus:${origin}`);
      req.onsuccess = () => {
        const valid = validateCachedCorpusRecord(req.result, origin);
        if (!valid && req.result !== undefined) {
          // Recover automatically from corrupted or incompatible cache entries.
          void clearCachedCorpus(sourceUrl);
        }
        resolve(valid);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveCachedCorpus(
  sourceUrl: string,
  corpus: CorpusSnapshot
): Promise<CachedCorpusMeta | null> {
  const record = buildCachedCorpusRecord(sourceUrl, corpus);
  if (!record) return null;
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      // Full atomic replacement guarantees withdrawn/blocked entries never linger.
      const req = store.put(record);
      req.onsuccess = () => resolve(record.meta);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearCachedCorpus(sourceUrl?: string): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (sourceUrl) {
        const origin = normalizeCacheOrigin(sourceUrl);
        if (origin) store.delete(`corpus:${origin}`);
      } else {
        store.clear();
      }
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); resolve(); };
    } catch {
      db.close();
      resolve();
    }
  });
}
