export interface TableTimingMetric {
  table: string;
  rows: number;
  requests: number;
  durationMs: number;
}

export interface OsahitzPerfSnapshot {
  cacheHit: boolean | null;
  cacheReadMs?: number;
  coreReadyMs?: number;
  fullCorpusReadyMs?: number;
  dailyWordleMs?: number;
  fcpMs?: number;
  lcpMs?: number;
  cls?: number;
  tables: Record<string, TableTimingMetric>;
}

const state: OsahitzPerfSnapshot = {
  cacheHit: null,
  tables: {},
};

function syncWindowSnapshot(): void {
  if (typeof window === 'undefined') return;
  (window as unknown as { __osahitzPerf?: OsahitzPerfSnapshot }).__osahitzPerf = {
    ...state,
    tables: { ...state.tables },
  };
}

export function nowMs(): number {
  return typeof performance !== 'undefined' ? Math.round(performance.now()) : Date.now();
}

export function recordPerfField<K extends keyof Omit<OsahitzPerfSnapshot, 'tables'>>(
  field: K,
  value: OsahitzPerfSnapshot[K]
): void {
  state[field] = value;
  syncWindowSnapshot();
}

export function recordTableTiming(metric: TableTimingMetric): void {
  state.tables[metric.table] = {
    ...metric,
    durationMs: Math.round(metric.durationMs),
  };
  syncWindowSnapshot();
}

export function getPerfSnapshot(): OsahitzPerfSnapshot {
  return {
    ...state,
    tables: { ...state.tables },
  };
}

let vitalsObserved = false;

/**
 * Passively records real browser Web Vitals (FCP, LCP, CLS) when supported.
 * Never fabricates values or sends external telemetry.
 */
export function observeWebVitals(): void {
  if (vitalsObserved || typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
    return;
  }
  vitalsObserved = true;
  try {
    const paintObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          recordPerfField('fcpMs', Math.round(entry.startTime));
        }
      }
    });
    paintObs.observe({ type: 'paint', buffered: true });
  } catch {
    // Unsupported entry type
  }
  try {
    const lcpObs = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) recordPerfField('lcpMs', Math.round(last.startTime));
    });
    lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // Unsupported entry type
  }
  try {
    let clsValue = 0;
    const clsObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
        if (!entry.hadRecentInput && typeof entry.value === 'number') {
          clsValue += entry.value;
          recordPerfField('cls', Math.round(clsValue * 10000) / 10000);
        }
      }
    });
    clsObs.observe({ type: 'layout-shift', buffered: true });
  } catch {
    // Unsupported entry type
  }
  syncWindowSnapshot();
}
