export type ClienteBackup = {
  id: string;
  owner_id: string;
  nome: string;
  telefone: string | null;
  observacao: string | null;
  aceita_cobranca_whatsapp: boolean;
  arquivado_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

export type MovimentacaoBackup = {
  id: string;
  owner_id: string;
  cliente_id: string;
  tipo: 'COMPRA' | 'PAGAMENTO' | 'AJUSTE';
  valor_centavos: number;
  descricao: string | null;
  idempotency_key: string;
  estorno_de: string | null;
  ocorrido_em: string;
  criado_em: string;
};

export type DadosBackup = {
  versao: 1;
  exportado_em: string;
  clientes: ClienteBackup[];
  movimentacoes: MovimentacaoBackup[];
};

export function criarJsonBackup(dados: DadosBackup): string {
  return JSON.stringify(dados, null, 2);
}

function textoCsv(valor: string | null): string {
  if (valor === null) return '';
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return `"${seguro.replace(/"/g, '""')}"`;
}

function linha(colunas: Array<string | number | boolean | null>, indicesNumericos: Set<number> = new Set()): string {
  return colunas.map((valor, indice) => {
    if (valor === null) return '';
    if (indicesNumericos.has(indice)) return String(valor);
    return textoCsv(String(valor));
  }).join(';');
}

function csv(cabecalho: string[], linhas: Array<Array<string | number | boolean | null>>, numericos = new Set<number>()): string {
  return `\uFEFF${[linha(cabecalho), ...linhas.map((item) => linha(item, numericos))].join('\r\n')}`;
}

export function criarCsvClientes(clientes: ClienteBackup[]): string {
  const cabecalho = [
    'id', 'owner_id', 'nome', 'telefone', 'observacao', 'aceita_cobranca_whatsapp',
    'arquivado_em', 'criado_em', 'atualizado_em',
  ];
  const linhas = clientes.map((cliente) => [
    cliente.id, cliente.owner_id, cliente.nome, cliente.telefone, cliente.observacao,
    cliente.aceita_cobranca_whatsapp, cliente.arquivado_em, cliente.criado_em, cliente.atualizado_em,
  ]);
  return csv(cabecalho, linhas);
}

export function criarCsvMovimentacoes(movimentacoes: MovimentacaoBackup[]): string {
  const cabecalho = [
    'id', 'owner_id', 'cliente_id', 'tipo', 'valor_centavos', 'descricao',
    'idempotency_key', 'estorno_de', 'ocorrido_em', 'criado_em',
  ];
  const linhas = movimentacoes.map((movimentacao) => [
    movimentacao.id, movimentacao.owner_id, movimentacao.cliente_id, movimentacao.tipo,
    movimentacao.valor_centavos, movimentacao.descricao, movimentacao.idempotency_key,
    movimentacao.estorno_de, movimentacao.ocorrido_em, movimentacao.criado_em,
  ]);
  return csv(cabecalho, linhas, new Set([4]));
}
