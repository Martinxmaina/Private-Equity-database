-- Relax contacts.name: allow omitted / null from integrations; default for new rows
alter table public.contacts
  alter column name drop not null;

alter table public.contacts
  alter column name set default 'Unnamed contact';

-- Backfill any existing nulls if migration runs after partial data
update public.contacts
set name = 'Unnamed contact'
where name is null or trim(name) = '';

comment on column public.contacts.name is
  'Display name; optional at insert (defaults to Unnamed contact).';
