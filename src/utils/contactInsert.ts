/**
 * PostgREST bulk insert: every row in the array must have the *same* keys.
 * If one row has { name, email } and another { name, title }, you get:
 * "Bad request - All object keys must match"
 *
 * Use normalizeContactsForBulkInsert() before .insert() when rows may differ.
 */

/** DB columns for public.contacts (optional fields may be null). */
const CONTACT_KEYS = [
	'firm_id',
	'firm_name',
	'name',
	'title',
	'email',
	'linkedin',
	'email_verification_status',
	'role_category',
	'avatar_url',
	'person_id',
	'first_name',
	'last_name',
	'seniority',
	'functional',
	'personal_email',
	'phone_numbers',
	'city',
	'state',
	'organization_name',
	'organization_website',
	'organization_linkedin_url',
	'organization_founded_year',
	'organization_industry',
	'organization_size',
	'organization_description',
	'organization_specialities',
] as const

export type ContactInsertKey = (typeof CONTACT_KEYS)[number]

export type LooseContactRow = Partial<Record<ContactInsertKey | string, unknown>>

/**
 * Returns rows with identical keys so Supabase / PostgREST bulk insert succeeds.
 * Empty/missing `name` becomes `Unnamed contact` (matches DB default after migration).
 */
export function normalizeContactsForBulkInsert(rows: LooseContactRow[]): Record<string, unknown>[] {
	const defaultName = 'Unnamed contact'
	return rows.map((row) => {
		const raw = row.name
		const name =
			raw === undefined || raw === null || String(raw).trim() === ''
				? defaultName
				: String(raw)
		const out: Record<string, unknown> = {}
		for (const key of CONTACT_KEYS) {
			if (key === 'name') {
				out.name = name
				continue
			}
			const v = row[key]
			out[key] = v === undefined ? null : v
		}
		return out
	})
}
