export interface Firm {
  id: string;
  name: string;
  website?: string | null;
  company_url?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  hq_country?: string | null;
  hq_global_region?: string | null;
  hq_sub_region?: string | null;
  aum?: string | null;
  stage?: string | null;
  industry_focus?: string | null;
  check_size?: string | null;
  status?: string | null;
  enrichment_state?: string | null;
  symbol?: string | null;
  color?: string | null;
  /** Linked people row for primary; email validity uses this contact when set */
  primary_contact_id?: string | null;
  // Contact (denormalized; may be synced from primary_contact_id)
  primary_contact?: string | null;
  primary_contact_title?: string | null;
  primary_contact_email?: string | null;
  primary_contact_phone?: string | null;
  // Investor type
  primary_investor_type?: string | null;
  other_investor_types?: string | null;
  investor_status?: string | null;
  // Portfolio stats
  total_investments?: string | null;
  total_active_portfolio?: string | null;
  total_exits?: string | null;
  investment_professionals?: string | null;
  // Preferences
  description?: string | null;
  preferred_industry?: string | null;
  preferred_verticals?: string | null;
  preferred_geography?: string | null;
  preferred_investment_types?: string | null;
  /** User-entered CRM notes (saved to DB when column exists) */
  internal_notes?: string | null;
  created_at?: string | null;
}

export interface Contact {
  id: string;
  // Identity
  person_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  name: string;
  title?: string | null;
  seniority?: string | null;
  functional?: string | null;
  // Contact info
  email?: string | null;
  personal_email?: string | null;
  phone_numbers?: string | null;
  linkedin?: string | null;
  // Location
  city?: string | null;
  state?: string | null;
  country?: string | null;
  // Firm link
  firm_id?: string | null;
  firm_name?: string | null;
  // Organization (enriched)
  organization_name?: string | null;
  organization_website?: string | null;
  organization_linkedin_url?: string | null;
  organization_founded_year?: string | null;
  organization_industry?: string | null;
  organization_size?: string | null;
  organization_description?: string | null;
  organization_specialities?: string | null;
  // Status
  email_verification_status?: string | null;
  role_category?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
}

export interface ActivityLog {
  id: string;
  actor_id?: string | null;
  actor_name: string;
  action_type: string;
  entity_type: string;
  entity_id?: string | null;
  entity_name?: string | null;
  description?: string | null;
  metadata?: any;
  created_at: string | null;
}
