-- CRM notes per firm (user-entered, not from enrichment)
alter table public.firms
  add column if not exists internal_notes text;

comment on column public.firms.internal_notes is 'User CRM notes and logging for this firm';
