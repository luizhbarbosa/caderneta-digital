# Tarefas

## Como usar (para o agente)
- Faça **uma** tarefa por sessão, na ordem. Cada uma depende das anteriores.
- Leia só o `AGENTS.md`, o bloco da tarefa e os arquivos em **Ler**. Não varra o repositório.
- Não reescreva arquivos inteiros para mudanças pequenas nem cole arquivos na resposta.
- Termine com: `npm run check`, marcar `[x]`, 2 linhas em `docs/MEMORIA.md` e o que ficou sem teste.

## Já pronto (não recriar)
| Arquivo | Exporta / contém |
|---|---|
| `src/lib/money.ts` | `paraCentavos(texto): number \| null` |
| `src/lib/saldo.ts` | `Lancamento`, `calcularSaldo`, `formatarSaldo` |
| `src/lib/whatsapp.ts` | `normalizarTelefoneBR`, `linkCobranca({telefone,cliente,comercio,saldoCentavos})` |
| `src/services/supabase.ts` | `supabase` (sessão persistente) |
| `supabase/migrations/001_ledger_rls.sql` | `clientes`, `movimentacoes`, `v_clientes_saldo`, RLS |

## [v ] T1. Ambiente (feito por você, sem agente; pendente: `supabase db reset` porque o daemon Docker não está acessível)
- Seguir o `README.md`. Fazer o primeiro commit.
- **Aceite:** `npm run check` e `npx supabase db reset` sem erro; app abre em `npm run dev`.

## [x] T2. Testes de integração do banco
- **Ler:** migration 001, `jest.config.cjs`, `package.json`.
- **Criar:** `tests/integration/setup.ts`, `tests/integration/ledger.test.ts`.
- **Fazer:**
  1. Scripts: `"test": "jest tests/unit"`, `"test:int": "jest tests/integration --runInBand"`.
  2. No setup, obter `API_URL`, `PUBLISHABLE_KEY`, `SECRET_KEY` de `npx supabase status -o env` (via `execSync`).
  3. Recusar rodar se `API_URL` não for `127.0.0.1` ou `localhost`.
  4. Criar usuários A e B com e-mails aleatórios; a `SECRET_KEY` é usada somente no setup para criá-los.
  5. Todas as verificações (A, B e anônimo) usam `PUBLISHABLE_KEY`.
  6. A `SECRET_KEY` nunca vai para `src/`, variáveis `VITE_*`, logs ou Git.
- **Aceite (um teste cada):**
  - B não lê clientes, movimentações nem view de A.
  - B não insere em cliente de A; `update` de B afeta 0 linhas.
  - Anônimo não lê nem grava.
  - `update` e `delete` no ledger falham.
  - COMPRA 1000, PAGAMENTO 1500, AJUSTE -100 → saldo 400; sem lançamentos → 0.
  - Duas gravações simultâneas com a mesma chave → 1 linha.
  - Estorno correto zera o efeito; valor errado e segundo estorno falham.
  - Valor 0, COMPRA negativa e AJUSTE sem descrição falham.

## [V] T3. Acesso e navegação
- **Ler:** `src/App.tsx`, `src/services/supabase.ts`.
- **Criar:** `src/screens/Acesso.tsx`, `src/lib/rotas.ts` + teste.
- **Fazer:**
  - Login com e-mail e senha. Sem cadastro público: o usuário é criado no painel do Supabase.
  - Rotas por hash, sem biblioteca: `#/clientes`, `#/cliente/:id`, `#/ajustes`.
  - `App` observa `onAuthStateChange`; sem sessão, mostra Acesso.
- **Aceite:** recarregar mantém a sessão; botão voltar do celular funciona; erro de login em português; botão desabilitado durante o envio.

## [x] T4. Clientes
- **Ler:** `src/App.tsx`, `src/lib/saldo.ts`, `src/lib/whatsapp.ts`, migration 001.
- **Criar:** `src/lib/tipos.ts`, `src/lib/busca.ts` + teste, `src/services/clientes.ts`, `src/screens/Clientes.tsx`, `src/components/Modal.tsx`.
- **Fazer:**
  - Listar `v_clientes_saldo` sem arquivados, paginando com `.range()`, ordem `nome`, `id`.
  - Busca local por nome, ignorando acentos e maiúsculas.
  - Topo: total a receber = soma dos saldos negativos, em valor absoluto.
  - Cadastro em modal: nome (1–80, obrigatório), telefone e observação (até 500) opcionais.
  - Telefone: salvar normalizado; vazio → `null`; inválido → mensagem.
- **Aceite:** saldo com texto Deve/Crédito/Quitado; estados carregando, vazio e erro; alvos ≥ 44 px; tela de 360 px sem rolagem lateral.

## [x] T5. Ficha e lançamentos
- **Ler:** `src/lib/money.ts`, `src/lib/saldo.ts`, `src/lib/tipos.ts`, `src/services/clientes.ts`.
- **Criar:** `src/services/movimentacoes.ts`, `src/screens/FichaCliente.tsx`, `src/components/FormLancamento.tsx`.
- **Fazer:**
  - Saldo lido da view; extrato do mais recente ao mais antigo, 50 por vez.
  - Botões Compra, Pagamento, Ajuste. Valor com `inputmode="decimal"` e `paraCentavos`.
  - Ajuste: escolher "Aumentar dívida" (negativo) ou "Abater dívida" (positivo); descrição obrigatória (até 200).
  - `idempotency_key` criada ao abrir o formulário; `upsert` conforme `docs/ARQUITETURA.md`.
  - Em erro de rede: manter dados travados e oferecer "Tentar de novo" com a mesma chave.
- **Aceite:** duplo toque gera 1 linha; saldo atualiza após gravar; valor inválido não envia.

## [x] T6. Estorno e cobrança
- **Ler:** `src/screens/FichaCliente.tsx`, `src/services/movimentacoes.ts`, `src/lib/whatsapp.ts`.
- **Criar:** `src/lib/estorno.ts` + teste.
- **Fazer:**
  - Valor do estorno: COMPRA `+v`; PAGAMENTO e AJUSTE `-v`. Sempre com confirmação na tela.
  - Ocultar "Estornar" em estornos e em lançamentos já estornados (mesmo fora da página carregada).
  - "Cobrar": só com saldo < 0, telefone válido e `aceita_cobranca_whatsapp`. Link `<a target="_blank" rel="noopener noreferrer">`.
  - Editar cliente (inclusive aceite de cobrança) e arquivar.
- **Aceite:** estorno zera o efeito; segundo estorno mostra "já estornado"; WhatsApp abre com nome e valor corretos no celular.

## [x] T7. Ajustes e backup
- **Ler:** `src/lib/tipos.ts`, `src/services/*.ts`, `src/App.tsx`.
- **Criar:** `src/lib/backup.ts` + teste, `src/services/backup.ts`, `src/screens/Ajustes.tsx`.
- **Fazer:**
  - Nome do comércio em `user_metadata.comercio`; a cobrança exige esse nome.
  - Lista de arquivados com opção de restaurar.
  - JSON `{versao:1, exportado_em, clientes, movimentacoes}`.
  - Dois CSVs: UTF-8 com BOM, separador `;`, aspas duplicadas; texto iniciado por `= + - @`, tab ou CR recebe `'`; números intactos.
  - Paginar por `id` até página vazia; se falhar, não baixar nada.
  - Sair.
- **Aceite:** testes cobrem aspas, `;`, quebra de linha, fórmula e número negativo; arquivos abrem no celular.

## [ ] T8. PWA e deploy
- **Ler:** `index.html`, `public/manifest.webmanifest`, `src/main.tsx`.
- **Criar:** `public/sw.js`, ícones 192 e 512 px.
- **Fazer:**
  - Service worker manual só para arquivos do próprio site; nunca cachear o Supabase.
  - Navegação: rede primeiro, para não prender versão antiga. Aviso quando estiver sem conexão.
  - Você: criar o projeto Supabase de produção, `supabase link`, `supabase db push`, desativar cadastro público e configurar as variáveis `VITE_*` na hospedagem.
- **Aceite:** instalável no Android; login e lançamento funcionam na URL publicada.

## [ ] T9. Revisão de segurança (usar o agente que não implementou)
- **Ler:** migration 001, `src/services/`, `.gitignore`.
- **Fazer:** só relatar, sem alterar.
- **Aceite:**
  - [ ] `npm run test:int` passa.
  - [ ] Nenhuma `service_role` no código, no `dist/` ou no histórico do Git.
  - [ ] A não lê nem altera dados de B em produção, com duas contas de teste.
  - [ ] Backup baixa sem erro.

## [ ] T10. Piloto (você)
- Consentimento e verificação ética antes de coletar dados (ver proposta).
- Linha de base, capacitação, 30 a 60 dias de uso, conferência semanal e backup semanal.
- **Aceite:** métricas da proposta registradas e devolutiva feita ao mercadinho.

## [ ] T11. Corrigir a formatação de dinheiro
- **Arquivos:** `src/lib/saldo.ts` e `src/lib/whatsapp.ts`.
- **Gravidade:** média (revisão de segurança de 26/12).
- **Objetivo:** formatar os valores sem converter centavos para ponto flutuante, reaproveitando uma única função.
- **Aceite:** testes unitários com 0, 1, 99, 100, 50021, 100000000 e valor negativo; `npm run check` sem erro.

## [ ] T12. Limitar precisão do saldo agregado
- **Prioridade:** baixa (revisão de segurança de 26/12).
- **Arquivos:** `src/lib/tipos.ts`, `src/services/movimentacoes.ts` e teste correspondente; criar migration nova caso seja necessária alteração no contrato da view.
- **Objetivo:** preservar os centavos quando o saldo agregado `bigint` ultrapassar o limite de inteiros seguros do JavaScript.
- **Aceite:** teste cobre saldo acima de `Number.MAX_SAFE_INTEGER` sem perda de precisão na leitura e formatação.

## [ ] T13. Limpar usuários de integração locais
- **Prioridade:** baixa (revisão de segurança de 26/12).
- **Arquivo:** `tests/integration/setup.ts`.
- **Objetivo:** evitar que usuários temporários A e B se acumulem no Auth local após as execuções dos testes.
- **Aceite:** após `npm run test:int`, os usuários temporários criados pela suíte não permanecem no Auth local.
