-- Schema per spec (simplified for starter)
create extension if not exists "pgcrypto";

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  default_lead_price_cents int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  role text not null check (role in ('admin','company','seller')),
  company_id uuid references companies(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  adversus_id text unique,
  seller_id uuid references users(id),
  source text not null default 'adversus',
  created_at timestamptz not null default now(),
  captured_at timestamptz not null default now(),
  status text not null default 'new',
  contact_name text,
  contact_phone text,
  contact_email text,
  address text,
  meta jsonb default '{}'::jsonb
);

create table if not exists lead_sales (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  company_id uuid not null references companies(id),
  price_cents int not null,
  sold_at timestamptz not null default now(),
  credit_deadline timestamptz not null,
  status text not null default 'active',
  credited_at timestamptz,
  credit_reason text,
  credit_note text,
  credit_evidence_url text,
  unique (lead_id, company_id)
);

create table if not exists commissions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references users(id),
  lead_id uuid not null references leads(id),
  component text not null check (component in ('base','per_company')),
  company_id uuid references companies(id),
  amount_cents int not null,
  earned_at timestamptz not null,
  lock_ref text,
  is_locked boolean not null default false
);

create index if not exists idx_lead_sales_credit_deadline on lead_sales(credit_deadline);
create index if not exists idx_lead_sales_status on lead_sales(status);
create index if not exists idx_leads_seller on leads(seller_id);

-- Seed minimal data for preview
insert into companies (id, name, default_lead_price_cents) values
  ('11111111-1111-1111-1111-111111111111','Demo Company A', 50000),
  ('22222222-2222-2222-2222-222222222222','Demo Company B', 60000)
on conflict (id) do nothing;

insert into users (email, full_name, role) values
  ('admin@example.com','Admin User','admin')
on conflict (email) do nothing;

insert into users (email, full_name, role, company_id) values
  ('company@example.com','Company User','company','11111111-1111-1111-1111-111111111111')
on conflict (email) do nothing;

insert into users (email, full_name, role) values
  ('seller@example.com','Seller User','seller')
on conflict (email) do nothing;
