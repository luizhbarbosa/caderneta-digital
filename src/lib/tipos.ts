export type ClienteResumo = {
  id: string;
  owner_id: string;
  nome: string;
  telefone: string | null;
  aceita_cobranca_whatsapp: boolean;
  arquivado_em: string | null;
  saldo_centavos: number;
  ultima_movimentacao_em: string | null;
};

export type NovoCliente = {
  nome: string;
  telefone: string | null;
  observacao: string | null;
};

export type ClienteCadastro = {
  id: string;
  nome: string;
  telefone: string | null;
  observacao: string | null;
  aceita_cobranca_whatsapp: boolean;
};

export type AtualizacaoCliente = Omit<ClienteCadastro, 'id'>;

export type Movimentacao = {
  id: string;
  cliente_id: string;
  tipo: 'COMPRA' | 'PAGAMENTO' | 'AJUSTE';
  valor_centavos: number;
  descricao: string | null;
  idempotency_key?: string;
  estorno_de: string | null;
  ocorrido_em: string;
};

export type NovaMovimentacao = Omit<Movimentacao, 'id' | 'ocorrido_em' | 'estorno_de' | 'idempotency_key'> & {
  idempotency_key: string;
  estorno_de?: string | null;
};
