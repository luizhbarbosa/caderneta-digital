import { calcularSaldo, formatarSaldo } from '../../src/lib/saldo';

test('PAGAMENTO - COMPRA + AJUSTE', () => {
  expect(calcularSaldo([
    { tipo: 'COMPRA', valor_centavos: 1000 },
    { tipo: 'PAGAMENTO', valor_centavos: 1500 },
    { tipo: 'AJUSTE', valor_centavos: -100 },
  ])).toBe(400);
  expect(calcularSaldo([])).toBe(0);
});

test('formata devedor, crédito e quitado', () => {
  expect(formatarSaldo(-1250)).toMatch(/^Deve .*12,50$/);
  expect(formatarSaldo(400)).toMatch(/^Crédito de .*4,00$/);
  expect(formatarSaldo(0)).toBe('Quitado');
});
