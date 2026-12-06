import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { normalizeAnswer } from '../src/engines/prng';

export interface LexicalAuditRow {
  code: string;
  lemma_eu: string;
  meaning_es: string;
  definition_eu: string;
}

/** Read-only screening. Repeated definitions can be legitimate synonyms;
 * these candidates always need human review and never modify eligibility. */
export function auditLexicon(rows: readonly LexicalAuditRow[]) {
  const definitions = new Map<string, LexicalAuditRow[]>();
  const forms = new Map<string, LexicalAuditRow[]>();
  for (const row of rows) {
    const definition = row.definition_eu.trim().replace(/\s+/g, ' ');
    if (definition) definitions.set(definition, [...(definitions.get(definition) || []), row]);
    const form = normalizeAnswer(row.lemma_eu);
    if (form) forms.set(form, [...(forms.get(form) || []), row]);
  }
  return {
    total: rows.length,
    missingDefinitions: rows.filter(row => !row.definition_eu.trim()).map(row => row.code),
    numericLemmas: rows.filter(row => /\p{N}/u.test(row.lemma_eu)).map(row => ({ code: row.code, lemma_eu: row.lemma_eu })),
    normalizedFormCollisions: [...forms.entries()]
      .filter(([, group]) => new Set(group.map(row => row.lemma_eu)).size > 1)
      .map(([form, group]) => ({ form, entries: group.map(({ code, lemma_eu }) => ({ code, lemma_eu })) })),
    sharedDefinitions: [...definitions.entries()]
      .filter(([, group]) => new Set(group.map(row => normalizeAnswer(row.lemma_eu))).size > 1)
      .map(([definition_eu, group]) => ({ definition_eu, entries: group.map(({ code, lemma_eu }) => ({ code, lemma_eu })) })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Uso: node --import tsx scripts/auditLexicon.ts entradas.json [informe.json]');
  const input = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const rows = Array.isArray(input) ? input : input.entries;
  if (!Array.isArray(rows) || rows.some(row => ['code', 'lemma_eu', 'meaning_es', 'definition_eu'].some(field => typeof row[field] !== 'string'))) {
    throw new Error('Se necesita una lista de entradas con código, lema, traducción y definición.');
  }
  const report = JSON.stringify(auditLexicon(rows), null, 2) + '\n';
  if (process.argv[3]) writeFileSync(process.argv[3], report);
  else process.stdout.write(report);
}
