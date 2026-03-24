import type { Contact, Firm } from '../types/database';

export const TEMP_FIRMS: Firm[] = [
  {
    id: '1',
    name: 'Sequoia Capital',
    industry_focus: 'Venture Capital',
    aum: '85000',
    city: 'Menlo Park',
    state: 'CA',
    hq_country: 'United States',
    hq_global_region: 'North America',
    primary_investor_type: 'Venture Capital',
    investor_status: 'Actively Seeking New Investments',
    stage: 'Growth',
    symbol: 'S',
    color: 'bg-orange-100 text-orange-700',
    total_exits: '450',
    total_investments: '1200',
    total_active_portfolio: '380',
    investment_professionals: '85',
    primary_contact_id: '1',
    primary_contact: 'Alex Rivers',
    primary_contact_title: 'Managing Director',
    primary_contact_email: 'alex.rivers@blackstone.com',
  },
  { id: '2', name: 'Accel', industry_focus: 'Venture Capital', aum: '18400', city: 'Palo Alto', state: 'CA', hq_country: 'United States', hq_global_region: 'North America', primary_investor_type: 'Venture Capital', investor_status: 'Actively Seeking New Investments', stage: 'Early', symbol: 'A', color: 'bg-blue-100 text-blue-700', total_exits: '320', total_investments: '890', total_active_portfolio: '210', investment_professionals: '45' },
  { id: '3', name: 'General Catalyst', industry_focus: 'Growth Equity', aum: '25000', city: 'San Francisco', state: 'CA', hq_country: 'United States', hq_global_region: 'North America', primary_investor_type: 'Growth Equity', investor_status: 'Actively Seeking New Investments', stage: 'Growth', symbol: 'GC', color: 'bg-emerald-100 text-emerald-700', total_exits: '180', total_investments: '420', total_active_portfolio: '95', investment_professionals: '62' },
  { id: '4', name: 'Insight Partners', industry_focus: 'Tech Focus', aum: '90000', city: 'New York', state: 'NY', hq_country: 'United States', hq_global_region: 'North America', primary_investor_type: 'Growth Equity', investor_status: 'Actively Seeking New Investments', stage: 'Growth', symbol: 'I', color: 'bg-rose-100 text-rose-700', total_exits: '520', total_investments: '680', total_active_portfolio: '310', investment_professionals: '120' },
  { id: '5', name: 'Andreessen Horowitz', industry_focus: 'Venture Capital', aum: '35000', city: 'Menlo Park', state: 'CA', hq_country: 'United States', hq_global_region: 'North America', primary_investor_type: 'Venture Capital', investor_status: 'Actively Seeking New Investments', stage: 'Early', symbol: 'a16z', color: 'bg-amber-100 text-amber-700', total_exits: '290', total_investments: '950', total_active_portfolio: '420', investment_professionals: '78' },
];

export const TEMP_CONTACTS: Contact[] = [
  { id: '1', name: 'Alex Rivers', email: 'alex.rivers@blackstone.com', firm_id: '1', firm_name: 'Sequoia Capital', title: 'Managing Director', email_verification_status: 'Verified', avatar_url: 'https://picsum.photos/seed/alex1/100/100' },
  { id: '2', name: 'Sarah Chen', email: 's.chen@accel.com', firm_id: '2', firm_name: 'Accel', title: 'VP, Investments', email_verification_status: 'Pending', avatar_url: 'https://picsum.photos/seed/sarah/100/100' },
  { id: '3', name: 'Jordan Smith', email: 'jsmith@generalcatalyst.com', firm_id: '3', firm_name: 'General Catalyst', title: 'Associate', email_verification_status: 'Verified', avatar_url: 'https://picsum.photos/seed/jordan/100/100' },
];
