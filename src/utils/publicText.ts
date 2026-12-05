/** Presentation-only brand cleanup for historical saved provenance. */
export function publicSourceText(value: string): string {
  return value.replace(/\boposik\b/gi, 'Osahitz');
}
