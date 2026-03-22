-- Contacts table extended schema — matches the Apollo/LinkedIn enrichment data model
alter table public.contacts
  add column if not exists person_id                   text,
  add column if not exists first_name                  text,
  add column if not exists last_name                   text,
  add column if not exists seniority                   text,
  add column if not exists functional                  text,
  add column if not exists personal_email              text,
  add column if not exists phone_numbers               text,
  add column if not exists city                        text,
  add column if not exists state                       text,
  add column if not exists organization_name           text,
  add column if not exists organization_website        text,
  add column if not exists organization_linkedin_url   text,
  add column if not exists organization_founded_year   text,
  add column if not exists organization_industry       text,
  add column if not exists organization_size           text,
  add column if not exists organization_description    text,
  add column if not exists organization_specialities   text;
