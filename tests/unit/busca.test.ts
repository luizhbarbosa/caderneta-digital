import { buscarClientes } from '../../src/lib/busca';
import type { ClienteResumo } from '../../src/lib/tipos';

const clientes: ClienteResumo[] = [
  {
    id: '1', owner_id: 'dono', nome: 'João da Silva', telefone: null,
    aceita_cobranca_whatsapp: true, arquivado_em: null,
    saldo_centavos: -1500, ultima_movimentacao_em: null,
  },
  {
    id: '2', owner_id: 'dono', nome: 'Maria Souza', telefone: null,
    aceita_cobranca_whatsapp: true, arquivado_em: null,
    saldo_centavos: 0, ultima_movimentacao_em: null,
  },
];

describe('buscarClientes', () => {
  it('ignora acentos e diferença entre maiúsculas e minúsculas', () => {
    expect(buscarClientes(clientes, 'JOAO')).toEqual([clientes[0]]);
    expect(buscarClientes(clientes, 'silva')).toEqual([clientes[0]]);
  });

  it('retorna todos quando a busca está vazia ou só tem espaços', () => {
    expect(buscarClientes(clientes, '')).toEqual(clientes);
    expect(buscarClientes(clientes, '   ')).toEqual(clientes);
  });
});
