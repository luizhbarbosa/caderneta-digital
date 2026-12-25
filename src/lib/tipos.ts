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
