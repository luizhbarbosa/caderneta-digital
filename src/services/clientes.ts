import type { ClienteResumo, NovoCliente } from '../lib/tipos';
import { supabase } from './supabase';

const TAMANHO_PAGINA = 100;

export async function listarClientesAtivos(): Promise<ClienteResumo[]> {
  const clientes: ClienteResumo[] = [];
  let inicio = 0;

  while (true) {
    const { data, error } = await supabase
      .from('v_clientes_saldo')
      .select('id,owner_id,nome,telefone,aceita_cobranca_whatsapp,arquivado_em,saldo_centavos,ultima_movimentacao_em')
      .is('arquivado_em', null)
      .order('nome', { ascending: true })
      .order('id', { ascending: true })
      .range(inicio, inicio + TAMANHO_PAGINA - 1);

    if (error) throw error;
    const pagina = (data ?? []) as ClienteResumo[];
    clientes.push(...pagina);
    if (pagina.length < TAMANHO_PAGINA) return clientes;
    inicio += TAMANHO_PAGINA;
  }
}

export async function criarCliente(novo: NovoCliente): Promise<void> {
  const { error } = await supabase.from('clientes').insert(novo);
  if (error) throw error;
}
