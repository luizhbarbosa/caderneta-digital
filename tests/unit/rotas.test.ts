import { lerRotaHash } from '../../src/lib/rotas';

describe('lerRotaHash', () => {
  it('usa clientes como rota inicial e reconhece a lista', () => {
    expect(lerRotaHash('')).toEqual({ tela: 'clientes' });
    expect(lerRotaHash('#/clientes')).toEqual({ tela: 'clientes' });
  });

  it('reconhece ficha de cliente e decodifica o id', () => {
    expect(lerRotaHash('#/cliente/abc-123')).toEqual({ tela: 'cliente', id: 'abc-123' });
    expect(lerRotaHash('#/cliente/id%20com%20espaço')).toEqual({ tela: 'cliente', id: 'id com espaço' });
  });

  it('reconhece ajustes e rejeita rotas inválidas', () => {
    expect(lerRotaHash('#/ajustes')).toEqual({ tela: 'ajustes' });
    expect(lerRotaHash('#/cliente/')).toEqual({ tela: 'nao-encontrada' });
    expect(lerRotaHash('#/desconhecida')).toEqual({ tela: 'nao-encontrada' });
  });
});
