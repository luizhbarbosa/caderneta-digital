import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Modal from '../components/Modal';
import FormLancamento from '../components/FormLancamento';
import { valorParaEstorno } from '../lib/estorno';
import { formatarSaldo } from '../lib/saldo';
import type { AtualizacaoCliente, ClienteCadastro, ClienteResumo, Movimentacao } from '../lib/tipos';
import { linkCobranca, normalizarTelefoneBR } from '../lib/whatsapp';
import { arquivarCliente, editarCliente, obterDadosCliente } from '../services/clientes';
import { obterNomeComercio } from '../services/perfil';
import {
  gravarMovimentacao,
  listarIdsEstornados,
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
  const [idsEstornados, setIdsEstornados] = useState<Set<string>>(new Set());
  const [comercio, setComercio] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<ClienteCadastro | null>(null);
  const [erroEdicao, setErroEdicao] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [confirmarArquivamento, setConfirmarArquivamento] = useState(false);
  const [confirmarEstorno, setConfirmarEstorno] = useState<Movimentacao | null>(null);
  const [erroEstorno, setErroEstorno] = useState('');
  const [estornando, setEstornando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [dadosCliente, primeiraPagina, estornados, nomeComercio] = await Promise.all([
        obterClienteComSaldo(clienteId),
        listarMovimentacoes(clienteId, 0),
        listarIdsEstornados(clienteId),
        obterNomeComercio().catch(() => null),
      ]);
      setCliente(dadosCliente);
      setMovimentacoes(primeiraPagina);
      setIdsEstornados(estornados);
      setComercio(nomeComercio);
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

  async function abrirEdicao() {
    setErroEdicao('');
    try {
      setEdicao(await obterDadosCliente(clienteId));
    } catch {
      setErro('Não foi possível abrir os dados do cliente para edição.');
    }
  }

  async function salvarEdicao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edicao) return;
    const nome = edicao.nome.trim();
    const telefoneTexto = edicao.telefone?.trim() ?? '';
    const observacao = edicao.observacao?.trim() ?? '';
    if (!nome || nome.length > 80) {
      setErroEdicao('Informe um nome com até 80 caracteres.');
      return;
    }
    if (observacao.length > 500) {
      setErroEdicao('A observação pode ter até 500 caracteres.');
      return;
    }
    const telefone = telefoneTexto ? normalizarTelefoneBR(telefoneTexto) : null;
    if (telefoneTexto && !telefone) {
      setErroEdicao('Informe um telefone celular válido com DDD.');
      return;
    }
    const atualizacao: AtualizacaoCliente = {
      nome,
      telefone,
      observacao: observacao || null,
      aceita_cobranca_whatsapp: edicao.aceita_cobranca_whatsapp,
    };
    setSalvandoEdicao(true);
    setErroEdicao('');
    try {
      await editarCliente(clienteId, atualizacao);
      setEdicao(null);
      await carregar();
    } catch {
      setErroEdicao('Não foi possível salvar as alterações. Tente novamente.');
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function arquivar() {
    try {
      await arquivarCliente(clienteId);
      window.location.hash = '#/clientes';
    } catch {
      setErro('Não foi possível arquivar o cliente. Tente novamente.');
      setConfirmarArquivamento(false);
    }
  }

  async function estornar(movimentacao: Movimentacao) {
    setEstornando(true);
    setErroEstorno('');
    try {
      await gravarMovimentacao({
        cliente_id: clienteId,
        tipo: 'AJUSTE',
        valor_centavos: valorParaEstorno(movimentacao),
        descricao: `Estorno de ${nomeTipo(movimentacao.tipo).toLocaleLowerCase('pt-BR')}`,
        idempotency_key: crypto.randomUUID(),
        estorno_de: movimentacao.id,
      });
      setConfirmarEstorno(null);
      await carregar();
    } catch (falha) {
      const codigo = typeof falha === 'object' && falha !== null && 'code' in falha
        ? String(falha.code)
        : '';
      setErroEstorno(codigo === '23505'
        ? 'Este lançamento já foi estornado.'
        : 'Não foi possível estornar. Atualize a ficha e tente novamente.');
    } finally {
      setEstornando(false);
    }
  }

  const linkWhatsApp = cliente && comercio && cliente.saldo_centavos < 0 && cliente.telefone && cliente.aceita_cobranca_whatsapp
    ? linkCobranca({
      telefone: cliente.telefone,
      cliente: cliente.nome,
      comercio,
      saldoCentavos: cliente.saldo_centavos,
    })
    : null;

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold" id="ficha-titulo">{cliente.nome}</h2>
        <div className="flex gap-2">
          <button className="min-h-11 rounded-lg border border-slate-300 px-3" onClick={() => void abrirEdicao()} type="button">Editar</button>
          <button className="min-h-11 rounded-lg border border-red-300 px-3 text-red-800" onClick={() => setConfirmarArquivamento(true)} type="button">Arquivar</button>
        </div>
      </div>
      <div className="my-4 rounded-xl bg-blue-50 p-4">
        <p className="text-sm font-medium text-slate-700">Saldo atual</p>
        <p className="text-2xl font-bold">{formatarSaldo(cliente.saldo_centavos)}</p>
      </div>
      {linkWhatsApp && (
        <a
          className="mb-4 inline-flex min-h-11 items-center rounded-lg bg-green-700 px-4 font-semibold text-white"
          href={linkWhatsApp}
          rel="noopener noreferrer"
          target="_blank"
        >
          Cobrar pelo WhatsApp
        </a>
      )}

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
                  {movimentacao.estorno_de && <p className="text-xs text-slate-500">Estorno</p>}
                </div>
                <div className="flex flex-col items-end">
                  <span className="whitespace-nowrap font-medium">{formatarCentavos(movimentacao.valor_centavos)}</span>
                  {movimentacao.estorno_de === null && !idsEstornados.has(movimentacao.id) && (
                    <button
                      className="min-h-11 px-2 text-sm underline"
                      onClick={() => { setErroEstorno(''); setConfirmarEstorno(movimentacao); }}
                      type="button"
                    >
                      Estornar
                    </button>
                  )}
                </div>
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

      {edicao && (
        <Modal aoFechar={() => setEdicao(null)} titulo="Editar cliente">
          <form className="space-y-4" onSubmit={salvarEdicao}>
            <label className="block">
              <span className="mb-1 block font-medium">Nome</span>
              <input className="min-h-12 w-full rounded-lg border border-slate-300 px-3" disabled={salvandoEdicao} maxLength={80} onChange={(event) => setEdicao({ ...edicao, nome: event.target.value })} required value={edicao.nome} />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Telefone</span>
              <input className="min-h-12 w-full rounded-lg border border-slate-300 px-3" disabled={salvandoEdicao} inputMode="tel" onChange={(event) => setEdicao({ ...edicao, telefone: event.target.value })} value={edicao.telefone ?? ''} />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Observação</span>
              <textarea className="min-h-24 w-full rounded-lg border border-slate-300 p-3" disabled={salvandoEdicao} maxLength={500} onChange={(event) => setEdicao({ ...edicao, observacao: event.target.value })} value={edicao.observacao ?? ''} />
            </label>
            <label className="flex min-h-11 items-center gap-3">
              <input checked={edicao.aceita_cobranca_whatsapp} disabled={salvandoEdicao} onChange={(event) => setEdicao({ ...edicao, aceita_cobranca_whatsapp: event.target.checked })} type="checkbox" />
              Aceita cobrança pelo WhatsApp
            </label>
            {erroEdicao && <p className="text-sm text-red-700" role="alert">{erroEdicao}</p>}
            <div className="flex gap-3">
              <button className="min-h-11 flex-1 rounded-lg border border-slate-300" disabled={salvandoEdicao} onClick={() => setEdicao(null)} type="button">Cancelar</button>
              <button className="min-h-11 flex-1 rounded-lg bg-blue-700 font-semibold text-white disabled:opacity-60" disabled={salvandoEdicao} type="submit">{salvandoEdicao ? 'Salvando...' : 'Salvar'}</button>
            </div>
          </form>
        </Modal>
      )}
      {confirmarArquivamento && (
        <Modal aoFechar={() => setConfirmarArquivamento(false)} titulo="Arquivar cliente">
          <p>O cliente sairá da lista de ativos. É possível restaurá-lo depois.</p>
          <div className="mt-5 flex gap-3">
            <button className="min-h-11 flex-1 rounded-lg border border-slate-300" onClick={() => setConfirmarArquivamento(false)} type="button">Cancelar</button>
            <button className="min-h-11 flex-1 rounded-lg bg-red-700 font-semibold text-white" onClick={() => void arquivar()} type="button">Confirmar arquivo</button>
          </div>
        </Modal>
      )}
      {confirmarEstorno && (
        <Modal aoFechar={() => setConfirmarEstorno(null)} titulo="Confirmar estorno">
          <p>Este lançamento receberá um ajuste de {formatarCentavos(valorParaEstorno(confirmarEstorno))}. Deseja continuar?</p>
          {erroEstorno && <p className="mt-3 text-sm text-red-700" role="alert">{erroEstorno}</p>}
          <div className="mt-5 flex gap-3">
            <button className="min-h-11 flex-1 rounded-lg border border-slate-300" disabled={estornando} onClick={() => setConfirmarEstorno(null)} type="button">Cancelar</button>
            <button className="min-h-11 flex-1 rounded-lg bg-red-700 font-semibold text-white disabled:opacity-60" disabled={estornando} onClick={() => void estornar(confirmarEstorno)} type="button">{estornando ? 'Estornando...' : 'Confirmar estorno'}</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
