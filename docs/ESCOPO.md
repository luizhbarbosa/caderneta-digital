# Escopo do projeto (MVP)

## Descrição
PWA mobile-first que substitui o caderno de papel no controle de vendas fiado, saldos de crédito e
cobranças assistidas em pequenos comércios (mercadinhos, mercearias, padarias, açougues), com
validação de extensão na UFRB e piloto inicial em um mercadinho de Cruz das Almas, BA.

## Dentro
- PWA: botões de no mínimo 44 px, busca rápida por nome, sessão persistente no celular.
- Clientes: nome obrigatório; telefone e observação opcionais; saldo devedor, positivo ou quitado.
- Ledger em centavos, imutável: COMPRA, PAGAMENTO, AJUSTE, com `idempotency_key`.
- Extrato e cobrança em 1 clique via `wa.me` (55 + DDD + número, `encodeURIComponent`); envio manual.
- Supabase Auth e RLS por `owner_id` em `clientes` e `movimentacoes`.
- Backup manual CSV/JSON.
- Testes unitários (saldo, formatação, `wa.me`) e de integração/RLS (Jest + Supabase local).
- Documento de extensão e validação prática no mercadinho piloto.

## Fora
- WhatsApp Business API, robôs ou envio automático.
- Juros, multas, parcelas, carnês.
- Estoque, código de barras, NF-e/NFC-e, PDV completo.
- Multiusuário por funcionário (papéis, permissões, caixa por turno) e cobrança SaaS.
- PIX ou pagamentos integrados, offline com sincronização.

## Critérios de pronto
- [ ] Cadastrar cliente, lançar compra/pagamento sem duplicar e abrir o `wa.me` no celular em poucos segundos.
- [ ] Usuário A não lê nem altera registros de B pela API com a chave `anon`.
- [ ] Backup CSV/JSON baixa sem erro.
- [ ] Nenhuma chave `service_role` no front-end ou no Git.
