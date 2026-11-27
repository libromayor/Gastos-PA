-- P&A Cleaning Services LLC · Cotizaciones
-- Pega TODO esto en Supabase > SQL Editor > New query > Run
-- No modifica la tabla expenses ni sus datos.

create sequence if not exists public.quotes_number_seq start 1;

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique default nextval('public.quotes_number_seq'),
  token uuid not null unique default gen_random_uuid(),
  language text not null default 'es' check (language in ('es','en')),
  client_name text not null,
  client_address text,
  client_phone text,
  issue_date date not null default current_date,
  valid_until date not null default (current_date + 30),
  service_date text not null default 'Por acordar',
  services jsonb not null default '[]'::jsonb,
  total numeric(12,2) not null default 0 check (total >= 0),
  status text not null default 'Borrador' check (status in ('Borrador','Enviada','Firmada')),
  signature_name text,
  signature_data text,
  signed_at timestamptz,
  created_by uuid default auth.uid(),
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.quotes enable row level security;

drop policy if exists "socias ven cotizaciones" on public.quotes;
drop policy if exists "socias crean cotizaciones" on public.quotes;
drop policy if exists "socias editan cotizaciones" on public.quotes;
drop policy if exists "socias borran cotizaciones" on public.quotes;

create policy "socias ven cotizaciones" on public.quotes
  for select to authenticated using (true);
create policy "socias crean cotizaciones" on public.quotes
  for insert to authenticated with check (true);
create policy "socias editan cotizaciones" on public.quotes
  for update to authenticated using (true) with check (true);
create policy "socias borran cotizaciones" on public.quotes
  for delete to authenticated using (true);
-- No se crea ninguna política para anon: sin sesión, la tabla no se puede leer ni escribir directo.
-- El acceso público para firmar se hace solo a través de las dos funciones de abajo.

create or replace function public.touch_quotes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists quotes_set_updated_at on public.quotes;
create trigger quotes_set_updated_at
  before update on public.quotes
  for each row execute function public.touch_quotes_updated_at();

-- Devuelve UNA cotización por su token secreto, sin exponer la tabla completa.
-- No incluye created_by ni created_by_name.
create or replace function public.get_quote_by_token(p_token uuid)
returns table (
  id uuid,
  number integer,
  language text,
  client_name text,
  client_address text,
  client_phone text,
  issue_date date,
  valid_until date,
  service_date text,
  services jsonb,
  total numeric,
  status text,
  signature_name text,
  signed_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select q.id, q.number, q.language, q.client_name, q.client_address, q.client_phone,
         q.issue_date, q.valid_until, q.service_date, q.services, q.total,
         q.status, q.signature_name, q.signed_at
  from public.quotes q
  where q.token = p_token;
$$;

revoke all on function public.get_quote_by_token(uuid) from public;
grant execute on function public.get_quote_by_token(uuid) to anon, authenticated;

-- Firma la cotización indicada por su token. Solo funciona una vez
-- (si ya estaba Firmada, no hace nada y devuelve false).
create or replace function public.sign_quote(p_token uuid, p_name text, p_signature text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  if p_name is null or btrim(p_name) = '' or p_signature is null or btrim(p_signature) = '' then
    return false;
  end if;

  update public.quotes
  set signature_name = btrim(p_name),
      signature_data = p_signature,
      signed_at = now(),
      status = 'Firmada'
  where token = p_token and status <> 'Firmada';

  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

revoke all on function public.sign_quote(uuid, text, text) from public;
grant execute on function public.sign_quote(uuid, text, text) to anon, authenticated;
