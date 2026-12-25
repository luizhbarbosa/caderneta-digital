import { useState, type FormEvent } from 'react';
import { paraCentavos } from '../lib/money';
import type { NovaMovimentacao } from '../lib/tipos';
import { gravarMovimentacao } from '../services/movimentacoes';

type TipoLancamento = NovaMovimentacao['tipo'];
type DirecaoAjuste = 'divida' | 'abater';

type Props = {
  clienteId: string;
  tipo: TipoLancamento;
  idempotencyKey: string;
  aoCancelar: () => void;
  aoGravar: () => Promise<void>;
};

type DadosTravados = NovaMovimentacao;

function mensagemErro(erro: unknown): string {
  if (erro instanceof TypeError || (erro instanceof Error && /fetch|network|rede|conexão/i.test(erro.message))) {
    return 'Não foi possível confirmar o lançamento. Os dados foram mantidos; tente novamente.';
  }
  return 'Não foi possível salvar o lançamento. Os dados foram mantidos; tente novamente.';
}

export default function FormLancamento({
  clienteId,
  tipo,
  idempotencyKey,
  aoCancelar,
  aoGravar,
}: Props) {
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [direcao, setDirecao] = useState<DirecaoAjuste>('divida');
  const [enviando, setEnviando] = useState(false);
  const [dadosTravados, setDadosTravados] = useState<DadosTravados | null>(null);
  const [erro, setErro] = useState('');

  async function enviar(dados: NovaMovimentacao) {
    setEnviando(true);
    setErro('');
    try {
      await gravarMovimentacao(dados);
      await aoGravar();
    } catch (falha) {
      setDadosTravados(dados);
      setErro(mensagemErro(falha));
    } finally {
      setEnviando(false);
    }
  }

  async function submeter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valorCentavos = paraCentavos(valor);
    if (valorCentavos === null) {
      setErro('Informe um valor válido maior que zero.');
      return;
    }
    const textoDescricao = descricao.trim();
    if (tipo === 'AJUSTE' && !textoDescricao) {
      setErro('Informe uma descrição para o ajuste.');
      return;
    }
    if (textoDescricao.length > 200) {
      setErro('A descrição pode ter até 200 caracteres.');
      return;
    }

    const dados: NovaMovimentacao = {
      cliente_id: clienteId,
      tipo,
      valor_centavos: tipo === 'AJUSTE' && direcao === 'divida' ? -valorCentavos : valorCentavos,
      descricao: tipo === 'AJUSTE' ? textoDescricao : null,
      idempotency_key: idempotencyKey,
    };
    await enviar(dados);
  }

  async function tentarNovamente() {
    if (dadosTravados) await enviar(dadosTravados);
  }

  const titulo = tipo === 'COMPRA' ? 'Registrar compra' : tipo === 'PAGAMENTO' ? 'Registrar pagamento' : 'Registrar ajuste';

  return (
    <section className="mt-5 rounded-xl border border-slate-200 p-4" aria-labelledby="form-lancamento-titulo">
      <h3 className="mb-4 text-lg font-semibold" id="form-lancamento-titulo">{titulo}</h3>
      <form className="space-y-4" onSubmit={submeter}>
        <label className="block">
          <span className="mb-1 block font-medium">Valor</span>
          <input
            autoFocus
            className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
            disabled={enviando || dadosTravados !== null}
            inputMode="decimal"
            onChange={(event) => setValor(event.target.value)}
            placeholder="0,00"
            required
            value={valor}
          />
        </label>

        {tipo === 'AJUSTE' && (
          <fieldset disabled={enviando || dadosTravados !== null}>
            <legend className="mb-2 font-medium">Efeito do ajuste</legend>
            <label className="mr-4 inline-flex min-h-11 items-center gap-2">
              <input checked={direcao === 'divida'} onChange={() => setDirecao('divida')} type="radio" />
              Aumentar dívida
            </label>
            <label className="inline-flex min-h-11 items-center gap-2">
              <input checked={direcao === 'abater'} onChange={() => setDirecao('abater')} type="radio" />
              Abater dívida
            </label>
          </fieldset>
        )}

        {tipo === 'AJUSTE' && (
          <label className="block">
            <span className="mb-1 block font-medium">Descrição</span>
            <textarea
              className="min-h-20 w-full rounded-lg border border-slate-300 p-3"
              disabled={enviando || dadosTravados !== null}
              maxLength={200}
              onChange={(event) => setDescricao(event.target.value)}
              required
              value={descricao}
            />
          </label>
        )}

        {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
        <div className="flex gap-3">
          <button
            className="min-h-11 flex-1 rounded-lg border border-slate-300 px-3"
            disabled={enviando}
            onClick={aoCancelar}
            type="button"
          >
            Cancelar
          </button>
          {dadosTravados ? (
            <button
              className="min-h-11 flex-1 rounded-lg bg-blue-700 px-3 font-semibold text-white disabled:opacity-60"
              disabled={enviando}
              onClick={() => void tentarNovamente()}
              type="button"
            >
              {enviando ? 'Tentando...' : 'Tentar de novo'}
            </button>
          ) : (
            <button
              className="min-h-11 flex-1 rounded-lg bg-blue-700 px-3 font-semibold text-white disabled:opacity-60"
              disabled={enviando}
              type="submit"
            >
              {enviando ? 'Salvando...' : 'Salvar'}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
