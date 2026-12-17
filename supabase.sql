-- StyleWear Supabase schema
create extension if not exists pgcrypto;

create table if not exists public.products (
  id bigint primary key,
  name text not null,
  price integer not null check (price >= 0),
  image text,
  active boolean not null default true
);

insert into public.products (id, name, price, image) values
(1, 'Kaos Wrangler Sahara', 100000, 'images/produk-1.jpg'),
(2, 'Kaos Donald Duck', 95000, 'images/produk-2.jpg'),
(3, 'Kaos Cat Hoodie', 105000, 'images/produk-3.jpg'),
(4, 'Kaos Quiksilver', 110000, 'images/produk-4.jpg')
on conflict (id) do update set name=excluded.name, price=excluded.price, image=excluded.image;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  payment_method text not null check (payment_method in ('COD','TRANSFER')),
  total integer not null check (total >= 0),
  status text not null default 'Menunggu konfirmasi',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id bigint not null references public.products(id),
  product_name text not null,
  unit_price integer not null,
  quantity integer not null check (quantity > 0),
  subtotal integer not null
);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Do not expose customer orders through public table reads/writes.
revoke all on public.orders, public.order_items from anon, authenticated;
grant select on public.products to anon, authenticated;

drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products"
on public.products for select
to anon, authenticated
using (active = true);

create or replace function public.create_stylewear_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_payment_method text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_code text;
  v_total integer := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if length(trim(coalesce(p_customer_name,''))) < 2 then
    raise exception 'Nama pelanggan wajib diisi.';
  end if;
  if length(trim(coalesce(p_customer_phone,''))) < 8 then
    raise exception 'Nomor HP tidak valid.';
  end if;
  if length(trim(coalesce(p_customer_address,''))) < 10 then
    raise exception 'Alamat lengkap wajib diisi.';
  end if;
  if p_payment_method not in ('COD','TRANSFER') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang masih kosong.';
  end if;

  for v_item in select (value->>'product_id')::bigint as product_id,
                       (value->>'quantity')::integer as quantity
                from jsonb_array_elements(p_items)
  loop
    if v_item.quantity < 1 or v_item.quantity > 99 then
      raise exception 'Jumlah produk tidak valid.';
    end if;
    select * into v_product from public.products
    where id = v_item.product_id and active = true;
    if not found then
      raise exception 'Produk tidak ditemukan atau tidak tersedia.';
    end if;
    v_total := v_total + (v_product.price * v_item.quantity);
  end loop;

  v_order_code := 'SW-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));

  insert into public.orders(order_code, customer_name, customer_phone, customer_address, payment_method, total)
  values(v_order_code, trim(p_customer_name), trim(p_customer_phone), trim(p_customer_address), p_payment_method, v_total)
  returning id into v_order_id;

  for v_item in select (value->>'product_id')::bigint as product_id,
                       (value->>'quantity')::integer as quantity
                from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products where id = v_item.product_id and active = true;
    insert into public.order_items(order_id, product_id, product_name, unit_price, quantity, subtotal)
    values(v_order_id, v_product.id, v_product.name, v_product.price, v_item.quantity, v_product.price * v_item.quantity);
  end loop;

  return jsonb_build_object('order_code', v_order_code, 'total', v_total, 'status', 'Menunggu konfirmasi');
end;
$$;

revoke all on function public.create_stylewear_order(text,text,text,text,jsonb) from public;
grant execute on function public.create_stylewear_order(text,text,text,text,jsonb) to anon, authenticated;
