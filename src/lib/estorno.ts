export type LancamentoEstornavel = {
  tipo: 'COMPRA' | 'PAGAMENTO' | 'AJUSTE';
  valor_centavos: number;
};

export function valorParaEstorno(lancamento: LancamentoEstornavel): number {
  return lancamento.tipo === 'COMPRA'
    ? lancamento.valor_centavos
    : -lancamento.valor_centavos;
}
