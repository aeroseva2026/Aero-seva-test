-- Aero Seva tracking database. Run this in Supabase SQL Editor.
create table if not exists public.shipments (
  bill_number text primary key,
  customer_name text,
  destination text,
  carrier text not null,
  awb text not null,
  status text not null default 'Shipment Booked',
  location text,
  message text,
  updated_at timestamptz not null default now()
);

alter table public.shipments enable row level security;

-- The Netlify Functions use the service-role key server-side after verifying
-- the signed-in user's app_metadata.role = 'admin'. Do not add public table policies.
revoke all on public.shipments from anon, authenticated;
grant all on public.shipments to service_role;

create index if not exists shipments_updated_at_idx on public.shipments(updated_at desc);

-- After creating the admin user in Supabase Authentication, set that user's
-- app_metadata role to admin. Replace the email before running:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'YOUR_ADMIN_EMAIL@example.com';
