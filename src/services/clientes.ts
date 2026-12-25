import type { AtualizacaoCliente, ClienteCadastro, ClienteResumo, NovoCliente } from '../lib/tipos';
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

export async function listarClientesArquivados(): Promise<ClienteResumo[]> {
  const clientes: ClienteResumo[] = [];
  let inicio = 0;
  while (true) {
    const { data, error } = await supabase
      .from('v_clientes_saldo')
      .select('id,owner_id,nome,telefone,aceita_cobranca_whatsapp,arquivado_em,saldo_centavos,ultima_movimentacao_em')
      .not('arquivado_em', 'is', null)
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

export async function obterDadosCliente(clienteId: string): Promise<ClienteCadastro> {
  const { data, error } = await supabase
    .from('clientes')
    .select('id,nome,telefone,observacao,aceita_cobranca_whatsapp')
    .eq('id', clienteId)
    .single();
  if (error) throw error;
  return data as ClienteCadastro;
}

export async function editarCliente(clienteId: string, dados: AtualizacaoCliente): Promise<void> {
  const { error } = await supabase.from('clientes').update(dados).eq('id', clienteId);
  if (error) throw error;
}

export async function arquivarCliente(clienteId: string): Promise<void> {
  const { error } = await supabase
    .from('clientes')
    .update({ arquivado_em: new Date().toISOString() })
    .eq('id', clienteId);
  if (error) throw error;
}

export async function restaurarCliente(clienteId: string): Promise<void> {
  const { error } = await supabase
    .from('clientes')
    .update({ arquivado_em: null })
    .eq('id', clienteId);
  if (error) throw error;
}
