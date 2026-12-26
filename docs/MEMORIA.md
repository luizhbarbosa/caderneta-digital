# Memória do projeto

Atualize ao fim de cada tarefa. Sem senhas, chaves ou dados de clientes.

## Estado atual
- Setup inicial criado: estrutura, funções `money` e `whatsapp` com testes, migration 001.
- Ainda não há telas, login, serviços de dados, backup, service worker nem testes de integração.

## Decisões
| Decisão | Motivo |
|---|---|
| Ledger sem saldo editável | auditoria e consistência |
| Centavos inteiros | evitar erro de arredondamento |
| Estorno em vez de edição | preservar histórico |
| Sem backend próprio | simplicidade do MVP |
| TypeScript 5.9 | compatibilidade com ts-jest |

## Em aberto
- Vercel ou Cloudflare Pages.
- Ícones do PWA.
- Qual mercadinho será o piloto.
- Orientador(a), curso e edital da extensão.

## Registro
- Setup inicial.
- Escopo alinhado (ESCOPO.md), funções de saldo e proposta de extensão adicionadas.
- Dependências instaladas, configuração local do Supabase criada e `npm run check` aprovado; o Vite respondeu HTTP 200.
- T1 continua pendente: `supabase db reset` não executou porque o Docker Desktop não disponibilizou seu daemon; já havia um commit inicial no repositório.
- T2 adicionou setup local isolado, usuários temporários A/B e oito testes de RLS, ledger, saldo, idempotência e estorno.
- `npm run check` passou; `npm run test:int` foi bloqueado antes dos testes porque `npx supabase status -o env` não acessou o daemon Docker.
- T3 implementou login por e-mail/senha, observação da sessão Supabase e navegação protegida pelas rotas hash de clientes, ficha e ajustes.
- Teste de rotas incluído; `npm run check` passou com 18 testes unitários. Login real e persistência foram implementados, mas não validados contra o Supabase local sem Docker.
- T4 implementou listagem paginada de clientes ativos, busca sem acentos, total a receber e cadastro validado em modal.
- `npm run check` passou com 20 testes unitários; tela em 360 px e operações com Supabase local não foram conferidas visualmente/ao vivo.
- T5 implementou ficha com saldo da view, extrato paginado de 50 itens e formulários de compra, pagamento e ajuste com chave idempotente persistida na retentativa.
- `npm run check` passou com 20 testes unitários; gravação, saldo atualizado e falha de rede não foram exercitados contra o Supabase local, indisponível sem Docker.
- T6 adicionou estornos com confirmação e bloqueio de duplicidade, cobrança via link `wa.me`, edição de cliente e arquivamento.
- `npm run check` passou com 21 testes unitários; transações e abertura do WhatsApp não foram testadas ao vivo, pois o Supabase local segue indisponível sem Docker.
- T7 adicionou nome do comércio em `user_metadata`, restauração de arquivados e exportação JSON/CSV com paginação completa e neutralização de fórmulas.
- `npm run check` passou com 24 testes unitários; exportações reais e abertura dos arquivos em celular não foram verificadas, pois o Supabase local segue indisponível.

## Auditoria T1–T7 (2026-12-25)
- `npm run check` passou (7 suítes, 24 testes); `npx supabase db reset` apontou para `127.0.0.1:54322`, mas falhou porque o daemon Docker estava inacessível; `npm run test:int` falhou antes de executar testes pelo mesmo bloqueio.
- A migration contém RLS por `owner_id`; a proteção entre usuários não foi validada em runtime. Não foi encontrado prefixo `sb_secret_` em `src/`, `dist/` ou histórico; não há testes `skip`/`only`.
- A auditoria encontrou conversão de centavos por divisão decimal em `src/lib/saldo.ts` e `src/lib/whatsapp.ts`; o setup de integração ainda depende dos nomes antigos de variáveis, sem confirmação da saída atual do CLI.
- Login/sessão, navegação móvel, viewport 360 px, WhatsApp real e abertura de backups em celular continuam sem teste manual; T1–T3 também têm marcações de checkbox fora do padrão `[x]`.
- `npx supabase status -o env` confirmou os nomes `API_URL`, `PUBLISHABLE_KEY` e `SECRET_KEY`; migration 001 consta aplicada no Supabase local.
- T2 atualizado para usar a chave publishable nas verificações e a secret apenas para criar A/B; `npm run test:int` passou (8 testes) e `npm run check` passou (24 testes unitários).
