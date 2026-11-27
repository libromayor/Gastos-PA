-- P&A Cleaning Services LLC · Cotizaciones: planes de mantenimiento + bilingüe
-- No toca expenses. No borra cotizaciones existentes (solo agrega columnas).

alter table public.quotes add column if not exists plans jsonb not null default '[]'::jsonb;
alter table public.quotes add column if not exists plan_choice jsonb;
alter table public.quotes alter column service_date drop not null;
alter table public.quotes alter column service_date drop default;

-- Las funciones públicas cambian de forma (nuevas columnas / nuevo parámetro):
-- hay que borrarlas y volver a crearlas.
drop function if exists public.get_quote_by_token(uuid);
drop function if exists public.sign_quote(uuid, text, text);
drop function if exists public.sign_quote(uuid, text, text, jsonb);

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
  plans jsonb,
  total numeric,
  status text,
  plan_choice jsonb,
  signature_name text,
  signed_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select q.id, q.number, q.language, q.client_name, q.client_address, q.client_phone,
         q.issue_date, q.valid_until, q.service_date, q.services, q.plans, q.total,
         q.status, q.plan_choice, q.signature_name, q.signed_at
  from public.quotes q
  where q.token = p_token;
$$;

revoke all on function public.get_quote_by_token(uuid) from public;
grant execute on function public.get_quote_by_token(uuid) to anon, authenticated;

-- Firma la cotización indicada por su token, con el plan de mantenimiento elegido
-- (o null si no elige ninguno). Solo funciona una vez. Si p_plan_choice no es
-- exactamente uno de los planes guardados en esa cotización, se ignora (queda null).
create or replace function public.sign_quote(p_token uuid, p_name text, p_signature text, p_plan_choice jsonb default null)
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

  update public.quotes q
  set signature_name = btrim(p_name),
      signature_data = p_signature,
      signed_at = now(),
      status = 'Firmada',
      plan_choice = case
        when p_plan_choice is null then null
        when exists (select 1 from jsonb_array_elements(q.plans) e where e = p_plan_choice) then p_plan_choice
        else null
      end
  where q.token = p_token and q.status <> 'Firmada';

  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

revoke all on function public.sign_quote(uuid, text, text, jsonb) from public;
grant execute on function public.sign_quote(uuid, text, text, jsonb) to anon, authenticated;
