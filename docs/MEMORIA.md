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
