-- PE CRM Full Schema (v2) — matches the PitchBook data model
-- This extends the initial schema with additional firm fields

alter table public.firms
  add column if not exists company_url         text,
  add column if not exists primary_contact     text,
  add column if not exists primary_contact_title text,
  add column if not exists primary_contact_email text,
  add column if not exists primary_contact_phone text,
  add column if not exists primary_investor_type text,
  add column if not exists other_investor_types  text,
  add column if not exists hq_country          text,
  add column if not exists hq_global_region    text,
  add column if not exists hq_sub_region       text,
  add column if not exists total_investments   text,
  add column if not exists total_active_portfolio text,
  add column if not exists total_exits         text,
  add column if not exists investment_professionals text,
  add column if not exists description         text,
  add column if not exists preferred_industry  text,
  add column if not exists preferred_verticals text,
  add column if not exists preferred_geography text,
  add column if not exists preferred_investment_types text,
  add column if not exists investor_status     text;
