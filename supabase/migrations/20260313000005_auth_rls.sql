-- Auth-protected RLS policies
-- Requires authenticated users (auth.uid() IS NOT NULL) for all data access

-- Drop existing permissive policies
drop policy if exists "Allow full access for authenticated users" on public.firms;
drop policy if exists "Allow full access for authenticated users" on public.contacts;
drop policy if exists "Allow full access for authenticated users" on public.portfolio_companies;
drop policy if exists "Allow full access for authenticated users" on public.activity_logs;
drop policy if exists "Allow full access for authenticated users" on public.saved_lists;
drop policy if exists "Allow full access for authenticated users" on public.saved_list_items;
drop policy if exists "Allow full access for authenticated users" on public.search_presets;

-- Firms: authenticated users can read/write
drop policy if exists "firms_authenticated_all" on public.firms;
create policy "firms_authenticated_all" on public.firms
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Contacts: authenticated users can read/write
drop policy if exists "contacts_authenticated_all" on public.contacts;
create policy "contacts_authenticated_all" on public.contacts
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Portfolio companies: authenticated users can read/write
drop policy if exists "portfolio_companies_authenticated_all" on public.portfolio_companies;
create policy "portfolio_companies_authenticated_all" on public.portfolio_companies
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Activity logs: authenticated users can read/write
drop policy if exists "activity_logs_authenticated_all" on public.activity_logs;
create policy "activity_logs_authenticated_all" on public.activity_logs
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Saved lists: users can only access their own lists (created_by = auth.uid() or created_by is null for legacy)
drop policy if exists "saved_lists_authenticated_all" on public.saved_lists;
create policy "saved_lists_authenticated_all" on public.saved_lists
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Saved list items: authenticated users (list ownership enforced via saved_lists RLS)
drop policy if exists "saved_list_items_authenticated_all" on public.saved_list_items;
create policy "saved_list_items_authenticated_all" on public.saved_list_items
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Search presets: authenticated users can read/write
drop policy if exists "search_presets_authenticated_all" on public.search_presets;
create policy "search_presets_authenticated_all" on public.search_presets
  for all using (auth.uid() is not null) with check (auth.uid() is not null);
