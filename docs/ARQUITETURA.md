# Arquitetura

```
Celular (PWA React) --HTTPS--> Supabase: Auth + API + Postgres (RLS)
        |
        +--link--> wa.me (o comerciante revisa e envia)
```
Não há backend próprio. A segurança está no banco (RLS e privilégios), não na interface.

## Camadas
| Pasta | Responsabilidade | Pode importar |
|---|---|---|
| `src/screens` | telas | components, services, lib |
| `src/components` | UI reutilizável | lib |
| `src/services` | acesso ao Supabase | lib |
| `src/lib` | regras puras | nada do app |

## Dados
- `clientes`: cadastro; arquivado em vez de excluído.
- `movimentacoes`: ledger COMPRA, PAGAMENTO, AJUSTE.
- `v_clientes_saldo`: saldo calculado, com `security_invoker`.

Esquema em `supabase/migrations/001_ledger_rls.sql`.

## Telas
1. Acesso (e-mail e senha)
2. Clientes (busca, saldos, total a receber, cadastro em modal)
3. Ficha (extrato, compra, pagamento, ajuste, estorno, cobrar)
4. Ajustes (nome do comércio, backup CSV/JSON, sair)

## Regras de implementação
- **Sessão:** persistente no aparelho (`persistSession` e `autoRefreshToken`).
- **Toque:** alvos de no mínimo 44 px; busca por nome no topo da lista.
- **Gravação:** `upsert` com `onConflict: 'owner_id,idempotency_key'` e `ignoreDuplicates: true`. Após erro de rede, repetir os mesmos dados.
- **Cobrança:** só com saldo negativo, telefone válido e `aceita_cobranca_whatsapp`.
- **Backup:** paginar com `.range()` ordenando por `id`; neutralizar fórmulas em campos de texto do CSV; nunca entregar arquivo parcial.
- **PWA:** cache só de arquivos estáticos, nunca respostas do Supabase.

## Testes
Unitários em `tests/unit`. Integração (RLS, saldo, idempotência, estorno) em `tests/integration` contra o Supabase local.
