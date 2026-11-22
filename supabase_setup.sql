-- P&A Cleaning Services LLC · Control de gastos
-- Pega TODO esto en Supabase > SQL Editor > New query > Run

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  vendor text not null,
  category text not null default 'Otros',
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'USD',
  note text,
  receipt_path text,
  created_by uuid default auth.uid(),
  created_by_name text,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

drop policy if exists "socias ven gastos" on public.expenses;
drop policy if exists "socias crean gastos" on public.expenses;
drop policy if exists "socias editan gastos" on public.expenses;
drop policy if exists "socias borran gastos" on public.expenses;

create policy "socias ven gastos" on public.expenses
  for select to authenticated using (true);
create policy "socias crean gastos" on public.expenses
  for insert to authenticated with check (true);
create policy "socias editan gastos" on public.expenses
  for update to authenticated using (true) with check (true);
create policy "socias borran gastos" on public.expenses
  for delete to authenticated using (true);

-- Carpeta privada para las fotos de facturas
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

drop policy if exists "receipts leer" on storage.objects;
drop policy if exists "receipts subir" on storage.objects;
drop policy if exists "receipts editar" on storage.objects;
drop policy if exists "receipts borrar" on storage.objects;

create policy "receipts leer" on storage.objects
  for select to authenticated using (bucket_id = 'receipts');
create policy "receipts subir" on storage.objects
  for insert to authenticated with check (bucket_id = 'receipts');
create policy "receipts editar" on storage.objects
  for update to authenticated using (bucket_id = 'receipts');
create policy "receipts borrar" on storage.objects
  for delete to authenticated using (bucket_id = 'receipts');
