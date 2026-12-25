/** "1.234,56" -> 123456. Retorna null se inválido ou não positivo. */
export function paraCentavos(entrada: string): number | null {
  const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(entrada.trim());
  if (!m) return null;
  const total = Number(m[1].replace(/\./g, '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(total) && total > 0 && total <= 100_000_000 ? total : null;
}
