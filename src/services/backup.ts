import type { ClienteBackup, DadosBackup, MovimentacaoBackup } from '../lib/backup';
import { supabase } from './supabase';

const TAMANHO_PAGINA = 500;

async function todosClientes(): Promise<ClienteBackup[]> {
  const resultado: ClienteBackup[] = [];
  let inicio = 0;
  while (true) {
    const { data, error } = await supabase
      .from('clientes')
      .select('id,owner_id,nome,telefone,observacao,aceita_cobranca_whatsapp,arquivado_em,criado_em,atualizado_em')
      .order('id', { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    const pagina = (data ?? []) as ClienteBackup[];
    if (pagina.length === 0) return resultado;
    resultado.push(...pagina);
    inicio += TAMANHO_PAGINA;
  }
}

async function todasMovimentacoes(): Promise<MovimentacaoBackup[]> {
  const resultado: MovimentacaoBackup[] = [];
  let inicio = 0;
  while (true) {
    const { data, error } = await supabase
      .from('movimentacoes')
      .select('id,owner_id,cliente_id,tipo,valor_centavos,descricao,idempotency_key,estorno_de,ocorrido_em,criado_em')
      .order('id', { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    const pagina = (data ?? []) as MovimentacaoBackup[];
    if (pagina.length === 0) return resultado;
    resultado.push(...pagina);
    inicio += TAMANHO_PAGINA;
  }
}

export async function obterBackupCompleto(): Promise<DadosBackup> {
  const [clientes, movimentacoes] = await Promise.all([todosClientes(), todasMovimentacoes()]);
  return { versao: 1, exportado_em: new Date().toISOString(), clientes, movimentacoes };
}
