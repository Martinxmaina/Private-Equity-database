/** Escape one CSV field */
function csvCell(value: unknown): string {
	if (value === null || value === undefined) return ''
	const s = String(value)
	if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
	return s
}

/** Collect column keys from all rows (stable order: first row keys, then any extras). */
function columnKeys(rows: Record<string, unknown>[]): string[] {
	if (rows.length === 0) return []
	const seen = new Set<string>()
	const order: string[] = []
	for (const key of Object.keys(rows[0])) {
		if (!seen.has(key)) {
			seen.add(key)
			order.push(key)
		}
	}
	for (const row of rows) {
		for (const key of Object.keys(row)) {
			if (!seen.has(key)) {
				seen.add(key)
				order.push(key)
			}
		}
	}
	return order
}

/**
 * Download tabular objects as a CSV file in the browser.
 */
export function downloadObjectsAsCsv(
	rows: Record<string, unknown>[],
	filename: string,
): void {
	if (rows.length === 0) return
	const keys = columnKeys(rows)
	const header = keys.map(csvCell).join(',')
	const lines = rows.map(row =>
		keys.map(k => csvCell(row[k])).join(','),
	)
	const csv = [header, ...lines].join('\r\n')
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = filename
	a.click()
	URL.revokeObjectURL(url)
}
