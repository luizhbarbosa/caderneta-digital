import { useCallback, useEffect, useState } from 'react';
import FormLancamento from '../components/FormLancamento';
import { formatarSaldo } from '../lib/saldo';
import type { ClienteResumo, Movimentacao } from '../lib/tipos';
import {
  listarMovimentacoes,
  obterClienteComSaldo,
} from '../services/movimentacoes';

const TAMANHO_PAGINA = 50;
type TipoLancamento = 'COMPRA' | 'PAGAMENTO' | 'AJUSTE';

function formatarCentavos(centavos: number): string {
  const absoluto = BigInt(Math.abs(centavos));
  const fracao = (absoluto % 100n).toString().padStart(2, '0');
  const partes = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .formatToParts(absoluto / 100n);
  const sinal = centavos < 0 ? '−' : '';
  return sinal + partes.map((parte) => parte.type === 'fraction' ? fracao : parte.value).join('');
}

function nomeTipo(tipo: Movimentacao['tipo']): string {
  if (tipo === 'COMPRA') return 'Compra';
  if (tipo === 'PAGAMENTO') return 'Pagamento';
  return 'Ajuste';
}

type Props = { clienteId: string };

export default function FichaCliente({ clienteId }: Props) {
  const [cliente, setCliente] = useState<ClienteResumo | null>(null);
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [erro, setErro] = useState('');
  const [tipoAberto, setTipoAberto] = useState<{ tipo: TipoLancamento; chave: string } | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [dadosCliente, primeiraPagina] = await Promise.all([
        obterClienteComSaldo(clienteId),
        listarMovimentacoes(clienteId, 0),
      ]);
      setCliente(dadosCliente);
      setMovimentacoes(primeiraPagina);
    } catch {
      setErro('Não foi possível carregar a ficha. Verifique sua conexão e tente novamente.');
    } finally {
      setCarregando(false);
    }
  }, [clienteId]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function carregarMais() {
    setCarregandoMais(true);
    try {
      const proximaPagina = await listarMovimentacoes(clienteId, movimentacoes.length);
      setMovimentacoes((atuais) => [...atuais, ...proximaPagina]);
    } catch {
      setErro('Não foi possível carregar mais lançamentos. Tente novamente.');
    } finally {
      setCarregandoMais(false);
    }
  }

  function abrirLancamento(tipo: TipoLancamento) {
    setTipoAberto({ tipo, chave: crypto.randomUUID() });
  }

  if (carregando) return <p aria-live="polite">Carregando ficha...</p>;
  if (erro && !cliente) {
    return (
      <div role="alert">
        <p>{erro}</p>
        <button className="mt-2 min-h-11 underline" onClick={() => void carregar()} type="button">Tentar novamente</button>
      </div>
    );
  }
  if (!cliente) return <p>Cliente não encontrado.</p>;

  return (
    <section aria-labelledby="ficha-titulo">
      <a className="mb-4 inline-flex min-h-11 items-center underline" href="#/clientes">Voltar para clientes</a>
      <h2 className="text-xl font-semibold" id="ficha-titulo">{cliente.nome}</h2>
      <div className="my-4 rounded-xl bg-blue-50 p-4">
        <p className="text-sm font-medium text-slate-700">Saldo atual</p>
        <p className="text-2xl font-bold">{formatarSaldo(cliente.saldo_centavos)}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(['COMPRA', 'PAGAMENTO', 'AJUSTE'] as const).map((tipo) => (
          <button
            className="min-h-11 rounded-lg bg-blue-700 px-2 text-sm font-semibold text-white"
            key={tipo}
            onClick={() => abrirLancamento(tipo)}
            type="button"
          >
            {tipo === 'COMPRA' ? 'Compra' : tipo === 'PAGAMENTO' ? 'Pagamento' : 'Ajuste'}
          </button>
        ))}
      </div>

      {tipoAberto && (
        <FormLancamento
          aoCancelar={() => setTipoAberto(null)}
          aoGravar={async () => {
            setTipoAberto(null);
            await carregar();
          }}
          clienteId={clienteId}
          idempotencyKey={tipoAberto.chave}
          tipo={tipoAberto.tipo}
        />
      )}

      <h3 className="mb-3 mt-7 text-lg font-semibold">Extrato</h3>
      {erro && <p className="mb-3 text-sm text-red-700" role="alert">{erro}</p>}
      {movimentacoes.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-4">Nenhum lançamento ainda.</p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
          {movimentacoes.map((movimentacao) => (
            <li className="px-4 py-3" key={movimentacao.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{nomeTipo(movimentacao.tipo)}</p>
                  {movimentacao.descricao && <p className="text-sm text-slate-600">{movimentacao.descricao}</p>}
                  <time className="text-xs text-slate-500" dateTime={movimentacao.ocorrido_em}>
                    {new Date(movimentacao.ocorrido_em).toLocaleString('pt-BR')}
                  </time>
                </div>
                <span className="whitespace-nowrap font-medium">{formatarCentavos(movimentacao.valor_centavos)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {movimentacoes.length > 0 && movimentacoes.length % TAMANHO_PAGINA === 0 && (
        <button
          className="mt-3 min-h-11 w-full rounded-lg border border-slate-300 px-4"
          disabled={carregandoMais}
          onClick={() => void carregarMais()}
          type="button"
        >
          {carregandoMais ? 'Carregando...' : 'Carregar mais'}
        </button>
      )}
    </section>
  );
}
