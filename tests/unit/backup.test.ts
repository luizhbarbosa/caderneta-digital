import {
  criarCsvClientes,
  criarCsvMovimentacoes,
  criarJsonBackup,
  type ClienteBackup,
  type MovimentacaoBackup,
} from '../../src/lib/backup';

const cliente: ClienteBackup = {
  id: 'cliente-1',
  owner_id: 'usuario-1',
  nome: 'Ana "Dona"; Silva\nSegunda linha',
  telefone: null,
  observacao: '=SOMA(A1:A2)',
  aceita_cobranca_whatsapp: true,
  arquivado_em: null,
  criado_em: '2025-01-01T00:00:00.000Z',
  atualizado_em: '2025-01-01T00:00:00.000Z',
};

const movimentacao: MovimentacaoBackup = {
  id: 'mov-1',
  owner_id: 'usuario-1',
  cliente_id: 'cliente-1',
  tipo: 'AJUSTE',
  valor_centavos: -1250,
  descricao: '+texto;com separador',
  idempotency_key: 'chave-1',
  estorno_de: null,
  ocorrido_em: '2025-01-02T00:00:00.000Z',
  criado_em: '2025-01-02T00:00:00.000Z',
};

describe('backup', () => {
  it('gera JSON versionado com data e os dois conjuntos', () => {
    const resultado = JSON.parse(criarJsonBackup({
      versao: 1, exportado_em: '2025-01-03T00:00:00.000Z', clientes: [cliente], movimentacoes: [movimentacao],
    }));
    expect(resultado).toEqual({
      versao: 1,
      exportado_em: '2025-01-03T00:00:00.000Z',
      clientes: [cliente],
      movimentacoes: [movimentacao],
    });
  });

  it('CSV de clientes tem BOM, separador, aspas duplicadas, quebra de linha e fórmula neutralizada', () => {
    const csv = criarCsvClientes([cliente]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Ana ""Dona""; Silva\nSegunda linha"');
    expect(csv).toContain(";\"'=SOMA(A1:A2)\";");
  });

  it('CSV de movimentações neutraliza fórmulas textuais e preserva número negativo', () => {
    const csv = criarCsvMovimentacoes([movimentacao]);
    expect(csv).toContain(';"AJUSTE";-1250;"\'+texto;com separador";');
    for (const inicio of ['=fórmula', '+fórmula', '-fórmula', '@fórmula', '\tfórmula', '\rfórmula']) {
      expect(criarCsvClientes([{ ...cliente, nome: inicio }])).toContain(`"'${inicio}"`);
    }
  });
});
