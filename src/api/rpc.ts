import { supabase } from '../utils/supabase'
import type { Firm, Contact, ActivityLog } from '../types/database'
import type { Json } from '../types/supabase'

export interface SearchFirmsParams {
	query?: string
	industry?: string
	country?: string
	stage?: string
	limit?: number
	offset?: number
}

export interface SearchFirmsResult {
	firms: Firm[]
	total: number
}

export interface SearchContactsParams {
	query?: string
	firm_id?: string
	role_category?: string
	limit?: number
	offset?: number
}

export interface SearchContactsResult {
	contacts: Contact[]
	total: number
}

export interface FirmDetailResult {
	firm: Firm | null
	contacts: Contact[]
	activity: ActivityLog[]
}

export interface LogActivityParams {
	action_type: string
	entity_type: string
	entity_id?: string
	entity_name?: string
	description?: string
	metadata?: Json
}

export async function searchFirms(params: SearchFirmsParams = {}): Promise<SearchFirmsResult> {
	const { data, error } = await supabase.rpc('search_firms', {
		p_query: params.query ?? null,
		p_industry: params.industry ?? null,
		p_country: params.country ?? null,
		p_stage: params.stage ?? null,
		p_limit: params.limit ?? 20,
		p_offset: params.offset ?? 0,
	})
	if (error) throw error
	const result = data as unknown as { firms: Firm[]; total: number }
	return {
		firms: result.firms ?? [],
		total: Number(result.total ?? 0),
	}
}

export async function searchContacts(params: SearchContactsParams = {}): Promise<SearchContactsResult> {
	const { data, error } = await supabase.rpc('search_contacts', {
		p_query: params.query ?? null,
		p_firm_id: params.firm_id ?? null,
		p_role_category: params.role_category ?? null,
		p_limit: params.limit ?? 20,
		p_offset: params.offset ?? 0,
	})
	if (error) throw error
	const result = data as unknown as { contacts: Contact[]; total: number }
	return {
		contacts: result.contacts ?? [],
		total: Number(result.total ?? 0),
	}
}

export async function getFirmDetail(firmId: string): Promise<FirmDetailResult> {
	const { data, error } = await supabase.rpc('get_firm_detail', { p_firm_id: firmId })
	if (error) throw error
	const result = data as unknown as FirmDetailResult
	return {
		firm: result.firm ?? null,
		contacts: result.contacts ?? [],
		activity: result.activity ?? [],
	}
}

export async function logActivity(params: LogActivityParams): Promise<void> {
	const { error } = await supabase.rpc('log_activity', {
		p_action_type: params.action_type,
		p_entity_type: params.entity_type,
		p_entity_id: params.entity_id ?? null,
		p_entity_name: params.entity_name ?? null,
		p_description: params.description ?? null,
		p_metadata: params.metadata ?? null,
	})
	if (error) throw error
}

export async function addToSavedList(listId: string, entityId: string): Promise<void> {
	const { error } = await supabase.rpc('add_to_saved_list', {
		p_list_id: listId,
		p_entity_id: entityId,
	})
	if (error) throw error
}

export async function removeFromSavedList(listId: string, entityId: string): Promise<void> {
	const { error } = await supabase.rpc('remove_from_saved_list', {
		p_list_id: listId,
		p_entity_id: entityId,
	})
	if (error) throw error
}

export interface ApiKeyInfo {
	id: string
	name: string
	key_prefix: string
	created_at: string | null
	last_used_at: string | null
}

export interface GenerateApiKeyResult {
	key: string
	key_prefix: string
	id: string
}

export async function generateApiKey(name: string): Promise<GenerateApiKeyResult> {
	const { data, error } = await supabase.rpc('generate_api_key', { p_name: name })
	if (error) throw error
	return data as unknown as GenerateApiKeyResult
}

export async function revokeApiKey(id: string): Promise<void> {
	const { error } = await supabase.rpc('revoke_api_key', { p_id: id })
	if (error) throw error
}

export async function listApiKeys(): Promise<ApiKeyInfo[]> {
	const { data, error } = await supabase.rpc('list_api_keys')
	if (error) throw error
	const arr = data as unknown as ApiKeyInfo[]
	return Array.isArray(arr) ? arr : []
}
