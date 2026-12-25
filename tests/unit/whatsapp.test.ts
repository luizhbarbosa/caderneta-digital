import { linkCobranca, normalizarTelefoneBR } from '../../src/lib/whatsapp';

test('normaliza telefone', () => {
  expect(normalizarTelefoneBR('(75) 99999-0000')).toBe('5575999990000');
  expect(normalizarTelefoneBR('55 99999-0000')).toBe('5555999990000');
  expect(normalizarTelefoneBR('123')).toBeNull();
});

const base = { telefone: '75999990000', cliente: 'Ana & Cia #1\n', comercio: 'Mercadinho' };

test('codifica a mensagem uma vez', () => {
  const url = new URL(linkCobranca({ ...base, saldoCentavos: -1250 })!);
  expect(url.searchParams.get('text')).toContain('Olá, Ana & Cia #1!');
  expect(url.searchParams.get('text')).toContain('12,50');
});

test('não cobra quem não deve', () => {
  expect(linkCobranca({ ...base, saldoCentavos: 0 })).toBeNull();
  expect(linkCobranca({ ...base, saldoCentavos: 500 })).toBeNull();
});
