import type { SupabaseClient } from '@supabase/supabase-js';
import { anonimo, usuarioA, usuarioB } from './setup';

declare function require(name: string): unknown;
const { randomUUID } = require('crypto') as { randomUUID: () => string };

jest.setTimeout(30_000);

async function criarCliente(client: SupabaseClient, nome = 'Cliente de integração'): Promise<string> {
  const { data, error } = await client.from('clientes').insert({ nome }).select('id').single();
  if (error) throw error;
  if (!data) throw new Error('A criação do cliente não retornou dados.');
  return data.id;
}

function exigirDados<T>(data: T | null, error: unknown): T {
  if (error) throw error;
  if (data === null) throw new Error('A consulta não retornou dados.');
  return data;
}

function lancamento(
  clienteId: string,
  tipo: 'COMPRA' | 'PAGAMENTO' | 'AJUSTE',
  valorCentavos: number,
  extras: Record<string, unknown> = {},
) {
  return {
    cliente_id: clienteId,
    tipo,
    valor_centavos: valorCentavos,
    idempotency_key: randomUUID(),
    ...extras,
  };
}

describe('ledger e isolamento RLS', () => {
  it('B não lê clientes, movimentações nem view de A', async () => {
    const clienteId = await criarCliente(usuarioA);
    const inserted = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'COMPRA', 800),
    );
    expect(inserted.error).toBeNull();

    const clientes = await usuarioB.from('clientes').select('id').eq('id', clienteId);
    const movimentacoes = await usuarioB.from('movimentacoes').select('id').eq('cliente_id', clienteId);
    const saldo = await usuarioB.from('v_clientes_saldo').select('id').eq('id', clienteId);
    expect(clientes.error).toBeNull();
    expect(clientes.data).toEqual([]);
    expect(movimentacoes.error).toBeNull();
    expect(movimentacoes.data).toEqual([]);
    expect(saldo.error).toBeNull();
    expect(saldo.data).toEqual([]);
  });

  it('B não insere em cliente de A e seu update afeta zero linhas', async () => {
    const clienteId = await criarCliente(usuarioA);
    const inserted = await usuarioB.from('movimentacoes').insert(
      lancamento(clienteId, 'COMPRA', 500),
    );
    expect(inserted.error).not.toBeNull();

    const updated = await usuarioB
      .from('clientes')
      .update({ nome: 'Tentativa de alteração' })
      .eq('id', clienteId)
      .select('id');
    expect(updated.error).toBeNull();
    expect(updated.data).toEqual([]);
  });

  it('anônimo não lê nem grava dados', async () => {
    const leitura = await anonimo.from('clientes').select('id');
    const leituraLedger = await anonimo.from('movimentacoes').select('id');
    const escrita = await anonimo.from('clientes').insert({ nome: 'Anônimo' });
    expect(leitura.error).not.toBeNull();
    expect(leituraLedger.error).not.toBeNull();
    expect(escrita.error).not.toBeNull();
  });

  it('update e delete no ledger falham', async () => {
    const clienteId = await criarCliente(usuarioA);
    const created = await usuarioA
      .from('movimentacoes')
      .insert(lancamento(clienteId, 'COMPRA', 700))
      .select('id')
      .single();
    const createdData = exigirDados(created.data, created.error);

    const update = await usuarioA
      .from('movimentacoes')
      .update({ descricao: 'alterado' })
      .eq('id', createdData.id);
    const deletion = await usuarioA.from('movimentacoes').delete().eq('id', createdData.id);
    expect(update.error).not.toBeNull();
    expect(deletion.error).not.toBeNull();
  });

  it('calcula saldo de 400 centavos e retorna zero sem lançamentos', async () => {
    const clienteId = await criarCliente(usuarioA);
    const vazio = await usuarioA.from('v_clientes_saldo').select('saldo_centavos').eq('id', clienteId).single();
    expect(exigirDados(vazio.data, vazio.error).saldo_centavos).toBe(0);

    const inserted = await usuarioA.from('movimentacoes').insert([
      lancamento(clienteId, 'COMPRA', 1000),
      lancamento(clienteId, 'PAGAMENTO', 1500),
      lancamento(clienteId, 'AJUSTE', -100, { descricao: 'Correção de integração' }),
    ]);
    expect(inserted.error).toBeNull();
    const result = await usuarioA.from('v_clientes_saldo').select('saldo_centavos').eq('id', clienteId).single();
    expect(exigirDados(result.data, result.error).saldo_centavos).toBe(400);
  });

  it('duas gravações simultâneas com a mesma chave deixam uma linha', async () => {
    const clienteId = await criarCliente(usuarioA);
    const idempotencyKey = randomUUID();
    const record = lancamento(clienteId, 'COMPRA', 1200, { idempotency_key: idempotencyKey });
    const results = await Promise.all([
      usuarioA.from('movimentacoes').insert(record),
      usuarioA.from('movimentacoes').insert(record),
    ]);
    const rows = await usuarioA
      .from('movimentacoes')
      .select('id')
      .eq('idempotency_key', idempotencyKey);
    expect(rows.error).toBeNull();
    expect(rows.data).toHaveLength(1);
    expect(results.filter((result) => result.error === null)).toHaveLength(1);
  });

  it('estorno correto zera o efeito; valor errado e segundo estorno falham', async () => {
    const clienteId = await criarCliente(usuarioA);
    const original = await usuarioA
      .from('movimentacoes')
      .insert(lancamento(clienteId, 'COMPRA', 900))
      .select('id')
      .single();
    const originalData = exigirDados(original.data, original.error);

    const wrong = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'AJUSTE', 899, {
        descricao: 'Estorno com valor incorreto',
        estorno_de: originalData.id,
      }),
    );
    expect(wrong.error).not.toBeNull();

    const reversal = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'AJUSTE', 900, {
        descricao: 'Estorno de compra',
        estorno_de: originalData.id,
      }),
    );
    expect(reversal.error).toBeNull();
    const second = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'AJUSTE', 900, {
        descricao: 'Segundo estorno',
        estorno_de: originalData.id,
      }),
    );
    expect(second.error).not.toBeNull();

    const saldo = await usuarioA.from('v_clientes_saldo').select('saldo_centavos').eq('id', clienteId).single();
    expect(exigirDados(saldo.data, saldo.error).saldo_centavos).toBe(0);
  });

  it('rejeita valor zero, COMPRA negativa e AJUSTE sem descrição', async () => {
    const clienteId = await criarCliente(usuarioA);
    const zero = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'PAGAMENTO', 0),
    );
    const negativePurchase = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'COMPRA', -100),
    );
    const undescribedAdjustment = await usuarioA.from('movimentacoes').insert(
      lancamento(clienteId, 'AJUSTE', 100, { descricao: '  ' }),
    );
    expect(zero.error).not.toBeNull();
    expect(negativePurchase.error).not.toBeNull();
    expect(undescribedAdjustment.error).not.toBeNull();
  });
});
