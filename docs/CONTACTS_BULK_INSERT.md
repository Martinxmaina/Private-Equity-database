# Contacts: “All object keys must match” (Supabase / PostgREST)

## DB columns vs bulk JSON “matching”

- **Database:** Aside from `firm_id` (must be a real `firms.id` or `null`), every other writable column is optional. `name` uses default `Unnamed contact` if omitted (see migration `20260317120002_contacts_relax_name.sql`).
- **Bulk PostgREST:** Keys must **match across rows** in the array — that rule is **not** about SQL nullability. Use the same key set on every object (fill with `null`) or normalize with `normalizeContactsForBulkInsert()`.

## What it means

PostgREST rejects **bulk** `POST /rest/v1/contacts` when the JSON body is an **array of objects** and those objects do **not** share the **exact same set of keys**.

**Invalid example** (second row is missing `email`, first is missing `title`):

```json
[
  { "name": "Alice", "email": "a@co.com" },
  { "name": "Bob", "title": "Partner" }
]
```

**Valid example** (same keys on every row; use `null` when unknown):

```json
[
  {
    "name": "Alice",
    "email": "a@co.com",
    "title": null,
    "firm_id": null,
    "firm_name": null,
    "linkedin": null,
    "email_verification_status": "Pending",
    "role_category": null,
    "avatar_url": null,
    "person_id": null,
    "first_name": null,
    "last_name": null,
    "seniority": null,
    "functional": null,
    "personal_email": null,
    "phone_numbers": null,
    "city": null,
    "state": null,
    "organization_name": null,
    "organization_website": null,
    "organization_linkedin_url": null,
    "organization_founded_year": null,
    "organization_industry": null,
    "organization_size": null,
    "organization_description": null,
    "organization_specialities": null
  },
  {
    "name": "Bob",
    "email": null,
    "title": "Partner",
    "firm_id": null,
    "firm_name": null,
    "linkedin": null,
    "email_verification_status": "Pending",
    "role_category": null,
    "avatar_url": null,
    "person_id": null,
    "first_name": null,
    "last_name": null,
    "seniority": null,
    "functional": null,
    "personal_email": null,
    "phone_numbers": null,
    "city": null,
    "state": null,
    "organization_name": null,
    "organization_website": null,
    "organization_linkedin_url": null,
    "organization_founded_year": null,
    "organization_industry": null,
    "organization_size": null,
    "organization_description": null,
    "organization_specialities": null
  }
]
```

Do **not** send `id` or `created_at` unless you intend to set them explicitly (usually omit and let the DB default).

## Easiest fixes

1. **Insert one row at a time** — a single object `{}` is not compared to other rows.
2. **Normalize in code** — in this repo use `normalizeContactsForBulkInsert()` from `src/utils/contactInsert.ts` before `supabase.from('contacts').insert(...)`.
3. **n8n / Make / Zapier** — add a step that builds one object shape for every item and sets missing fields to `null`.

## Single-row curl (minimal keys)

`name` is optional in the DB (defaults to `Unnamed contact` if omitted or null). One object = no “keys must match” issue:

```bash
curl -X POST "$SUPABASE_URL/rest/v1/contacts" \
  -H "apikey: $ANON_KEY" \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=minimal" \
  -d '{"name":"Jane Doe","email":"jane@example.com","firm_id":null,"title":null}'
```

If your project added extra columns not listed above, add those keys to **every** bulk row too (or extend `CONTACT_KEYS` in `contactInsert.ts`).
