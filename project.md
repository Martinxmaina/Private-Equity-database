PE Connect — Product Requirements Document
Product Overview
A high-performance PE/VC CRM for tracking firms, portfolio companies, and investment contacts. Built for real-time sync, automated enrichment via n8n, team activity tracking, and saved search lists.

Tech Stack
LayerTechnologyFrontendReact (TypeScript) + Tailwind CSSAutomation / Backendn8n (all webhooks, scraping, enrichment)DatabaseSupabase (PostgreSQL + Realtime)AuthSupabase Auth

Core Data Models
PE Firm — Name, website, city, country, AUM, stage, industry focus, check size, status, enrichment state
Portfolio Company — Name, sector, entry date, exit date, status, linked firm ID
Contact — Name, title, email, LinkedIn, email verification status, role category, linked firm ID
Activity Log — Actor (user), action type, entity type, entity ID, description, timestamp
Saved List — List name, created by, created at, entity type (firms/contacts), list of entity IDs, description
Search Filter Preset — Name, created by, filter snapshot (JSON), entity type, created at

Features
1. Firm Directory

Searchable, filterable table of PE firms
All filter options dynamically generated from live DB values — no hardcoded lists
New values added via n8n automatically appear in filter dropdowns
Duplicate filter values deduplicated at query level
Click row → slide-in detail panel (no navigation)

2. Portfolio View

Per-firm portfolio list
Sortable by sector, entry date, status
Inline add / edit

3. Contact Management

Investment-team titles only (Partner, Principal, VP, Associate, MD)
Email badges: ✅ Valid / ⚠️ Catch-all / ❌ Invalid
Bulk select + CSV export
Add to Saved List from bulk selection

4. Action Buttons → n8n Webhooks
Every action button POSTs to a dedicated n8n webhook. No business logic in the frontend.
ButtonWebhook PayloadEnrich Firm{ action: "enrich_firm", firm_id, actor_id }Find PE Firms{ action: "find_firms", filters: {...}, actor_id }Find Contacts{ action: "find_contacts", firm_id, actor_id }Verify Emails{ action: "verify_emails", contact_ids: [...], actor_id }Enrich Portfolio{ action: "enrich_portfolio", firm_id, actor_id }Export{ action: "export", entity: "contacts/firms", filters: {...}, actor_id }

All webhook payloads include actor_id so n8n can write back who triggered the action
Button states: Idle → Sending → Acknowledged / Failed

5. Dynamic Filters (Self-Updating)

All dropdowns query distinct live values from Supabase at load time
Filters: city, country, stage, industry, check size, firm status
New DB values appear in filters automatically
Filters reset gracefully if value no longer exists
Filter state preserved in URL query params (shareable views)

6. Activity Log / Worklog
Tracks every meaningful action across the platform — both manual (user) and automated (n8n).
What gets logged:

Firm created / updated / enriched
Contact added / verified / updated
Portfolio company added / updated
Saved list created / modified
Export triggered
Enrichment started / completed / failed
Search preset saved

Log entry fields:

Actor name + avatar (user or "n8n Automation")
Action description (e.g. "Enriched Blackstone Capital — 3 contacts added")
Entity type + linked entity (clickable)
Timestamp (relative + absolute on hover)

Where it appears:

/activity — global feed, full history, filterable by user / action type / date range
Firm detail page → Activity tab — scoped to that firm only
Contact detail panel → recent activity inline
Dashboard → last 10 actions as live feed

Real-time: Activity feed updates live via Supabase Realtime subscription — new entries appear at top without refresh.
7. Saved Lists
Users can save any set of firms or contacts into a named list for outreach, tracking, or sharing.
Creating a list:

Select rows → "Save to List" → name it or add to existing list
Or save current filtered view as a list in one click

List features:

Name, description, entity type (firms or contacts)
Shows creator name + creation date
Item count with quick preview on hover
Lists are shared across the workspace (all users see all lists)
Individual items can be removed from a list without deleting the entity
Duplicate entries prevented at DB level

Where it appears:

/lists — all saved lists, sortable by name / date / size
/lists/:id — full list view with same table UI as Firms or Contacts page (filters, export, bulk actions all work)
Firm and Contact rows show a tag/badge if they belong to any saved list

8. Search Presets (Save Search)

Any active filter combination can be saved as a named preset
Preset appears in a "Saved Searches" dropdown on the Firms and Contacts pages
One-click to re-apply a saved filter state
Presets are user-scoped (personal) by default, with option to share workspace-wide
Deleting a preset does not affect underlying data

9. Real-Time Updates (All Tables)

Supabase Realtime subscriptions on: firms, contacts, portfolio_companies, activity_logs, saved_lists
Any DB write propagates to UI within 1–2 seconds
Rows update in place, filters stay applied, activity feed prepends new entries
All open sessions stay in sync simultaneously

10. Export

Triggered via n8n webhook
Works from any view: Firms, Contacts, or Saved List
CSV returned via signed URL or direct download
Column picker before export


UI Structure
/dashboard              → KPI cards, live activity feed, quick actions
/firms                  → Firm directory with dynamic filters + saved searches
/firms/:id              → Tabs: Overview | Portfolio | Contacts | Activity
/contacts               → Global contact table
/lists                  → All saved lists
/lists/:id              → List detail view (full table UI)
/activity               → Global worklog / activity feed
/exports                → Export history + downloads

Data Flow
User Action / n8n Write
        ↓
POST → n8n Webhook  (all mutations, enrichment, exports)
        ↓
n8n writes to Supabase + writes activity_log row
        ↓
Supabase Realtime pushes changes to all subscribed clients
        ↓
React updates tables, activity feed, filter options in place
Read operations query Supabase directly via client SDK.

Activity Log DB Schema (Reference)
activity_logs
  id            uuid
  actor_id      uuid (references auth.users)
  actor_name    text
  action_type   text  (enriched | created | updated | verified | exported | saved_list | etc.)
  entity_type   text  (firm | contact | portfolio | list)
  entity_id     uuid
  entity_name   text
  description   text
  metadata      jsonb (extra context from n8n)
  created_at    timestamptz
