# AGENTS.md: Caderneta Digital

PWA mobile-first de vendas fiado e cobrança assistida via WhatsApp para pequenos comércios.
Interface e documentação em português do Brasil.

## Antes de qualquer tarefa
Leia o bloco da tarefa em `docs/TAREFAS.md` e só os arquivos listados em **Ler**.
Consulte `docs/ESCOPO.md`, `docs/ARQUITETURA.md` ou `docs/MEMORIA.md` apenas em caso de dúvida.

## Ao terminar
1. Rode `npm run check`. Se mexeu no banco, rode também `npx supabase db reset`.
2. Marque a tarefa em `docs/TAREFAS.md` e registre o que mudou em `docs/MEMORIA.md`.
3. Diga o que não foi testado.

## Stack
React + Vite + TypeScript strict + Tailwind 4, Supabase (Auth, Postgres, RLS), Jest, deploy na Vercel ou Cloudflare Pages.

## Regras invioláveis
- Não existe saldo editável. Saldo vem da view `v_clientes_saldo`.
- `saldo = sum(PAGAMENTO) - sum(COMPRA) + sum(AJUSTE)`. Negativo = cliente deve.
- Dinheiro em centavos inteiros; nunca converta com ponto flutuante.
- `movimentacoes` é append-only. Correção é AJUSTE com `estorno_de`.
- Todo lançamento tem `idempotency_key`, criada ao abrir o formulário e reutilizada nas retentativas.
- Toda tabela nova tem RLS por `owner_id` e teste de isolamento entre dois usuários.
- Nunca use `service_role` no frontend nem em variável `VITE_*`. Nunca leia ou versione `.env.local`.
- Migration já aplicada em produção não se edita; crie outra.
- O app só abre o WhatsApp; nunca envia mensagem sozinho nem marca como enviada.
- Não use dados reais de clientes em testes, exemplos ou prompts.

## Escopo fechado (pedir aprovação antes)
WhatsApp Business API, robôs ou envio automático; juros, multas, parcelas, carnês; estoque, código de barras, NF-e/NFC-e, PDV; multiusuário e permissões por funcionário; cobrança SaaS; PIX ou pagamentos; offline com sincronização; IA no produto; analytics.
Lista completa em `docs/ESCOPO.md`.

## Forma de trabalhar
Uma tarefa por vez, diff pequeno, teste junto. Pergunte antes de adicionar dependência.
`src/lib` contém apenas funções puras (sem React, Supabase ou `import.meta`).