import type { ClienteResumo, Movimentacao, NovaMovimentacao } from '../lib/tipos';
import { supabase } from './supabase';

const TAMANHO_PAGINA = 50;

export async function obterClienteComSaldo(clienteId: string): Promise<ClienteResumo> {
  const { data, error } = await supabase
    .from('v_clientes_saldo')
    .select('id,owner_id,nome,telefone,aceita_cobranca_whatsapp,arquivado_em,saldo_centavos,ultima_movimentacao_em')
    .eq('id', clienteId)
    .single();
  if (error) throw error;
  return data as ClienteResumo;
}

export async function listarMovimentacoes(
  clienteId: string,
  inicio: number,
): Promise<Movimentacao[]> {
  const { data, error } = await supabase
    .from('movimentacoes')
    .select('id,cliente_id,tipo,valor_centavos,descricao,estorno_de,ocorrido_em')
    .eq('cliente_id', clienteId)
    .order('ocorrido_em', { ascending: false })
    .order('id', { ascending: false })
    .range(inicio, inicio + TAMANHO_PAGINA - 1);
  if (error) throw error;
  return (data ?? []) as Movimentacao[];
}

export async function gravarMovimentacao(movimentacao: NovaMovimentacao): Promise<void> {
  const { error } = await supabase.from('movimentacoes').upsert(movimentacao, {
    onConflict: 'owner_id,idempotency_key',
    ignoreDuplicates: true,
  });
  if (error) throw error;
}

export async function listarIdsEstornados(clienteId: string): Promise<Set<string>> {
  const ids = new Set<string>();
  let inicio = 0;
  while (true) {
    const { data, error } = await supabase
      .from('movimentacoes')
      .select('estorno_de')
      .eq('cliente_id', clienteId)
      .not('estorno_de', 'is', null)
      .order('id', { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    const pagina = (data ?? []) as Array<{ estorno_de: string }>;
    for (const linha of pagina) ids.add(linha.estorno_de);
    if (pagina.length < TAMANHO_PAGINA) return ids;
    inicio += TAMANHO_PAGINA;
  }
}
