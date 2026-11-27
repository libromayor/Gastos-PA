-- P&A Cleaning Services LLC · get_quote_by_token nunca devolvía signature_data,
-- así que firmar.html no podía mostrar la imagen de la firma ya guardada.
-- No toca expenses. No borra cotizaciones.

drop function if exists public.get_quote_by_token(uuid);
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
  signature_data text,
  signed_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select q.id, q.number, q.language, q.client_name, q.client_address, q.client_phone,
         q.issue_date, q.valid_until, q.service_date, q.services, q.plans, q.total,
         q.status, q.plan_choice, q.signature_name, q.signature_data, q.signed_at
  from public.quotes q
  where q.token = p_token;
$$;

revoke all on function public.get_quote_by_token(uuid) from public;
grant execute on function public.get_quote_by_token(uuid) to anon, authenticated;
