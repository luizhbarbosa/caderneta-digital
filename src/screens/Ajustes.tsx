import { useEffect, useState, type FormEvent } from 'react';
import {
  criarCsvClientes,
  criarCsvMovimentacoes,
  criarJsonBackup,
} from '../lib/backup';
import type { ClienteResumo } from '../lib/tipos';
import { listarClientesArquivados, restaurarCliente } from '../services/clientes';
import { obterBackupCompleto } from '../services/backup';
import { obterNomeComercio, sair, salvarNomeComercio } from '../services/perfil';

type FormatoBackup = 'json' | 'clientes' | 'movimentacoes';

function baixarArquivo(nome: string, conteudo: string, tipo: string) {
  const arquivo = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function Ajustes() {
  const [comercio, setComercio] = useState('');
  const [arquivados, setArquivados] = useState<ClienteResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvandoComercio, setSalvandoComercio] = useState(false);
  const [baixando, setBaixando] = useState<FormatoBackup | null>(null);
  const [restaurandoId, setRestaurandoId] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    let ativo = true;
    void Promise.all([obterNomeComercio(), listarClientesArquivados()])
      .then(([nome, lista]) => {
        if (!ativo) return;
        setComercio(nome ?? '');
        setArquivados(lista);
      })
      .catch(() => {
        if (ativo) setErro('Não foi possível carregar os ajustes. Tente novamente.');
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nome = comercio.trim();
    if (!nome) {
      setErro('Informe o nome do comércio.');
      return;
    }
    setSalvandoComercio(true);
    setErro('');
    setMensagem('');
    try {
      await salvarNomeComercio(nome);
      setComercio(nome);
      setMensagem('Nome do comércio salvo.');
    } catch {
      setErro('Não foi possível salvar o nome do comércio.');
    } finally {
      setSalvandoComercio(false);
    }
  }

  async function exportar(formato: FormatoBackup) {
    setBaixando(formato);
    setErro('');
    setMensagem('');
    try {
      const dados = await obterBackupCompleto();
      if (formato === 'json') {
        baixarArquivo('caderneta-backup.json', criarJsonBackup(dados), 'application/json;charset=utf-8');
      } else if (formato === 'clientes') {
        baixarArquivo('clientes.csv', criarCsvClientes(dados.clientes), 'text/csv;charset=utf-8');
      } else {
        baixarArquivo('movimentacoes.csv', criarCsvMovimentacoes(dados.movimentacoes), 'text/csv;charset=utf-8');
      }
      setMensagem('Arquivo pronto para baixar.');
    } catch {
      setErro('Não foi possível preparar o backup completo. Nenhum arquivo foi baixado.');
    } finally {
      setBaixando(null);
    }
  }

  async function restaurar(clienteId: string) {
    setRestaurandoId(clienteId);
    setErro('');
    try {
      await restaurarCliente(clienteId);
      setArquivados((atuais) => atuais.filter((cliente) => cliente.id !== clienteId));
      setMensagem('Cliente restaurado.');
    } catch {
      setErro('Não foi possível restaurar o cliente.');
    } finally {
      setRestaurandoId(null);
    }
  }

  async function encerrarSessao() {
    setErro('');
    try {
      await sair();
    } catch {
      setErro('Não foi possível sair agora. Tente novamente.');
    }
  }

  if (carregando) return <p aria-live="polite">Carregando ajustes...</p>;

  return (
    <section className="space-y-8" aria-labelledby="ajustes-titulo">
      <h2 className="text-xl font-semibold" id="ajustes-titulo">Ajustes</h2>
      {erro && <p className="rounded-lg bg-red-50 p-3 text-red-800" role="alert">{erro}</p>}
      {mensagem && <p className="rounded-lg bg-green-50 p-3 text-green-800" role="status">{mensagem}</p>}

      <section aria-labelledby="comercio-titulo">
        <h3 className="mb-3 text-lg font-semibold" id="comercio-titulo">Nome do comércio</h3>
        <form className="space-y-3" onSubmit={salvar}>
          <label className="block">
            <span className="mb-1 block font-medium">Nome usado nas cobranças</span>
            <input
              className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
              disabled={salvandoComercio}
              maxLength={80}
              onChange={(event) => setComercio(event.target.value)}
              required
              value={comercio}
            />
          </label>
          <button className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white disabled:opacity-60" disabled={salvandoComercio} type="submit">
            {salvandoComercio ? 'Salvando...' : 'Salvar nome'}
          </button>
        </form>
      </section>

      <section aria-labelledby="arquivados-titulo">
        <h3 className="mb-3 text-lg font-semibold" id="arquivados-titulo">Clientes arquivados</h3>
        {arquivados.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-4">Nenhum cliente arquivado.</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {arquivados.map((cliente) => (
              <li className="flex min-h-16 items-center justify-between gap-3 px-4 py-2" key={cliente.id}>
                <span className="font-medium">{cliente.nome}</span>
                <button
                  className="min-h-11 rounded-lg border border-slate-300 px-3 underline disabled:opacity-60"
                  disabled={restaurandoId !== null}
                  onClick={() => void restaurar(cliente.id)}
                  type="button"
                >
                  {restaurandoId === cliente.id ? 'Restaurando...' : 'Restaurar'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="backup-titulo">
        <h3 className="mb-3 text-lg font-semibold" id="backup-titulo">Backup</h3>
        <p className="mb-3 text-sm text-slate-600">Cada arquivo é preparado somente depois de carregar todos os dados.</p>
        <div className="grid gap-2">
          <button className="min-h-11 rounded-lg border border-slate-300 px-4 text-left disabled:opacity-60" disabled={baixando !== null} onClick={() => void exportar('json')} type="button">
            {baixando === 'json' ? 'Preparando JSON...' : 'Baixar backup JSON'}
          </button>
          <button className="min-h-11 rounded-lg border border-slate-300 px-4 text-left disabled:opacity-60" disabled={baixando !== null} onClick={() => void exportar('clientes')} type="button">
            {baixando === 'clientes' ? 'Preparando CSV...' : 'Baixar clientes CSV'}
          </button>
          <button className="min-h-11 rounded-lg border border-slate-300 px-4 text-left disabled:opacity-60" disabled={baixando !== null} onClick={() => void exportar('movimentacoes')} type="button">
            {baixando === 'movimentacoes' ? 'Preparando CSV...' : 'Baixar movimentações CSV'}
          </button>
        </div>
      </section>

      <button className="min-h-11 rounded-lg bg-slate-800 px-4 font-semibold text-white" onClick={() => void encerrarSessao()} type="button">
        Sair
      </button>
    </section>
  );
}
