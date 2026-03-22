import { supabase } from '../utils/supabase'

export interface ExportFirmsParams {
	entity: 'firms' | 'contacts'
	filters?: Record<string, unknown>
}

export interface ExportFirmsResult {
	success: boolean
	message?: string
}

export async function exportFirms(params: ExportFirmsParams): Promise<ExportFirmsResult> {
	const { data, error } = await supabase.functions.invoke('export-firms', {
		body: params,
	})
	if (error) throw error
	return data as ExportFirmsResult
}

export interface HealthResult {
	status: string
	timestamp: string
}

export async function healthCheck(): Promise<HealthResult> {
	const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
	if (!supabaseUrl || supabaseUrl.includes('placeholder')) {
		return { status: 'ok', timestamp: new Date().toISOString() }
	}
	const { data, error } = await supabase.functions.invoke('health')
	if (error) throw error
	return data as HealthResult
}
