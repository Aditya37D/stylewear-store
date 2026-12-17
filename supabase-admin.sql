-- StyleWear: public reviews + protected admin dashboard
create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  display_name text not null check (char_length(display_name) between 2 and 40),
  rating integer not null check (rating between 1 and 5),
  message text not null check (char_length(message) between 3 and 300),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select, insert on public.reviews to anon, authenticated;
grant usage, select on sequence public.reviews_id_seq to anon, authenticated;

drop policy if exists "Anyone can read reviews" on public.reviews;
create policy "Anyone can read reviews" on public.reviews
for select to anon, authenticated using (true);

drop policy if exists "Anyone can submit reviews" on public.reviews;
create policy "Anyone can submit reviews" on public.reviews
for insert to anon, authenticated
with check (
  char_length(trim(display_name)) between 2 and 40
  and rating between 1 and 5
  and char_length(trim(message)) between 3 and 300
);

create table if not exists public.stylewear_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.stylewear_admins enable row level security;
revoke all on public.stylewear_admins from anon, authenticated;

create or replace function public.stylewear_admin_is_authorized()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.stylewear_admins where user_id = auth.uid());
$$;

create or replace function public.stylewear_admin_list_orders()
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare v_result jsonb;
begin
  if not public.stylewear_admin_is_authorized() then
    raise exception 'Akses admin ditolak.';
  end if;
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id',o.id,'order_code',o.order_code,'customer_name',o.customer_name,
      'customer_phone',o.customer_phone,'customer_address',o.customer_address,
      'payment_method',o.payment_method,'total',o.total,'status',o.status,
      'created_at',o.created_at,
      'items',coalesce((select jsonb_agg(jsonb_build_object(
        'product_name',i.product_name,'unit_price',i.unit_price,
        'quantity',i.quantity,'subtotal',i.subtotal
      ) order by i.id) from public.order_items i where i.order_id=o.id),'[]'::jsonb)
    ) order by o.created_at desc
  ),'[]'::jsonb) into v_result from public.orders o;
  return v_result;
end;
$$;

create or replace function public.stylewear_admin_update_order_status(p_order_id uuid,p_status text)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare v_code text;
begin
  if not public.stylewear_admin_is_authorized() then raise exception 'Akses admin ditolak.'; end if;
  if p_status not in ('Menunggu konfirmasi','Diproses','Dikirim','Selesai','Dibatalkan') then
    raise exception 'Status pesanan tidak valid.';
  end if;
  update public.orders set status=p_status where id=p_order_id returning order_code into v_code;
  if v_code is null then raise exception 'Pesanan tidak ditemukan.'; end if;
  return jsonb_build_object('success',true,'order_code',v_code,'status',p_status);
end;
$$;

create or replace function public.stylewear_admin_delete_review(p_review_id bigint)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
begin
  if not public.stylewear_admin_is_authorized() then raise exception 'Akses admin ditolak.'; end if;
  delete from public.reviews where id=p_review_id;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.stylewear_admin_is_authorized() from public;
revoke all on function public.stylewear_admin_list_orders() from public;
revoke all on function public.stylewear_admin_update_order_status(uuid,text) from public;
revoke all on function public.stylewear_admin_delete_review(bigint) from public;
grant execute on function public.stylewear_admin_is_authorized() to authenticated;
grant execute on function public.stylewear_admin_list_orders() to authenticated;
grant execute on function public.stylewear_admin_update_order_status(uuid,text) to authenticated;
grant execute on function public.stylewear_admin_delete_review(bigint) to authenticated;

-- After creating your admin account in Supabase Authentication > Users,
-- copy its User UID and run this separately:
-- insert into public.stylewear_admins(user_id) values ('PASTE_ADMIN_USER_UID_HERE');
