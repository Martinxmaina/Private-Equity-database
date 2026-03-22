-- PE CRM Database Schema
-- Run this migration to set up all required tables

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ========================
-- FIRMS
-- ========================
create table if not exists public.firms (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  website       text,
  city          text,
  country       text,
  aum           text,
  stage         text,
  industry_focus text,
  check_size    text,
  status        text default 'active',
  enrichment_state text default 'pending',
  symbol        text,
  color         text,
  created_at    timestamptz default now()
);

-- ========================
-- PORTFOLIO COMPANIES
-- ========================
create table if not exists public.portfolio_companies (
  id            uuid primary key default gen_random_uuid(),
  firm_id       uuid references public.firms(id) on delete cascade,
  name          text not null,
  sector        text,
  entry_date    date,
  exit_date     date,
  status        text default 'active',
  created_at    timestamptz default now()
);

-- ========================
-- CONTACTS
-- ========================
create table if not exists public.contacts (
  id                        uuid primary key default gen_random_uuid(),
  firm_id                   uuid references public.firms(id) on delete set null,
  firm_name                 text,
  name                      text not null,
  title                     text,
  email                     text,
  linkedin                  text,
  email_verification_status text default 'Pending',
  role_category             text,
  avatar_url                text,
  created_at                timestamptz default now()
);

-- ========================
-- ACTIVITY LOGS
-- ========================
create table if not exists public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid,
  actor_name  text not null,
  action_type text not null,
  entity_type text not null,
  entity_id   uuid,
  entity_name text,
  description text,
  metadata    jsonb,
  created_at  timestamptz default now()
);

-- ========================
-- SAVED LISTS
-- ========================
create table if not exists public.saved_lists (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  entity_type text not null check (entity_type in ('firms', 'contacts')),
  created_by  uuid,
  created_at  timestamptz default now()
);

create table if not exists public.saved_list_items (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid references public.saved_lists(id) on delete cascade,
  entity_id   uuid not null,
  added_at    timestamptz default now(),
  unique(list_id, entity_id)
);

-- ========================
-- SEARCH FILTER PRESETS
-- ========================
create table if not exists public.search_presets (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_by  uuid,
  entity_type text not null check (entity_type in ('firms', 'contacts')),
  filter_snapshot jsonb,
  is_shared   boolean default false,
  created_at  timestamptz default now()
);

-- ========================
-- ROW LEVEL SECURITY
-- ========================
alter table public.firms enable row level security;
alter table public.contacts enable row level security;
alter table public.portfolio_companies enable row level security;
alter table public.activity_logs enable row level security;
alter table public.saved_lists enable row level security;
alter table public.saved_list_items enable row level security;
alter table public.search_presets enable row level security;

-- Policies: allow all authenticated users to read/write
-- (Adjust these to your team's security rules)
create policy "Allow full access for authenticated users" on public.firms
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.contacts
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.portfolio_companies
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.activity_logs
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.saved_lists
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.saved_list_items
  for all using (true) with check (true);

create policy "Allow full access for authenticated users" on public.search_presets
  for all using (true) with check (true);

-- ========================
-- REALTIME SUBSCRIPTIONS
-- Enable Realtime for these tables in Supabase dashboard too
-- ========================
comment on table public.firms is 'PE/VC firms tracked in the CRM';
comment on table public.contacts is 'Investment team contacts linked to firms';
comment on table public.activity_logs is 'Audit log of all user and n8n automation actions';

-- ========================
-- SEED DEMO DATA
-- ========================
insert into public.firms (name, city, country, industry_focus, aum, stage, symbol, color, status) values
  ('Sequoia Capital', 'Menlo Park', 'USA', 'Venture Capital', '$85,000M', 'Early Stage', 'S', 'bg-orange-100 text-orange-700', 'active'),
  ('Accel', 'Palo Alto', 'USA', 'Venture Capital', '$18,400M', 'Series A/B', 'A', 'bg-blue-100 text-blue-700', 'active'),
  ('General Catalyst', 'San Francisco', 'USA', 'Growth Equity', '$25,000M', 'Growth', 'GC', 'bg-emerald-100 text-emerald-700', 'active'),
  ('Insight Partners', 'New York', 'USA', 'Software Focus', '$90,000M', 'Growth/Buyout', 'I', 'bg-rose-100 text-rose-700', 'active'),
  ('Andreessen Horowitz', 'Menlo Park', 'USA', 'Venture Capital', '$35,000M', 'Seed/Series A', 'a16z', 'bg-amber-100 text-amber-700', 'active');

insert into public.activity_logs (actor_name, action_type, entity_type, description) values
  ('n8n Automation', 'enrich', 'firm', 'Automated data enrichment completed for 50 firms in your watchlist.'),
  ('System', 'verify', 'contact', 'Verified contact info for John Doe at Advent International.'),
  ('Jane Smith', 'create', 'contact', 'Sarah Chen was added via LinkedIn sync integration workflow.');
