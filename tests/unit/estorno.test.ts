import { valorParaEstorno } from '../../src/lib/estorno';

describe('valorParaEstorno', () => {
  it('inverte COMPRA, PAGAMENTO e AJUSTE', () => {
    expect(valorParaEstorno({ tipo: 'COMPRA', valor_centavos: 1250 })).toBe(1250);
    expect(valorParaEstorno({ tipo: 'PAGAMENTO', valor_centavos: 1250 })).toBe(-1250);
    expect(valorParaEstorno({ tipo: 'AJUSTE', valor_centavos: -400 })).toBe(400);
    expect(valorParaEstorno({ tipo: 'AJUSTE', valor_centavos: 400 })).toBe(-400);
  });
});
