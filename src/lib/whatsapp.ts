export function normalizarTelefoneBR(entrada: string): string | null {
  let d = entrada.replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return /^55[1-9]{2}\d{8,9}$/.test(d) ? d : null;
}

const limpar = (s: string) =>
  s.normalize('NFC')
    .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, ' ')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

export function linkCobranca(p: {
  telefone: string; cliente: string; comercio: string; saldoCentavos: number;
}): string | null {
  const fone = normalizarTelefoneBR(p.telefone);
  if (!fone || !Number.isSafeInteger(p.saldoCentavos) || p.saldoCentavos >= 0) return null;
  const valor = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(-p.saldoCentavos / 100);
  const texto =
    `Olá, ${limpar(p.cliente)}! Aqui é do ${limpar(p.comercio)}. ` +
    `Seu saldo em aberto é de ${valor}. Quando puder, fale com a gente para acertar. Obrigado!`;
  return `https://wa.me/${fone}?text=${encodeURIComponent(texto)}`;
}
