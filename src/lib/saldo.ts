export type Lancamento = { tipo: 'COMPRA' | 'PAGAMENTO' | 'AJUSTE'; valor_centavos: number };

/** Mesma regra da view v_clientes_saldo, que continua sendo a fonte oficial. */
export function calcularSaldo(lancamentos: Lancamento[]): number {
  return lancamentos.reduce(
    (s, l) => s + (l.tipo === 'COMPRA' ? -l.valor_centavos : l.valor_centavos), 0);
}

export function formatarSaldo(centavos: number): string {
  if (centavos === 0) return 'Quitado';
  const valor = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(Math.abs(centavos) / 100);
  return centavos < 0 ? `Deve ${valor}` : `Crédito de ${valor}`;
}
