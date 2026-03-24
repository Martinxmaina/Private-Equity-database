-- Link firm primary person to a contacts row (for email validity + CRM)
alter table public.firms
  add column if not exists primary_contact_id uuid references public.contacts (id) on delete set null;

create index if not exists firms_primary_contact_id_idx on public.firms (primary_contact_id)
  where primary_contact_id is not null;

comment on column public.firms.primary_contact_id is
  'Preferred CRM contact; email validity follows contacts.email_verification_status.';
