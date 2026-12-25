-- Caderneta Digital: schema inicial (PostgreSQL 15+ / Supabase)

create table public.clientes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome        text not null check (char_length(btrim(nome)) between 1 and 80),
  telefone    text check (telefone ~ '^55[1-9]{2}[0-9]{8,9}$'),
  observacao  text check (char_length(observacao) <= 500),
  aceita_cobranca_whatsapp boolean not null default true,
  arquivado_em  timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.movimentacoes (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id      uuid not null,
  tipo            text not null check (tipo in ('COMPRA', 'PAGAMENTO', 'AJUSTE')),
  valor_centavos  bigint not null check (valor_centavos between -100000000 and 100000000),
  descricao       text check (char_length(descricao) <= 200),
  idempotency_key uuid not null,
  estorno_de      uuid,
  ocorrido_em     timestamptz not null default now(),
  criado_em       timestamptz not null default now(),
  constraint mov_sinal_valor check (
    (tipo in ('COMPRA', 'PAGAMENTO') and valor_centavos > 0)
    or (tipo = 'AJUSTE' and valor_centavos <> 0)
  ),
  constraint mov_ajuste_descricao check (
    tipo <> 'AJUSTE' or char_length(btrim(coalesce(descricao, ''))) > 0
  ),
  constraint mov_estorno_tipo check (estorno_de is null or tipo = 'AJUSTE'),
  constraint mov_idempotencia unique (owner_id, idempotency_key),
  constraint mov_estorno_unico unique (estorno_de),
  unique (id, cliente_id, owner_id),
  constraint mov_cliente_fk foreign key (cliente_id, owner_id)
    references public.clientes (id, owner_id) on delete cascade,
  constraint mov_estorno_fk foreign key (estorno_de, cliente_id, owner_id)
    references public.movimentacoes (id, cliente_id, owner_id)
);

create index clientes_owner_nome_idx on public.clientes (owner_id, nome);
create index mov_cliente_data_idx on public.movimentacoes (cliente_id, owner_id, ocorrido_em desc);
create index mov_owner_data_idx on public.movimentacoes (owner_id, ocorrido_em desc);

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger clientes_atualizado_em before update on public.clientes
  for each row execute function public.tocar_atualizado_em();

create function public.bloquear_update_ledger() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'movimentacoes é append-only: use um AJUSTE de estorno';
end;
$$;

create trigger movimentacoes_sem_update before update on public.movimentacoes
  for each row execute function public.bloquear_update_ledger();

create function public.validar_estorno() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  original public.movimentacoes%rowtype;
begin
  if new.estorno_de is null then
    return new;
  end if;
  select * into original from public.movimentacoes m
  where m.id = new.estorno_de and m.cliente_id = new.cliente_id and m.owner_id = new.owner_id;
  if not found then
    raise exception 'lançamento original não encontrado';
  end if;
  if original.estorno_de is not null then
    raise exception 'não é permitido estornar um estorno';
  end if;
  if new.valor_centavos <> (case original.tipo
       when 'COMPRA' then original.valor_centavos
       else -original.valor_centavos end) then
    raise exception 'valor do estorno não anula o lançamento original';
  end if;
  return new;
end;
$$;

create trigger movimentacoes_validar_estorno before insert on public.movimentacoes
  for each row execute function public.validar_estorno();

create view public.v_clientes_saldo with (security_invoker = true) as
select
  c.id, c.owner_id, c.nome, c.telefone, c.aceita_cobranca_whatsapp, c.arquivado_em,
  coalesce(sum(case m.tipo
    when 'PAGAMENTO' then m.valor_centavos
    when 'COMPRA'    then -m.valor_centavos
    when 'AJUSTE'    then m.valor_centavos
  end), 0)::bigint as saldo_centavos,
  max(m.ocorrido_em) as ultima_movimentacao_em
from public.clientes c
left join public.movimentacoes m on m.cliente_id = c.id and m.owner_id = c.owner_id
group by c.id;

revoke all on public.clientes, public.movimentacoes, public.v_clientes_saldo from anon, authenticated;
grant select on public.clientes, public.movimentacoes, public.v_clientes_saldo to authenticated;
grant insert (id, owner_id, nome, telefone, observacao, aceita_cobranca_whatsapp)
  on public.clientes to authenticated;
grant update (nome, telefone, observacao, aceita_cobranca_whatsapp, arquivado_em)
  on public.clientes to authenticated;
grant insert (id, owner_id, cliente_id, tipo, valor_centavos, descricao,
              idempotency_key, estorno_de, ocorrido_em)
  on public.movimentacoes to authenticated;

alter table public.clientes enable row level security;
alter table public.movimentacoes enable row level security;

create policy clientes_select on public.clientes for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy clientes_insert on public.clientes for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy clientes_update on public.clientes for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy movimentacoes_select on public.movimentacoes for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy movimentacoes_insert on public.movimentacoes for insert to authenticated
  with check ((select auth.uid()) = owner_id);
