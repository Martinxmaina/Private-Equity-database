export const docSections = [
	{ slug: 'intro', title: 'Introduction' },
	{ slug: 'getting-started', title: 'Getting Started' },
	{ slug: 'headers-conventions', title: 'Headers & Conventions' },
	{ slug: 'auth', title: 'Authentication' },
	{ slug: 'rest-api', title: 'REST API Overview' },
	{ slug: 'rest-firms', title: 'REST: Firms' },
	{ slug: 'rest-contacts', title: 'REST: Contacts' },
	{ slug: 'rest-other', title: 'REST: Activity, Lists, Portfolio' },
	{ slug: 'rpc', title: 'RPC Endpoints' },
	{ slug: 'edge-functions', title: 'Edge Functions' },
	{ slug: 'data-schemas', title: 'Data Schemas & JSON Examples' },
	{ slug: 'api-keys', title: 'API Keys' },
	{ slug: 'errors', title: 'Error Handling' },
	{ slug: 'curl-examples', title: 'cURL Examples' },
] as const

export const docContent: Record<string, string> = {
	intro: `## Overview

The **PE Firms** product exposes a **Supabase-backed API**:

| Layer | Technology | Base path |
|-------|------------|-----------|
| **REST** | PostgREST | \`{SUPABASE_URL}/rest/v1\` |
| **Auth** | GoTrue | \`{SUPABASE_URL}/auth/v1\` |
| **RPC** | PostgREST → PostgreSQL | \`POST {SUPABASE_URL}/rest/v1/rpc/<name>\` |
| **Edge** | Deno functions | \`{SUPABASE_URL}/functions/v1/<name>\` |

Replace \`{SUPABASE_URL}\` with your project URL (e.g. \`https://abcdefghij.supabase.co\`).

### What you can do

- **CRUD** on \`firms\`, \`contacts\`, \`activity_logs\`, \`saved_lists\`, \`saved_list_items\`, \`portfolio_companies\`, \`search_presets\`
- **Search** firms and contacts via RPC (\`search_firms\`, \`search_contacts\`)
- **Firm detail** bundle via \`get_firm_detail\`
- **Activity logging** and **saved lists** via RPC
- **API keys** (generate / list / revoke) via RPC
- **Export** webhook trigger via Edge Function \`export-firms\`
- **Health** check via Edge Function \`health\`

### Security model

- **Row Level Security (RLS)** applies to tables; typical policies require an authenticated user (\`auth.uid()\`).
- Use the **anon** key in the browser with a **user JWT** after sign-in.
- Never expose the **service_role** key in client apps.

### Related docs in this app

Use the sidebar: **Getting Started** → **Headers** → **Auth** → **REST** per resource → **RPC** → **Edge** → **Schemas** → **Errors** → **cURL**.`,

	'getting-started': `## Quick Start

### Required Headers

| Header | Description |
|--------|-------------|
| \`apikey\` | Supabase anon key |
| \`Authorization\` | \`Bearer <access_token>\` |
| \`Content-Type\` | \`application/json\` (for POST/PATCH) |

### First Request

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/firms?limit=5" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json"
\`\`\`

### Frontend Usage

\`\`\`ts
import { searchFirms, getFirmDetail, exportFirms } from './api'

// RPC
const { firms, total } = await searchFirms({ query: 'venture', limit: 20 })
const { firm, contacts, activity } = await getFirmDetail(firmId)

// Edge Function
await exportFirms({ entity: 'firms', filters: {} })
\`\`\`

### Environment variables (frontend)

| Variable | Description |
|----------|-------------|
| \`VITE_SUPABASE_URL\` | Project URL (\`https://<ref>.supabase.co\`) |
| \`VITE_SUPABASE_ANON_KEY\` | Public anon key |
| \`VITE_SUPABASE_REALTIME\` | Set \`false\` to disable Realtime WebSockets |`,

	'headers-conventions': `## Headers & Conventions

Every request to \`/rest/v1/*\` and \`/auth/v1/*\` should include:

| Header | Required | Value |
|--------|----------|-------|
| \`apikey\` | Yes | Supabase **anon** key (or **service_role** for server-only) |
| \`Authorization\` | Yes (data) | \`Bearer <jwt>\` — user access token, refresh token exchange, or anon JWT |
| \`Content-Type\` | POST/PATCH/PATCH | \`application/json\` |

### Prefer (PostgREST)

| Value | Effect |
|-------|--------|
| \`return=representation\` | Response body includes inserted/updated row(s) |
| \`return=minimal\` | Empty body on success (default for some operations) |
| \`count=exact\` | With \`Range\` / \`limit\`, response includes total in \`Content-Range\` |

**Example response headers (count):**
\`\`\`
Content-Range: 0-19/142
\`\`\`

### Range (pagination)

\`\`\`
GET /rest/v1/firms?select=*&order=name.asc
Range: 0-19
\`\`\`

Returns rows 0–19; use with \`Prefer: count=exact\` for total.

### Accept / Content-Profile

Optional. Used when exposing multiple schemas; default is \`public\`.

### Edge Functions

| Header | Description |
|--------|-------------|
| \`Authorization\` | \`Bearer <user_jwt>\` for protected functions |
| \`apikey\` | Anon key (Supabase client sends both) |`,

	auth: `## Authentication

All data endpoints require a valid JWT. Obtain it via Supabase Auth:

\`\`\`ts
const { data: { session } } = await supabase.auth.getSession()
const token = session?.access_token
\`\`\`

### Auth Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | \`/auth/v1/token?grant_type=password\` | Sign in with email/password |
| POST | \`/auth/v1/signup\` | Create account |
| POST | \`/auth/v1/logout\` | Sign out |
| GET | \`/auth/v1/user\` | Get current user (requires Authorization) |

### Sign In (cURL)

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/auth/v1/token?grant_type=password" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"user@example.com","password":"your-password"}'
\`\`\`

**Response (200):**
\`\`\`json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "created_at": "..."
  }
}
\`\`\`

### Sign up

**Endpoint:** \`POST /auth/v1/signup\`

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/auth/v1/signup" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"user@example.com","password":"secure-password-here"}'
\`\`\`

**Response (200)** — email confirmation may be disabled in project settings:
\`\`\`json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "aud": "authenticated",
    "role": "authenticated",
    "email": "user@example.com",
    "email_confirmed_at": null,
    "phone": "",
    "confirmed_at": null,
    "last_sign_in_at": null,
    "app_metadata": {},
    "user_metadata": {},
    "identities": [],
    "created_at": "2025-03-13T12:00:00.000Z",
    "updated_at": "2025-03-13T12:00:00.000Z"
  }
}
\`\`\`

### Refresh session

**Endpoint:** \`POST /auth/v1/token?grant_type=refresh_token\`

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/auth/v1/token?grant_type=refresh_token" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"refresh_token":"YOUR_REFRESH_TOKEN"}'
\`\`\`

**Response (200):** Same shape as password sign-in (\`access_token\`, \`refresh_token\`, \`user\`, etc.).

### Get current user

**Endpoint:** \`GET /auth/v1/user\`  
**Headers:** \`Authorization: Bearer <access_token>\`, \`apikey: <anon>\`

**Response (200):**
\`\`\`json
{
  "id": "uuid",
  "aud": "authenticated",
  "role": "authenticated",
  "email": "user@example.com",
  "email_confirmed_at": "2025-03-13T12:00:00.000Z",
  "phone": "",
  "confirmed_at": "2025-03-13T12:00:00.000Z",
  "last_sign_in_at": "2025-03-13T12:00:00.000Z",
  "app_metadata": {},
  "user_metadata": {},
  "identities": [],
  "created_at": "2025-03-13T12:00:00.000Z",
  "updated_at": "2025-03-13T12:00:00.000Z"
}
\`\`\`

### Sign out

**Endpoint:** \`POST /auth/v1/logout\`  
**Body:** \`{ "refresh_token": "..." }\` (JWT in Authorization also required per Supabase version)

### Auth Errors

| Error | Meaning |
|-------|---------|
| \`invalid_jwt\` | Token expired or invalid |
| \`user_not_found\` | User does not exist |
| \`invalid_credentials\` | Wrong email or password |

**Example error JSON (401):**
\`\`\`json
{
  "error": "invalid_grant",
  "error_description": "Invalid login credentials"
}
\`\`\``,

	'rest-api': `## REST API (PostgREST)

Base path: \`GET|POST|PATCH|DELETE {SUPABASE_URL}/rest/v1/<table_or_view>\`

### HTTP methods

| Method | Use case | Typical response |
|--------|----------|------------------|
| **GET** | List or single row (with filters) | **200** — JSON array |
| **POST** | Insert one or more rows | **201** — created row(s) if \`Prefer: return=representation\` |
| **PATCH** | Update rows matching filter | **200** / **204** — updated row(s) or empty |
| **DELETE** | Delete rows matching filter | **204** — no content |

### Tables overview

| Table | Methods | Description |
|-------|---------|-------------|
| \`firms\` | GET, POST, PATCH, DELETE | PE/VC firms |
| \`contacts\` | GET, POST, PATCH, DELETE | People at firms |
| \`activity_logs\` | GET, POST | Audit trail |
| \`saved_lists\` | GET, POST, PATCH?, DELETE | User saved lists |
| \`saved_list_items\` | GET, POST, DELETE | List membership |
| \`portfolio_companies\` | GET, POST, PATCH, DELETE | Portfolio companies per firm |
| \`search_presets\` | GET, POST, PATCH, DELETE | Saved filter snapshots |

### Query parameters

| Param | Example | Description |
|-------|---------|-------------|
| \`select\` | \`select=id,name,aum\` | Columns; use \`*\` for all |
| \`order\` | \`order=name.asc\` | Sort; repeat for multiple columns |
| \`limit\` | \`limit=20\` | Max rows |
| \`offset\` | \`offset=40\` | Skip rows |

### Filter operators (column suffix)

| Operator | Example | Meaning |
|----------|---------|---------|
| \`eq\` | \`hq_country=eq.United States\` | Equals |
| \`neq\` | \`stage=neq.Early\` | Not equals |
| \`gt\` / \`gte\` | \`created_at=gte.2025-01-01\` | Greater (than) |
| \`lt\` / \`lte\` | \`created_at=lte.2025-12-31\` | Less (than) |
| \`like\` / \`ilike\` | \`name=ilike.*capital*\` | Pattern match |
| \`is\` | \`email=is.null\` | IS NULL / IS NOT NULL |
| \`in\` | \`state=in.(CA,NY)\` | In list |
| \`or\` | \`or=(hq_country.eq.USA,hq_country.eq.UK)\` | OR group |

### Embedding (foreign keys)

\`\`\`
GET /rest/v1/firms?select=*,contacts(*)
\`\`\`

Requires FK relationship defined in DB.

### Common patterns

\`\`\`text
GET /rest/v1/firms?industry_focus=eq.Venture%20Capital&order=name.asc
GET /rest/v1/firms?select=id,name,aum&limit=20&offset=0
GET /rest/v1/contacts?firm_id=eq.<uuid>&order=name.asc
\`\`\`

### Empty list response (200)

\`\`\`json
[]
\`\`\``,

	'rest-firms': `## REST API: Firms

**Resource:** \`GET|POST|PATCH|DELETE /rest/v1/firms\`

| Method | Path pattern | Description |
|--------|--------------|-------------|
| GET | \`/rest/v1/firms?...\` | List firms (filters in query) |
| GET | \`/rest/v1/firms?id=eq.<uuid>\` | Single firm (array of 0 or 1) |
| POST | \`/rest/v1/firms\` | Create firm(s) |
| PATCH | \`/rest/v1/firms?id=eq.<uuid>\` | Update matching row(s) |
| DELETE | \`/rest/v1/firms?id=eq.<uuid>\` | Delete matching row(s) |

### GET — List firms

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/firms?select=*&order=name.asc" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json"
\`\`\`

**Response (200)** — JSON array. Example item (fields depend on \`select\` and DB):

\`\`\`json
[
  {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Example Capital",
    "website": "example.com",
    "company_url": "https://example.com",
    "city": "San Francisco",
    "state": "CA",
    "country": null,
    "hq_country": "United States",
    "hq_global_region": "North America",
    "hq_sub_region": null,
    "aum": "5000",
    "stage": "Growth",
    "industry_focus": "Venture Capital",
    "check_size": null,
    "status": null,
    "enrichment_state": null,
    "symbol": "EC",
    "color": "bg-blue-100 text-blue-700",
    "primary_contact": null,
    "primary_contact_title": null,
    "primary_contact_email": null,
    "primary_contact_phone": null,
    "primary_investor_type": "Venture Capital",
    "other_investor_types": null,
    "investor_status": "Actively Seeking New Investments",
    "total_investments": "120",
    "total_active_portfolio": "45",
    "total_exits": "30",
    "investment_professionals": "25",
    "description": null,
    "preferred_industry": null,
    "preferred_verticals": null,
    "preferred_geography": null,
    "preferred_investment_types": null,
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

### GET — Single firm

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/firms?id=eq.FIRM_UUID&select=*" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT"
\`\`\`

**Response (200):** \`[ { ... } ]\` with one element, or \`[]\` if not found / RLS hides row.

### POST — Create firm

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/firms" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"name":"Acme Ventures","city":"San Francisco","hq_country":"United States","industry_focus":"Venture Capital"}'
\`\`\`

**Response (201)** with \`Prefer: return=representation\`:

\`\`\`json
[
  {
    "id": "new-uuid-here",
    "name": "Acme Ventures",
    "city": "San Francisco",
    "hq_country": "United States",
    "industry_focus": "Venture Capital",
    "...": "..."
  }
]
\`\`\`

Without representation preference, body may be empty (**201**).

### PATCH — Update firm

\`\`\`bash
curl -X PATCH "https://YOUR_PROJECT.supabase.co/rest/v1/firms?id=eq.FIRM_UUID" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"aum":"50000","industry_focus":"Growth Equity"}'
\`\`\`

**Response (200):** Updated row(s) as JSON array, or **204** No Content.

### DELETE — Delete firm

\`\`\`bash
curl -X DELETE "https://YOUR_PROJECT.supabase.co/rest/v1/firms?id=eq.FIRM_UUID" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT"
\`\`\`

**Response (204):** No body.`,

	'rest-contacts': `## REST API: Contacts

**Resource:** \`GET|POST|PATCH|DELETE /rest/v1/contacts\`

| Method | Path | Description |
|--------|------|-------------|
| GET | \`/rest/v1/contacts?...\` | List contacts |
| GET | \`/rest/v1/contacts?id=eq.<uuid>\` | One contact |
| GET | \`/rest/v1/contacts?firm_id=eq.<uuid>\` | By firm |
| POST | \`/rest/v1/contacts\` | Create |
| PATCH | \`/rest/v1/contacts?id=eq.<uuid>\` | Update |
| DELETE | \`/rest/v1/contacts?id=eq.<uuid>\` | Delete |

### GET — List contacts

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/contacts?select=*&order=name.asc" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json"
\`\`\`

**Response (200)** — example element:

\`\`\`json
[
  {
    "id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    "person_id": null,
    "first_name": "Jane",
    "last_name": "Doe",
    "name": "Jane Doe",
    "title": "Partner",
    "seniority": null,
    "functional": null,
    "email": "jane.doe@example.com",
    "personal_email": null,
    "phone_numbers": null,
    "linkedin": null,
    "city": "New York",
    "state": "NY",
    "country": "United States",
    "firm_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "firm_name": "Example Capital",
    "organization_name": null,
    "organization_website": null,
    "organization_linkedin_url": null,
    "organization_founded_year": null,
    "organization_industry": null,
    "organization_size": null,
    "organization_description": null,
    "organization_specialities": null,
    "email_verification_status": "Verified",
    "role_category": null,
    "avatar_url": null,
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

### POST — Create contact

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/contacts" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"name":"Jane Doe","title":"Partner","email":"jane@example.com","firm_id":"FIRM_UUID","firm_name":"Acme Ventures"}'
\`\`\`

**Response (201):** Array of created rows when \`return=representation\`.

### PATCH — Update contact

\`\`\`bash
curl -X PATCH "https://YOUR_PROJECT.supabase.co/rest/v1/contacts?id=eq.CONTACT_UUID" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Managing Director","email":"updated@example.com"}'
\`\`\`

**Response (200)** or **204**.

### DELETE — Delete contact

\`\`\`bash
curl -X DELETE "https://YOUR_PROJECT.supabase.co/rest/v1/contacts?id=eq.CONTACT_UUID" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT"
\`\`\`

**Response (204):** No content.`,

	'rest-other': `## REST API: Activity, Lists, Portfolio, Presets

---

### activity_logs

**Path:** \`/rest/v1/activity_logs\`

| Method | Description | Response |
|--------|-------------|----------|
| GET | List logs; filter \`entity_id=eq.<uuid>\`, \`entity_type=eq.firm\` | **200** — array |
| POST | Insert row (columns depend on RLS / defaults) | **201** |

**GET example:**
\`\`\`text
GET /rest/v1/activity_logs?select=*&order=created_at.desc&limit=50
\`\`\`

**Response (200)** — example row:

\`\`\`json
[
  {
    "id": "log-uuid",
    "actor_id": "user-uuid",
    "actor_name": "Jane Smith",
    "action_type": "enrich",
    "entity_type": "firm",
    "entity_id": "firm-uuid",
    "entity_name": "Example Capital",
    "description": "Firm profile updated via enrichment",
    "metadata": { "source": "n8n" },
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

**POST body example:**
\`\`\`json
{
  "action_type": "create",
  "entity_type": "contact",
  "entity_id": "contact-uuid",
  "entity_name": "Jane Doe",
  "description": "Contact created manually",
  "actor_name": "Current User"
}
\`\`\`

---

### saved_lists

**Path:** \`/rest/v1/saved_lists\`

| Method | Description | Response |
|--------|-------------|----------|
| GET | Lists visible to user (RLS) | **200** — array |
| POST | Create | **201** |
| PATCH | Update e.g. name | **200** / **204** |
| DELETE | \`?id=eq.<uuid>\` | **204** |

**POST body:**
\`\`\`json
{
  "name": "Q1 Outreach",
  "description": "Targets for Q1",
  "entity_type": "firms"
}
\`\`\`

**Response (201)** with \`Prefer: return=representation\`:
\`\`\`json
[
  {
    "id": "list-uuid",
    "name": "Q1 Outreach",
    "description": "Targets for Q1",
    "entity_type": "firms",
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

---

### saved_list_items

**Path:** \`/rest/v1/saved_list_items\`

| Method | Description | Response |
|--------|-------------|----------|
| GET | \`?list_id=eq.<uuid>\` | **200** |
| POST | Add firm/contact to list | **201** |
| DELETE | \`?list_id=eq.<uuid>&entity_id=eq.<uuid>\` (exact columns per schema) | **204** |

**POST body example:**
\`\`\`json
{
  "list_id": "list-uuid",
  "entity_id": "firm-or-contact-uuid"
}
\`\`\`

**Response (201):**
\`\`\`json
[
  {
    "list_id": "list-uuid",
    "entity_id": "firm-or-contact-uuid",
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

---

### portfolio_companies

**Path:** \`/rest/v1/portfolio_companies\`

| Method | Description | Response |
|--------|-------------|----------|
| GET | \`?firm_id=eq.<uuid>\` | **200** |
| POST | Create holding | **201** |
| PATCH | \`?id=eq.<uuid>\` | **200** / **204** |
| DELETE | \`?id=eq.<uuid>\` | **204** |

**POST body example:**
\`\`\`json
{
  "firm_id": "investor-firm-uuid",
  "name": "PortfolioCo Inc",
  "sector": "Enterprise Software"
}
\`\`\`

**Response (200) GET example row:**
\`\`\`json
[
  {
    "id": "pc-uuid",
    "firm_id": "investor-firm-uuid",
    "name": "PortfolioCo Inc",
    "sector": "Enterprise Software",
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\`

---

### search_presets

**Path:** \`/rest/v1/search_presets\`

| Method | Description | Response |
|--------|-------------|----------|
| GET | User presets | **200** |
| POST | Save filters | **201** |
| PATCH | \`?id=eq.<uuid>\` | **200** / **204** |
| DELETE | \`?id=eq.<uuid>\` | **204** |

**POST body example:**
\`\`\`json
{
  "name": "US Growth VC",
  "filter_snapshot": {
    "hq_country": "United States",
    "stage": "Growth",
    "industry_focus": "Venture Capital"
  }
}
\`\`\`

**Response (201):**
\`\`\`json
[
  {
    "id": "preset-uuid",
    "name": "US Growth VC",
    "filter_snapshot": { "hq_country": "United States", "stage": "Growth", "industry_focus": "Venture Capital" },
    "created_at": "2025-03-13T12:00:00.000Z"
  }
]
\`\`\``,

	rpc: `## RPC Endpoints

**URL pattern:** \`POST {SUPABASE_URL}/rest/v1/rpc/<function_name>\`

**Headers:** \`apikey\`, \`Authorization: Bearer <jwt>\`, \`Content-Type: application/json\`

**Body:** JSON object whose keys match the function parameter names (e.g. \`p_query\`).

Functions that return a composite or row type are returned as JSON in the response body. Functions that return \`void\` may respond with **204** or an empty body depending on PostgREST version.

---

### search_firms

Paginated, filterable firm search.

**Request:**
\`\`\`json
{
  "p_query": "venture",
  "p_industry": "Venture Capital",
  "p_country": null,
  "p_stage": null,
  "p_limit": 20,
  "p_offset": 0
}
\`\`\`

| Param | Type | Description |
|-------|------|-------------|
| p_query | text | Free-text search (name, description, industry, country) |
| p_industry | text | Filter by industry_focus |
| p_country | text | Filter by hq_country |
| p_stage | text | Filter by stage |
| p_limit | int | Page size (default 20, max 100) |
| p_offset | int | Offset for pagination |

**Response (200):**
\`\`\`json
{
  "firms": [
    {
      "id": "uuid",
      "name": "Sequoia Capital",
      "industry_focus": "Venture Capital",
      "aum": "85000",
      "hq_country": "United States",
      "..."
    }
  ],
  "total": 42
}
\`\`\`

---

### search_contacts

Paginated contact search with firm filter.

**Request:**
\`\`\`json
{
  "p_query": "partner",
  "p_firm_id": null,
  "p_role_category": null,
  "p_limit": 20,
  "p_offset": 0
}
\`\`\`

| Param | Type | Description |
|-------|------|-------------|
| p_query | text | Free-text search |
| p_firm_id | uuid | Filter by firm |
| p_role_category | text | Filter by role_category |
| p_limit | int | Page size |
| p_offset | int | Offset |

**Response (200):**
\`\`\`json
{
  "contacts": [
    {
      "id": "uuid",
      "name": "Jane Doe",
      "title": "Partner",
      "email": "jane@example.com",
      "firm_id": "uuid",
      "firm_name": "Acme Ventures",
      "..."
    }
  ],
  "total": 15
}
\`\`\`

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/search_contacts" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_query":"partner","p_firm_id":null,"p_role_category":null,"p_limit":20,"p_offset":0}'
\`\`\`

---

### get_firm_detail

Single firm with contacts and recent activity.

**Request:**
\`\`\`json
{
  "p_firm_id": "firm-uuid-here"
}
\`\`\`

**Response (200):**
\`\`\`json
{
  "firm": {
    "id": "uuid",
    "name": "Sequoia Capital",
    "aum": "85000",
    "industry_focus": "Venture Capital",
    "primary_contact": "...",
    "..."
  },
  "contacts": [
    { "id": "uuid", "name": "...", "title": "...", "email": "..." }
  ],
  "activity": [
    {
      "id": "uuid",
      "action_type": "enrich",
      "entity_type": "firm",
      "description": "...",
      "actor_name": "...",
      "created_at": "..."
    }
  ]
}
\`\`\`

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/get_firm_detail" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_firm_id":"FIRM_UUID"}'
\`\`\`

---

### log_activity

Insert activity log with authenticated actor.

**Request:**
\`\`\`json
{
  "p_action_type": "create",
  "p_entity_type": "firm",
  "p_entity_id": "uuid",
  "p_entity_name": "Acme Ventures",
  "p_description": "Added new firm",
  "p_metadata": null
}
\`\`\`

| Param | Type | Description |
|-------|------|-------------|
| p_action_type | text | create, update, enrich, verify, etc. |
| p_entity_type | text | firm, contact |
| p_entity_id | uuid | Optional |
| p_entity_name | text | Optional |
| p_description | text | Optional |
| p_metadata | jsonb | Optional |

**Response (200):** Often \`null\` or empty for void; or **204**.

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/log_activity" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_action_type":"update","p_entity_type":"firm","p_entity_id":"FIRM_UUID","p_entity_name":"Acme","p_description":"Updated AUM","p_metadata":null}'
\`\`\`

---

### add_to_saved_list

Add entity to a saved list.

**Request:**
\`\`\`json
{
  "p_list_id": "list-uuid",
  "p_entity_id": "entity-uuid"
}
\`\`\`

**Response (200):** No body.

---

### remove_from_saved_list

Remove entity from a saved list.

**Request:**
\`\`\`json
{
  "p_list_id": "list-uuid",
  "p_entity_id": "entity-uuid"
}
\`\`\`

**Response (200):** No body.

---

### generate_api_key

Create a new API key. **Auth required.**

**Request:**
\`\`\`json
{
  "p_name": "My Integration"
}
\`\`\`

**Response (200):**
\`\`\`json
{
  "key": "pe_abc1234567890abcdef...",
  "key_prefix": "pe_abc1234567",
  "id": "uuid"
}
\`\`\`

**Note:** The full key is shown only once. Store it securely.

---

### revoke_api_key

Revoke an API key.

**Request:**
\`\`\`json
{
  "p_id": "api-key-uuid"
}
\`\`\`

**Response (200):** No body.

---

### list_api_keys

List user's API keys (prefixes only).

**Request:** \`{}\`

**Response (200):**
\`\`\`json
[
  {
    "id": "uuid",
    "name": "My Integration",
    "key_prefix": "pe_abc1234567",
    "created_at": "2025-03-13T12:00:00Z",
    "last_used_at": null
  }
]
\`\`\``,

	'edge-functions': `## Edge Functions

Base path: \`/functions/v1\`

### export-firms

**Path:** \`POST /functions/v1/export-firms\`  
**Auth:** Required (Bearer JWT)

Triggers an export workflow (e.g. n8n webhook).

**Request:**
\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/export-firms" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"entity":"firms","filters":{}}'
\`\`\`

**Request body:**
\`\`\`json
{
  "entity": "firms",
  "filters": {}
}
\`\`\`

| Field | Type | Description |
|-------|------|-------------|
| entity | string | \`"firms"\` or \`"contacts"\` |
| filters | object | Optional filter criteria |

**Response (200):**
\`\`\`json
{
  "success": true,
  "message": "Export triggered successfully"
}
\`\`\`

**Response (401)** — missing or invalid JWT (typical Edge Function pattern):
\`\`\`json
{ "error": "Unauthorized" }
\`\`\`

**Response (500)** — webhook or internal error:
\`\`\`json
{ "error": "N8N_WEBHOOK_URL not configured" }
\`\`\`

**Secrets:** Set \`N8N_WEBHOOK_URL\` or \`SUPABASE_SECRET_N8N_WEBHOOK_URL\` for the webhook URL.

**cURL (with Supabase client-style headers):**
\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/export-firms" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"entity":"firms","filters":{}}'
\`\`\`

---

### health

**Path:** \`GET /functions/v1/health\`  
**Auth:** None

**Request:**
\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/functions/v1/health"
\`\`\`

**Response (200):**
\`\`\`json
{
  "status": "ok",
  "timestamp": "2025-03-13T12:00:00.000Z"
}
\`\`\``,

	'data-schemas': `## Data Schemas & JSON Examples

### Firm — full example (REST / RPC)

\`\`\`json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Example Capital",
  "website": "example.com",
  "company_url": "https://example.com",
  "city": "San Francisco",
  "state": "CA",
  "country": null,
  "hq_country": "United States",
  "hq_global_region": "North America",
  "hq_sub_region": null,
  "aum": "5000",
  "stage": "Growth",
  "industry_focus": "Venture Capital",
  "check_size": "$5M - $25M",
  "status": null,
  "enrichment_state": "complete",
  "symbol": "EC",
  "color": "bg-blue-100 text-blue-700",
  "primary_contact": "Jane Doe",
  "primary_contact_title": "Partner",
  "primary_contact_email": "jane@example.com",
  "primary_contact_phone": "+1-555-0100",
  "primary_investor_type": "Venture Capital",
  "other_investor_types": "Growth Equity",
  "investor_status": "Actively Seeking New Investments",
  "total_investments": "120",
  "total_active_portfolio": "45",
  "total_exits": "30",
  "investment_professionals": "25",
  "description": "Leading early-stage fund.",
  "preferred_industry": "Software, Fintech",
  "preferred_verticals": "B2B SaaS",
  "preferred_geography": "North America",
  "preferred_investment_types": "Series A, Series B",
  "created_at": "2025-03-13T12:00:00.000Z"
}
\`\`\`

### Contact — full example

\`\`\`json
{
  "id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
  "person_id": null,
  "first_name": "Jane",
  "last_name": "Doe",
  "name": "Jane Doe",
  "title": "Partner",
  "seniority": "Partner",
  "functional": "Investments",
  "email": "jane.doe@example.com",
  "personal_email": null,
  "phone_numbers": "+1-555-0101",
  "linkedin": "https://linkedin.com/in/janedoe",
  "city": "New York",
  "state": "NY",
  "country": "United States",
  "firm_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "firm_name": "Example Capital",
  "organization_name": "Example Capital",
  "organization_website": "https://example.com",
  "organization_linkedin_url": null,
  "organization_founded_year": "2005",
  "organization_industry": "Venture Capital",
  "organization_size": "50-100",
  "organization_description": null,
  "organization_specialities": null,
  "email_verification_status": "Verified",
  "role_category": "Investment",
  "avatar_url": "https://example.com/avatar.jpg",
  "created_at": "2025-03-13T12:00:00.000Z"
}
\`\`\`

### ActivityLog — full example

\`\`\`json
{
  "id": "c3d4e5f6-a7b8-9012-cdef-123456789012",
  "actor_id": "user-uuid",
  "actor_name": "Jane Smith",
  "action_type": "enrich",
  "entity_type": "firm",
  "entity_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "entity_name": "Example Capital",
  "description": "Enrichment completed for firm profile",
  "metadata": { "workflow": "n8n", "batch_id": "b-001" },
  "created_at": "2025-03-13T12:00:00.000Z"
}
\`\`\`

### Firm (field reference)

| Field | Type | Description |
|-------|------|-------------|
| id | uuid | Primary key |
| name | string | Firm name |
| website | string? | Website URL |
| company_url | string? | Company URL |
| city | string? | City |
| state | string? | State |
| country | string? | Country |
| hq_country | string? | HQ country |
| hq_global_region | string? | Region |
| hq_sub_region | string? | Sub-region |
| aum | string? | AUM (e.g. "85000") |
| stage | string? | Early, Growth, etc. |
| industry_focus | string? | Venture Capital, etc. |
| check_size | string? | Check size |
| primary_investor_type | string? | Investor type |
| other_investor_types | string? | Secondary types |
| investor_status | string? | Active, etc. |
| status | string? | Generic status |
| enrichment_state | string? | Enrichment pipeline state |
| total_investments | string? | Count |
| total_exits | string? | Count |
| total_active_portfolio | string? | Count |
| investment_professionals | string? | Count |
| preferred_geography | string? | Geography focus |
| preferred_industry | string? | Industry preferences |
| preferred_verticals | string? | Verticals |
| preferred_investment_types | string? | Investment types |
| primary_contact | string? | Primary contact name |
| primary_contact_title | string? | Title |
| primary_contact_email | string? | Email |
| primary_contact_phone | string? | Phone |
| description | string? | Description |
| symbol | string? | Display symbol |
| color | string? | Tailwind class |
| created_at | string? | ISO timestamp |

### Contact

| Field | Type | Description |
|-------|------|-------------|
| id | uuid | Primary key |
| name | string | Full name |
| first_name | string? | First name |
| last_name | string? | Last name |
| title | string? | Job title |
| seniority | string? | Seniority level |
| functional | string? | Function |
| email | string? | Email |
| personal_email | string? | Personal email |
| phone_numbers | string? | Phone |
| linkedin | string? | LinkedIn URL |
| city | string? | City |
| state | string? | State |
| country | string? | Country |
| firm_id | uuid? | Linked firm |
| firm_name | string? | Firm name |
| email_verification_status | string? | Verified, Pending |
| role_category | string? | Role category |
| avatar_url | string? | Avatar URL |
| person_id | string? | External person id |
| organization_name | string? | Enriched org |
| organization_website | string? | Org website |
| organization_linkedin_url | string? | Org LinkedIn |
| organization_founded_year | string? | Founded year |
| organization_industry | string? | Org industry |
| organization_size | string? | Headcount band |
| organization_description | string? | Org description |
| organization_specialities | string? | Specialities |
| created_at | string? | ISO timestamp |

### ActivityLog

| Field | Type | Description |
|-------|------|-------------|
| id | uuid | Primary key |
| actor_id | uuid? | User who performed action |
| actor_name | string | Display name |
| action_type | string | create, update, enrich, etc. |
| entity_type | string | firm, contact |
| entity_id | uuid? | Target entity |
| entity_name | string? | Target name |
| description | string? | Human-readable description |
| metadata | jsonb? | Extra data |
| created_at | string | ISO timestamp |`,

	'api-keys': `## API Keys

Generate API keys from the **API Keys** page in the app. Keys are stored hashed in Supabase.

### Format

- **Prefix:** \`pe_\` + 48 hex characters
- **Display:** First 11 chars shown (e.g. \`pe_abc1234567\`)
- **Usage:** \`Authorization: Bearer <key>\` for programmatic access

### RPC Endpoints

| Function | Description |
|----------|-------------|
| \`generate_api_key\` | Create key (returns full key once) |
| \`revoke_api_key\` | Revoke by id |
| \`list_api_keys\` | List keys (prefixes only) |

### Security

- Keys are shown only once at creation
- Revoke keys you no longer need
- Use keys for server-side or trusted integrations only`,

	errors: `## Error Handling

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created (POST) |
| 204 | No content (DELETE) |
| 400 | Bad request (invalid params) |
| 401 | Unauthorized (missing or invalid JWT) |
| 403 | Forbidden (RLS policy denied) |
| 404 | Not found |
| 500 | Server error |

### PostgREST Error Format

\`\`\`json
{
  "code": "PGRST301",
  "message": "The result contains 0 rows",
  "details": null
}
\`\`\`

### Common PostgREST Codes

| Code | Meaning |
|------|---------|
| PGRST301 | No rows returned |
| PGRST116 | JSON object requested, multiple (or no) rows returned |
| PGRST102 | Invalid query string |
| 42501 | Permission denied (RLS) |
| 23505 | Unique violation (PostgreSQL) |

### RPC / PostgreSQL error (400)

\`\`\`json
{
  "code": "42883",
  "message": "function public.some_fn() does not exist",
  "details": null,
  "hint": null
}
\`\`\`

### Auth Errors

| Error | Meaning |
|-------|---------|
| \`invalid_jwt\` | Token expired or invalid |
| \`user_not_found\` | User does not exist |

### Rate Limits

- **RLS:** All tables require \`auth.uid() IS NOT NULL\` (authenticated user)
- **Supabase limits:** See [Supabase docs](https://supabase.com/docs/guides/platform/going-into-prod) for default rate limits`,

	'curl-examples': `## cURL Examples

Replace \`YOUR_PROJECT\`, \`YOUR_ANON_KEY\`, \`YOUR_JWT\` with your values.

### Firms — List

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/firms?select=*&order=name.asc" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json"
\`\`\`

### Firms — Create

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/firms" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"name":"Acme Ventures","city":"San Francisco","hq_country":"United States","industry_focus":"Venture Capital"}'
\`\`\`

### Contacts — List

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/contacts?select=*&order=name.asc" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json"
\`\`\`

### Contacts — Create

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/contacts" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"name":"Jane Doe","title":"Partner","email":"jane@example.com","firm_id":"FIRM_UUID","firm_name":"Acme Ventures"}'
\`\`\`

### RPC — search_firms

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/search_firms" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_query":"venture","p_industry":"Venture Capital","p_limit":20,"p_offset":0}'
\`\`\`

### RPC — search_contacts

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/search_contacts" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_query":"partner","p_firm_id":null,"p_limit":20,"p_offset":0}'
\`\`\`

### RPC — get_firm_detail

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/get_firm_detail" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_firm_id":"FIRM_UUID"}'
\`\`\`

### Edge Function — export-firms

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/export-firms" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"entity":"firms","filters":{}}'
\`\`\`

### Edge Function — health

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/functions/v1/health"
\`\`\`

### activity_logs — List

\`\`\`bash
curl -X GET "https://YOUR_PROJECT.supabase.co/rest/v1/activity_logs?select=*&order=created_at.desc&limit=20" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT"
\`\`\`

### saved_lists — Create

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/saved_lists" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: return=representation" \\
  -d '{"name":"My Targets","entity_type":"firms"}'
\`\`\`

### RPC — log_activity

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/log_activity" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_action_type":"create","p_entity_type":"contact","p_entity_id":null,"p_entity_name":null,"p_description":"Note","p_metadata":null}'
\`\`\`

### RPC — add_to_saved_list

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/add_to_saved_list" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_list_id":"LIST_UUID","p_entity_id":"ENTITY_UUID"}'
\`\`\`

### RPC — generate_api_key

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/generate_api_key" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_name":"CI Integration"}'
\`\`\`

### RPC — list_api_keys

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/list_api_keys" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{}'
\`\`\`

### RPC — revoke_api_key

\`\`\`bash
curl -X POST "https://YOUR_PROJECT.supabase.co/rest/v1/rpc/revoke_api_key" \\
  -H "apikey: YOUR_ANON_KEY" \\
  -H "Authorization: Bearer YOUR_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"p_id":"API_KEY_ROW_UUID"}'
\`\`\``,
}
