# PE Firms API — Technical Documentation

## Overview

The PE Firms API is built on Supabase and provides:

- **REST API** (PostgREST) — Auto-generated CRUD for all tables
- **Auth API** — Supabase Auth for sign-in, sign-up, sessions
- **RPC Functions** — Custom PostgreSQL functions for search and complex operations
- **Edge Functions** — Serverless endpoints for export and health checks

### Base URLs

| Service | URL |
|---------|-----|
| REST API | `{SUPABASE_URL}/rest/v1` |
| Auth API | `{SUPABASE_URL}/auth/v1` |
| Edge Functions | `{SUPABASE_URL}/functions/v1` |

Replace `{SUPABASE_URL}` with your project URL (e.g. `https://xxxx.supabase.co`).

---

## Authentication

All data endpoints require a valid JWT. Obtain it via Supabase Auth:

```ts
const { data: { session } } = await supabase.auth.getSession()
const token = session?.access_token
```

### Required Headers

| Header | Description |
|--------|-------------|
| `apikey` | Supabase anon key |
| `Authorization` | `Bearer <access_token>` |
| `Content-Type` | `application/json` (for POST/PATCH) |

### Auth Endpoints

- `POST /auth/v1/token?grant_type=password` — Sign in with email/password
- `POST /auth/v1/signup` — Create account
- `POST /auth/v1/logout` — Sign out
- `GET /auth/v1/user` — Get current user (requires `Authorization`)

---

## REST API (PostgREST)

### Tables

| Table | Endpoints | Key Fields |
|-------|-----------|------------|
| `firms` | GET, POST, PATCH, DELETE | id, name, website, city, country, aum, stage, industry_focus |
| `contacts` | GET, POST, PATCH, DELETE | id, firm_id, name (optional, DB default), title, email |
| `activity_logs` | GET, POST | id, actor_id, action_type, entity_type, entity_id |
| `saved_lists` | GET, POST, DELETE | id, name, entity_type |
| `saved_list_items` | GET, POST, DELETE | list_id, entity_id |
| `portfolio_companies` | GET, POST, PATCH, DELETE | id, firm_id, name, sector |
| `search_presets` | GET, POST, PATCH, DELETE | id, name, filter_snapshot |

### Examples

**List firms with filter:**
```
GET /rest/v1/firms?industry_focus=eq.Venture Capital
```

**Pagination:**
```
GET /rest/v1/firms?limit=20&offset=0
```

**Ordering:**
```
GET /rest/v1/firms?order=name.asc
```

**Select specific columns:**
```
GET /rest/v1/firms?select=id,name,aum,industry_focus
```

**Insert:**
```
POST /rest/v1/firms
Content-Type: application/json

{"name": "Acme Ventures", "city": "San Francisco", "country": "USA"}
```

### Contacts bulk insert — “All object keys must match”

If you `POST` a **JSON array** of contacts, **every object must list the same keys**. Different rows cannot omit fields that other rows include — use `null` instead.

See [CONTACTS_BULK_INSERT.md](./CONTACTS_BULK_INSERT.md) and `src/utils/contactInsert.ts` (`normalizeContactsForBulkInsert`).

---

## RPC Endpoints

Call via `POST /rest/v1/rpc/<function_name>` with JSON body.

### search_firms

Paginated, filterable firm search.

| Param | Type | Description |
|-------|------|-------------|
| p_query | text | Free-text search (name, description, industry, country) |
| p_industry | text | Filter by industry_focus |
| p_country | text | Filter by country / hq_country |
| p_stage | text | Filter by stage |
| p_limit | int | Page size (default 20, max 100) |
| p_offset | int | Offset for pagination |

**Request:**
```json
{
  "p_query": "venture",
  "p_industry": "Venture Capital",
  "p_country": null,
  "p_stage": null,
  "p_limit": 20,
  "p_offset": 0
}
```

**Response:**
```json
{
  "firms": [...],
  "total": 42
}
```

### search_contacts

Paginated contact search with firm filter.

| Param | Type | Description |
|-------|------|-------------|
| p_query | text | Free-text search |
| p_firm_id | uuid | Filter by firm |
| p_role_category | text | Filter by role_category |
| p_limit | int | Page size |
| p_offset | int | Offset |

**Response:**
```json
{
  "contacts": [...],
  "total": 15
}
```

### get_firm_detail

Single firm with contacts and recent activity.

| Param | Type |
|-------|------|
| p_firm_id | uuid |

**Response:**
```json
{
  "firm": {...},
  "contacts": [...],
  "activity": [...]
}
```

### log_activity

Insert activity log with authenticated actor.

| Param | Type | Description |
|-------|------|-------------|
| p_action_type | text | e.g. create, update, enrich |
| p_entity_type | text | e.g. firm, contact |
| p_entity_id | uuid | Optional |
| p_entity_name | text | Optional |
| p_description | text | Optional |
| p_metadata | jsonb | Optional |

### add_to_saved_list

Add entity to a saved list.

| Param | Type |
|-------|------|
| p_list_id | uuid |
| p_entity_id | uuid |

### remove_from_saved_list

Remove entity from a saved list.

| Param | Type |
|-------|------|
| p_list_id | uuid |
| p_entity_id | uuid |

---

## Edge Functions

### export-firms

**Path:** `POST /functions/v1/export-firms`  
**Auth:** Required (Bearer JWT)

Triggers an export workflow (e.g. n8n webhook).

**Request body:**
```json
{
  "entity": "firms",
  "filters": {}
}
```

`entity` must be `"firms"` or `"contacts"`. `filters` is optional.

**Response:**
```json
{
  "success": true,
  "message": "Export triggered successfully"
}
```

**Secrets:** Set `N8N_WEBHOOK_URL` or `SUPABASE_SECRET_N8N_WEBHOOK_URL` for the webhook URL.

### health

**Path:** `GET /functions/v1/health`  
**Auth:** None

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-03-13T12:00:00.000Z"
}
```

---

## Error Handling

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad request (invalid params) |
| 401 | Unauthorized (missing or invalid JWT) |
| 403 | Forbidden (RLS policy denied) |
| 404 | Not found |
| 500 | Server error |

### PostgREST Error Format

```json
{
  "code": "PGRST301",
  "message": "The result contains 0 rows",
  "details": null
}
```

### Auth Errors

- `invalid_jwt` — Token expired or invalid
- `user_not_found` — User does not exist

---

## Rate Limits and Security

- **RLS:** All tables require `auth.uid() IS NOT NULL` (authenticated user).
- **Secrets:** Edge Functions use `N8N_WEBHOOK_URL` or `SUPABASE_SECRET_N8N_WEBHOOK_URL` for export.
- **Supabase limits:** See [Supabase docs](https://supabase.com/docs/guides/platform/going-into-prod) for default rate limits.

---

## Frontend Usage

```ts
import { searchFirms, getFirmDetail, exportFirms } from './api'

// RPC
const { firms, total } = await searchFirms({ query: 'venture', limit: 20 })
const { firm, contacts, activity } = await getFirmDetail(firmId)

// Edge Function
await exportFirms({ entity: 'firms', filters: {} })
```
