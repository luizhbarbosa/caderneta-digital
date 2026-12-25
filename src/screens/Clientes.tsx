import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { buscarClientes } from '../lib/busca';
import { formatarSaldo } from '../lib/saldo';
import type { ClienteResumo } from '../lib/tipos';
import { normalizarTelefoneBR } from '../lib/whatsapp';
import { criarCliente, listarClientesAtivos } from '../services/clientes';
import Modal from '../components/Modal';

function formatarReais(centavos: bigint): string {
  const reais = centavos / 100n;
  const centavosTexto = (centavos % 100n).toString().padStart(2, '0');
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .formatToParts(reais)
    .map((parte) => parte.type === 'fraction' ? centavosTexto : parte.value)
    .join('');
}

export default function Clientes() {
  const [clientes, setClientes] = useState<ClienteResumo[]>([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [observacao, setObservacao] = useState('');
  const [erroFormulario, setErroFormulario] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setClientes(await listarClientesAtivos());
    } catch {
      setErro('Não foi possível carregar os clientes. Verifique sua conexão e tente novamente.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void carregar(); }, [carregar]);

  const encontrados = useMemo(() => buscarClientes(clientes, busca), [clientes, busca]);
  const totalAReceber = clientes.reduce(
    (total, cliente) => cliente.saldo_centavos < 0
      ? total + BigInt(-cliente.saldo_centavos)
      : total,
    0n,
  );

  function abrirCadastro() {
    setNome('');
    setTelefone('');
    setObservacao('');
    setErroFormulario('');
    setModalAberto(true);
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nomeLimpo = nome.trim();
    const telefoneLimpo = telefone.trim();
    const observacaoLimpa = observacao.trim();
    if (nomeLimpo.length < 1 || nomeLimpo.length > 80) {
      setErroFormulario('Informe um nome com até 80 caracteres.');
      return;
    }
    if (observacaoLimpa.length > 500) {
      setErroFormulario('A observação pode ter até 500 caracteres.');
      return;
    }
    const telefoneNormalizado = telefoneLimpo ? normalizarTelefoneBR(telefoneLimpo) : null;
    if (telefoneLimpo && !telefoneNormalizado) {
      setErroFormulario('Informe um telefone celular válido com DDD.');
      return;
    }

    setErroFormulario('');
    setSalvando(true);
    try {
      await criarCliente({
        nome: nomeLimpo,
        telefone: telefoneNormalizado,
        observacao: observacaoLimpa || null,
      });
      setModalAberto(false);
      await carregar();
    } catch {
      setErroFormulario('Não foi possível salvar o cliente. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section aria-labelledby="clientes-titulo">
      <div className="mb-5 rounded-xl bg-blue-50 p-4">
        <p className="text-sm font-medium text-slate-700">Total a receber</p>
        <p className="text-2xl font-bold">{formatarReais(totalAReceber)}</p>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold" id="clientes-titulo">Clientes</h2>
        <button
          className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white"
          onClick={abrirCadastro}
          type="button"
        >
          Novo cliente
        </button>
      </div>

      <label className="mb-4 block">
        <span className="mb-1 block font-medium">Buscar cliente</span>
        <input
          className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Nome do cliente"
          type="search"
          value={busca}
        />
      </label>

      {carregando ? (
        <p aria-live="polite">Carregando clientes...</p>
      ) : erro ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4" role="alert">
          <p>{erro}</p>
          <button className="mt-2 min-h-11 underline" onClick={() => void carregar()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : encontrados.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-4">
          {clientes.length === 0 ? 'Nenhum cliente cadastrado.' : 'Nenhum cliente encontrado.'}
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
          {encontrados.map((cliente) => (
            <li key={cliente.id}>
              <a className="block min-h-16 px-4 py-3" href={`#/cliente/${encodeURIComponent(cliente.id)}`}>
                <span className="block font-semibold">{cliente.nome}</span>
                <span className="text-sm text-slate-600">{formatarSaldo(cliente.saldo_centavos)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {modalAberto && (
        <Modal aoFechar={() => setModalAberto(false)} titulo="Novo cliente">
          <form className="space-y-4" onSubmit={salvar}>
            <label className="block">
              <span className="mb-1 block font-medium">Nome</span>
              <input
                autoFocus
                className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
                disabled={salvando}
                maxLength={80}
                onChange={(event) => setNome(event.target.value)}
                required
                value={nome}
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Telefone (opcional)</span>
              <input
                autoComplete="tel"
                className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
                disabled={salvando}
                inputMode="tel"
                onChange={(event) => setTelefone(event.target.value)}
                type="tel"
                value={telefone}
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-medium">Observação (opcional)</span>
              <textarea
                className="min-h-24 w-full rounded-lg border border-slate-300 p-3"
                disabled={salvando}
                maxLength={500}
                onChange={(event) => setObservacao(event.target.value)}
                value={observacao}
              />
            </label>
            {erroFormulario && <p className="text-sm text-red-700" role="alert">{erroFormulario}</p>}
            <div className="flex gap-3">
              <button
                className="min-h-11 flex-1 rounded-lg border border-slate-300 px-4"
                disabled={salvando}
                onClick={() => setModalAberto(false)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className="min-h-11 flex-1 rounded-lg bg-blue-700 px-4 font-semibold text-white disabled:opacity-60"
                disabled={salvando}
                type="submit"
              >
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
