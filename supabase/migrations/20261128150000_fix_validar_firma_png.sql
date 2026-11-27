-- P&A Cleaning Services LLC · Corrige un error de un carácter en la validación
-- de la firma (sign_quote rechazaba TODAS las firmas reales por left(p_signature,22)
-- comparado contra una cadena de 21 caracteres). Usa LIKE para evitar ese error.
-- No toca expenses. No borra cotizaciones.

create or replace function public.sign_quote(p_token uuid, p_name text, p_signature text, p_plan_choice jsonb default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  if p_name is null or btrim(p_name) = '' then
    return false;
  end if;
  if p_signature is null
     or p_signature not like 'data:image/png;base64,%'
     or length(p_signature) < 100 then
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
