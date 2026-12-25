import { paraCentavos } from '../../src/lib/money';

test.each([['0,01', 1], ['12,5', 1250], ['1.234,56', 123456], ['7', 700]])('%s', (e, v) => {
  expect(paraCentavos(e)).toBe(v);
});

test.each(['', '-1', '0', '1,234', '1.5', 'abc'])('rejeita "%s"', (e) => {
  expect(paraCentavos(e)).toBeNull();
});
