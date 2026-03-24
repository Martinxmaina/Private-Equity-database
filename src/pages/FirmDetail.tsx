import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Globe, MapPin, Mail, Phone, ExternalLink, Building2, 
  ChevronRight, Loader2, Users, Save, StickyNote, Activity as ActivityIcon, Target, Verified, Clock,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { getFirmDetail } from '../api';
import { supabase } from '../utils/supabase';
import { TEMP_CONTACTS, TEMP_FIRMS } from '../utils/mockData';
import type { Firm, Contact } from '../types/database';
import ContactModal from '../components/ContactModal';
import clsx from 'clsx';

function StatCard({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="surface-low rounded-2xl p-4 flex flex-col gap-1">
      <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest">{label}</p>
      <p style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-xl font-bold text-[#131b2e]">{value || '—'}</p>
    </div>
  );
}

function DataCell({ label, value }: { label: string; value?: string | null }) {
  const display = value === null || value === undefined || value === '' || value === 'N/A' ? '—' : value;
  return (
    <div className="py-2.5">
      <p className="text-[10px] font-bold text-[#474747] uppercase tracking-wider">{label}</p>
      <p className="text-sm text-[#131b2e] mt-0.5 break-words font-medium">{display}</p>
    </div>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: typeof Building2; children: React.ReactNode }) {
  return (
    <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="flex items-center gap-2 text-base font-bold text-[#131b2e] mb-4">
      <Icon size={16} className="text-[#474747]" />
      {children}
    </h3>
  );
}

function VerificationBadge({ status }: { status?: string | null }) {
  const norm = (status || '').toLowerCase();
  
  if (norm === 'good' || norm === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#059669] bg-[#ecfdf5] px-1.5 py-0.5 rounded-md leading-none border border-[#059669]/20 font-sans">
        <Verified size={9} /> Verified
      </span>
    );
  }
  if (norm === 'invalid') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#dc2626] bg-[#fef2f2] px-1.5 py-0.5 rounded-md leading-none border border-[#dc2626]/20 font-sans">
        Invalid
      </span>
    );
  }
  if (norm === 'catch_all' || norm === 'risky') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#b45309] bg-[#fffbeb] px-1.5 py-0.5 rounded-md leading-none border border-[#b45309]/20 font-sans">
        Risky
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#d97706] bg-[#fffbeb] px-1.5 py-0.5 rounded-md leading-none border border-[#d97706]/20 font-sans">
      <Clock size={9} /> Pending
    </span>
  );
}

/** Firm-level enrichment pipeline state — color: good green, bad red, risky yellow. */
function EnrichmentStateBadge({ state }: { state?: string | null }) {
  const raw = state?.trim() ?? '';
  if (!raw) {
    return <span className="text-xs font-semibold text-[#474747]">—</span>;
  }
  const norm = raw.toLowerCase();
  const bad =
    norm.includes('bad') ||
    norm.includes('invalid') ||
    norm.includes('fail') ||
    norm.includes('error');
  const risky =
    norm.includes('risky') ||
    norm.includes('catch_all') ||
    norm.includes('catch-all') ||
    norm.includes('warning');
  const good =
    norm.includes('good') ||
    norm.includes('complete') ||
    norm.includes('success') ||
    norm.includes('verified') ||
    norm === 'ok' ||
    norm.includes('done');
  let cls =
    'text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-md leading-none border font-sans';
  if (bad) {
    cls +=
      ' text-[#dc2626] bg-[#fef2f2] border-[#dc2626]/20';
  } else if (risky) {
    cls +=
      ' text-[#b45309] bg-[#fffbeb] border-[#b45309]/25';
  } else if (good) {
    cls +=
      ' text-[#059669] bg-[#ecfdf5] border-[#059669]/20';
  } else {
    cls +=
      ' text-[#474747] bg-[#f4f4f5] border-[#c6c6c6]/40';
  }
  return <span className={cls}>{raw}</span>;
}

export default function FirmDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [firm, setFirm] = useState<Firm | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'people' | 'notes'>('overview');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [primarySaving, setPrimarySaving] = useState(false);

  const deleteContactById = async (contact: Contact) => {
    if (!window.confirm(`Delete ${contact.name || 'this contact'}? This cannot be undone.`)) return;
    const prev = contacts;
    setContacts(cur => cur.filter(c => c.id !== contact.id));
    setSelectedContact(cur => (cur?.id === contact.id ? null : cur));
    try {
      const { error } = await supabase.from('contacts').delete().eq('id', contact.id);
      if (error) throw error;
      toast.success('Contact deleted');
      if (id) await fetchFirm(id);
    } catch {
      setContacts(prev);
      toast.error('Could not delete contact');
    }
  };

  const applyPrimaryContact = async (contact: Contact | null) => {
    if (!firm || !id) return;
    if (contact && contact.firm_id !== id) {
      toast.error('This person must belong to this firm');
      return;
    }
    setPrimarySaving(true);
    const patch = contact
      ? {
          primary_contact_id: contact.id,
          primary_contact: contact.name,
          primary_contact_title: contact.title ?? null,
          primary_contact_email: contact.email ?? null,
          primary_contact_phone:
            contact.phone_numbers && contact.phone_numbers !== 'N/A'
              ? contact.phone_numbers
              : null,
        }
      : {
          primary_contact_id: null as string | null,
          primary_contact: null as string | null,
          primary_contact_title: null as string | null,
          primary_contact_email: null as string | null,
          primary_contact_phone: null as string | null,
        };
    try {
      const { error } = await supabase.from('firms').update(patch).eq('id', id);
      if (error) throw error;
      setFirm(prev => (prev ? { ...prev, ...patch } : null));
      toast.success(contact ? 'Primary contact saved' : 'Primary contact cleared');
    } catch (e) {
      console.error(e);
      toast.error('Could not update primary contact');
    } finally {
      setPrimarySaving(false);
    }
  };

  const fetchFirm = useCallback(async (firmId: string) => {
    try {
      const { firm: f, contacts: c } = await getFirmDetail(firmId);
      setFirm(f ?? null);
      setContacts(c ?? []);
      setNotesDraft(f?.internal_notes ?? '');
    } catch (err) {
      console.error('Error fetching firm:', err);
      const fallbackFirm = TEMP_FIRMS.find(f => f.id === firmId) ?? null;
      setFirm(fallbackFirm);
      setContacts(fallbackFirm ? TEMP_CONTACTS.filter(c => c.firm_id === firmId) : []);
      setNotesDraft(fallbackFirm?.internal_notes ?? '');
    } finally {
      setLoading(false);
    }
  }, []);

	useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchFirm(id);
  }, [id, fetchFirm]);

  const saveNotes = async () => {
    if (!firm || !id) return;
    setSavingNotes(true);
    try {
      const { error } = await supabase.from('firms').update({ internal_notes: notesDraft }).eq('id', id);
      if (error) throw error;
      setFirm(prev => (prev ? { ...prev, internal_notes: notesDraft } : null));

      // Log activity
      await supabase.from('activity_logs').insert({
        actor_name: 'User',
        action_type: 'update',
        entity_type: 'firm_notes',
        entity_name: firm.name,
        description: `Updated internal notes on ${firm.name}`,
      });

      toast.success('Notes saved successfully');
    } catch (e) {
      console.error(e);
      toast.error('Could not save notes. Check DB permissions.');
		} finally {
      setSavingNotes(false);
		}
  };

  const contactsForGrouping = useMemo(() => {
    const pid = firm?.primary_contact_id;
    if (!pid) return contacts;
    return contacts.filter(c => c.id !== pid);
  }, [contacts, firm?.primary_contact_id]);

  const primaryPerson = useMemo(() => {
    if (!firm) return { kind: 'none' as const };
    const linked = firm.primary_contact_id
      ? contacts.find(c => c.id === firm.primary_contact_id)
      : undefined;
    if (linked) return { kind: 'linked' as const, contact: linked };
    if (firm.primary_contact) {
      return { kind: 'legacy' as const };
    }
    return { kind: 'none' as const };
  }, [firm, contacts]);

  const groupedContacts = useMemo(() => {
    const groups: { label: string; contacts: Contact[] }[] = [
      { label: 'Executive & Partner', contacts: [] },
      { label: 'Managing Director', contacts: [] },
      { label: 'Principal & Director', contacts: [] },
      { label: 'Vice President', contacts: [] },
      { label: 'Associate & Analyst', contacts: [] },
      { label: 'Other', contacts: [] },
    ];

    contactsForGrouping.forEach(c => {
      const raw = (c.seniority || c.title || '').toLowerCase();
      if (raw.includes('partner') || raw.includes('c-level') || raw.includes('chief') || raw.includes('founder') || raw.includes('executive')) {
        groups[0].contacts.push(c);
      } else if (raw.includes('managing director') || raw.includes('md')) {
        groups[1].contacts.push(c);
      } else if (raw.includes('director') || raw.includes('principal')) {
        groups[2].contacts.push(c);
      } else if (raw.includes('vp') || raw.includes('vice president')) {
        groups[3].contacts.push(c);
      } else if (raw.includes('associate') || raw.includes('analyst')) {
        groups[4].contacts.push(c);
      } else {
        groups[5].contacts.push(c);
      }
    });

    return groups.filter(g => g.contacts.length > 0);
  }, [contactsForGrouping]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-[3px] border-[#e2e7ff] border-t-[#000000] rounded-full animate-spin" />
          <p className="text-[#474747] text-sm tracking-widest uppercase">Loading profile…</p>
        </div>
      </div>
    );
  }

  if (!firm) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-xl font-bold text-[#131b2e] mb-2">Firm not found</p>
          <button onClick={() => navigate('/firms')} className="text-sm font-bold text-[#474747] hover:text-[#131b2e] underline underline-offset-[3px] spring-transition">
            ← Back to Firms
          </button>
        </div>
      </div>
    );
  }

  const aum = firm.aum ? `$${firm.aum}M` : null;
  const hqLine = [firm.city, firm.state, firm.hq_country].filter(Boolean).join(', ') || null;

  return (
    <div className="flex flex-col gap-8 pb-16 fade-up">
      
      {/* ── Breadcrumbs ─────────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-sm text-[#474747] font-medium">
        <button onClick={() => navigate('/firms')} className="hover:text-[#131b2e] flex items-center gap-1 spring-transition">
          <ArrowLeft size={14} /> Firms
        </button>
        <ChevronRight size={13} className="opacity-40" />
        <span className="text-[#131b2e] truncate">{firm.name}</span>
      </div>

      {/* ── Hero Profile ────────────────────────────────────────── */}
      <div className="surface-lowest rounded-[2rem] p-8 md:p-10" style={{ backgroundColor: '#ffffff' }}>
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div
              className={clsx('w-20 h-20 rounded-[1.25rem] flex items-center justify-center font-bold text-2xl shrink-0', firm.color || 'surface-high text-[#131b2e]')}
            >
              {firm.symbol || firm.name.charAt(0)}
            </div>
            <div>
              <h1 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }} className="text-4xl md:text-5xl font-bold text-[#131b2e] leading-tight mb-2">
                {firm.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#474747]">
                {hqLine && (
                  <span className="flex items-center gap-1.5 font-medium px-3 py-1 rounded-full surface-low">
                    <MapPin size={13} /> {hqLine}
                  </span>
                )}
                {firm.primary_investor_type && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold text-[#131b2e] uppercase tracking-wider surface-high">
                    {firm.primary_investor_type}
                  </span>
                )}
                {firm.industry_focus && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold text-[#131b2e] uppercase tracking-wider surface-high">
                    {firm.industry_focus}
                  </span>
                )}
                {firm.investor_status && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold text-[#e2e2e2] bg-[#000000] uppercase tracking-wider">
                    {firm.investor_status.replace('Actively Seeking New Investments', 'Active')}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {firm.website && firm.website !== 'N/A' && (
              <a 
                href={`https://${firm.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold surface-high hover:surface-container-high text-[#131b2e] spring-transition active:scale-95"
              >
                <Globe size={14} /> Website
              </a>
            )}
            {firm.company_url && (
              <a 
                href={firm.company_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#000000] text-[#e2e2e2] hover:opacity-90 spring-transition active:scale-95"
              >
                <ExternalLink size={14} /> Pitchbook profile
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-10">
          <StatCard label="AUM" value={aum} />
          <StatCard label="Total investments" value={firm.total_investments} />
          <StatCard label="Active portfolio" value={firm.total_active_portfolio} />
          <StatCard label="Total exits" value={firm.total_exits} />
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-2">
        {(['overview', 'people', 'notes'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              'px-6 py-2.5 rounded-full text-sm font-bold capitalize spring-transition',
              activeTab === tab
                ? 'surface-lowest text-[#131b2e] shadow-sm'
                : 'text-[#474747] hover:text-[#131b2e]'
            )}
            style={activeTab === tab ? { backgroundColor: '#ffffff' } : {}}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Content Area ────────────────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Main Left Column */}
        <div className="lg:col-span-2 space-y-6">
          
          {activeTab === 'overview' && (
            <>
              {firm.description && (
                <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
                  <SectionTitle icon={Building2}>Description</SectionTitle>
                  <p className="text-sm text-[#474747] leading-relaxed whitespace-pre-wrap">{firm.description}</p>
                </section>
              )}

              <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
                <SectionTitle icon={Target}>Investment preferences</SectionTitle>
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
                  <DataCell label="Preferred geography" value={firm.preferred_geography} />
                  <DataCell label="Preferred industry" value={firm.preferred_industry} />
                  <DataCell label="Preferred verticals" value={firm.preferred_verticals} />
                  <DataCell label="Preferred investment types" value={firm.preferred_investment_types} />
                </div>
              </section>

              <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
                <SectionTitle icon={ActivityIcon}>Firm snapshot</SectionTitle>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
                  <DataCell label="Stage focus" value={firm.stage} />
                  <DataCell label="Check size" value={firm.check_size} />
                  <DataCell label="Primary investor type" value={firm.primary_investor_type} />
                  <DataCell label="Other investor types" value={firm.other_investor_types} />
                  <DataCell label="Status" value={firm.status} />
                  <DataCell label="Investment professionals" value={firm.investment_professionals} />
                </div>
              </section>
            </>
          )}

          {activeTab === 'people' && (
            <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
              <div className="flex items-center justify-between mb-8">
                <SectionTitle icon={Users}>People</SectionTitle>
                <span className="text-[10px] font-bold text-[#474747] uppercase tracking-widest px-3 py-1 surface-low rounded-full">
                  {contacts.length} on record
                </span>
              </div>

              <div className="space-y-4">
                {primaryPerson.kind === 'linked' && (
                  <div className="surface-low rounded-2xl p-5 border border-[#c6c6c6]/20">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <p className="text-[9px] font-bold text-[#474747] uppercase tracking-widest flex items-center gap-2">
                        <Star size={12} className="text-[#b45309]" fill="currentColor" /> Primary contact
                      </p>
                      <button
                        type="button"
                        disabled={primarySaving}
                        onClick={() => void applyPrimaryContact(null)}
                        className="text-[10px] font-bold uppercase tracking-wider text-[#474747] hover:text-[#dc2626] spring-transition disabled:opacity-40"
                      >
                        Clear primary
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setSelectedContact(primaryPerson.contact)}
                        className="flex items-center gap-4 text-left spring-transition rounded-xl hover:opacity-90"
                      >
                        <div className="w-12 h-12 rounded-[0.8rem] primary-gradient text-[#e2e2e2] flex items-center justify-center font-bold text-lg shrink-0">
                          {primaryPerson.contact.first_name?.charAt(0) || primaryPerson.contact.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-[#131b2e] text-[15px]">{primaryPerson.contact.name}</p>
                          {primaryPerson.contact.title && (
                            <p className="text-xs text-[#474747] font-medium">{primaryPerson.contact.title}</p>
                          )}
                        </div>
                      </button>
                      <div className="flex flex-col gap-3 sm:items-end">
                        <div className="flex flex-wrap items-center gap-2 justify-end">
                          <span className="text-[10px] font-bold text-[#474747] uppercase tracking-wider">Email validity</span>
                          <VerificationBadge status={primaryPerson.contact.email_verification_status} />
                        </div>
                        {primaryPerson.contact.email && (
                          <a
                            href={`mailto:${primaryPerson.contact.email}`}
                            className="flex items-center gap-2 text-sm text-[#474747] hover:text-[#131b2e] font-medium spring-transition"
                          >
                            <Mail size={13} /> {primaryPerson.contact.email}
                          </a>
                        )}
                        {primaryPerson.contact.phone_numbers && primaryPerson.contact.phone_numbers !== 'N/A' && (
                          <a
                            href={`tel:${primaryPerson.contact.phone_numbers}`}
                            className="flex items-center gap-2 text-sm text-[#474747] hover:text-[#131b2e] font-medium spring-transition"
                          >
                            <Phone size={13} /> {primaryPerson.contact.phone_numbers}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {primaryPerson.kind === 'legacy' && firm.primary_contact && (
                  <div className="surface-low rounded-2xl p-5 border border-[#c6c6c6]/20">
                    <p className="text-[9px] font-bold text-[#474747] uppercase tracking-widest mb-3">Primary contact (from firm record)</p>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="text-[10px] font-bold text-[#474747] uppercase tracking-wider">Enrichment state</span>
                      <EnrichmentStateBadge state={firm.enrichment_state} />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-[0.8rem] primary-gradient text-[#e2e2e2] flex items-center justify-center font-bold text-lg shrink-0">
                          {firm.primary_contact.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-[#131b2e] text-[15px]">{firm.primary_contact}</p>
                          {firm.primary_contact_title && (
                            <p className="text-xs text-[#474747] font-medium">{firm.primary_contact_title}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 sm:items-end">
                        {firm.primary_contact_email && firm.primary_contact_email !== 'N/A' && (
                          <a
                            href={`mailto:${firm.primary_contact_email}`}
                            className="flex items-center gap-2 text-sm text-[#474747] hover:text-[#131b2e] font-medium spring-transition"
                          >
                            <Mail size={13} /> {firm.primary_contact_email}
                          </a>
                        )}
                        {firm.primary_contact_phone && firm.primary_contact_phone !== 'N/A' && (
                          <a
                            href={`tel:${firm.primary_contact_phone}`}
                            className="flex items-center gap-2 text-sm text-[#474747] hover:text-[#131b2e] font-medium spring-transition"
                          >
                            <Phone size={13} /> {firm.primary_contact_phone}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {primaryPerson.kind === 'none' && contacts.length > 0 && (
                  <p className="text-sm text-[#474747] font-medium px-1">
                    Choose <span className="font-bold text-[#131b2e]">Set as primary</span> on a team member to track email validity here.
                  </p>
                )}

                {/* Other Contacts Grouped */}
                {groupedContacts.map(group => (
                  <div key={group.label} className="mt-8">
                    <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-3 border-b border-[#c6c6c6]/20 pb-2">
                      {group.label} <span className="opacity-50 ml-1">({group.contacts.length})</span>
                    </p>
                    <div className="grid md:grid-cols-2 gap-4">
                      {group.contacts.map(c => (
                        <div
                          key={c.id}
                          className="surface-low rounded-2xl p-4 flex flex-col gap-3 hover:surface-high spring-transition group border border-transparent hover:border-[#c6c6c6]/25"
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedContact(c)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedContact(c);
                              }
                            }}
                            className="flex gap-3 text-left w-full cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-xl surface-high text-[#131b2e] flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-[#e2e7ff] spring-transition">
                              {c.first_name?.charAt(0) || c.name.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-bold text-[#131b2e] text-sm truncate leading-none">{c.name}</p>
                                <VerificationBadge status={c.email_verification_status} />
                              </div>
                              {c.title && <p className="text-[11px] text-[#474747] font-medium truncate leading-none mt-0.5">{c.title}</p>}
                            </div>
                          </div>
                          {c.email && (
                            <a
                              href={`mailto:${c.email}`}
                              className="text-xs text-[#474747] hover:text-[#131b2e] underline-offset-2 hover:underline truncate"
                            >
                              {c.email}
                            </a>
                          )}
                          {c.phone_numbers && c.phone_numbers !== 'N/A' && (
                            <a
                              href={`tel:${c.phone_numbers}`}
                              className="text-xs text-[#474747] hover:text-[#131b2e] underline-offset-2 hover:underline truncate flex items-center gap-1"
                            >
                              <Phone size={10} /> {c.phone_numbers}
                            </a>
                          )}
                          {c.linkedin && (
                            <a
                              href={c.linkedin}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[#474747] hover:text-[#131b2e] underline-offset-2 hover:underline truncate flex items-center gap-1"
                            >
                              <ExternalLink size={10} /> LinkedIn
                            </a>
                          )}
                          <div className="flex justify-end pt-1 border-t border-[#c6c6c6]/15">
                            <button
                              type="button"
                              disabled={primarySaving}
                              onClick={() => void applyPrimaryContact(c)}
                              className="text-[10px] font-bold uppercase tracking-wider text-[#131b2e] px-3 py-1.5 rounded-full surface-high hover:bg-[#e2e7ff] spring-transition disabled:opacity-40"
                            >
                              Set as primary
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {!firm.primary_contact &&
                  !firm.primary_contact_id &&
                  contacts.length === 0 && (
                  <div className="py-12 text-center text-[#474747]">
                    <Users size={32} className="mx-auto mb-3 opacity-20" />
                    <p className="font-medium text-sm">No team members on record.</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {activeTab === 'notes' && (
            <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
              <div className="flex items-center justify-between mb-6">
                <SectionTitle icon={StickyNote}>CRM notes</SectionTitle>
                {firm.internal_notes && (
                  <span className="text-[10px] font-bold text-[#474747] uppercase tracking-widest px-3 py-1 surface-low rounded-full flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-[#131b2e] rounded-full" /> Saved
                  </span>
                )}
              </div>
              
              {firm.internal_notes && (
                <div className="mb-8 p-5 rounded-2xl surface-low whitespace-pre-wrap text-sm text-[#131b2e] border-l-2 border-[#131b2e]">
                  {firm.internal_notes}
                </div>
              )}

              <p className="text-xs text-[#474747] font-medium mb-3">Update private notes (log calls, next steps, context)</p>
              <textarea
                value={notesDraft}
                onChange={e => setNotesDraft(e.target.value)}
                placeholder="e.g. Called 3/15 — follow up Q2. Met partner at event…"
                className="w-full text-sm input-tonal rounded-2xl px-5 py-4 min-h-[160px] resize-y"
              />
              <button
                type="button"
                onClick={saveNotes}
                disabled={savingNotes}
                className="mt-4 flex items-center justify-center gap-2 px-6 py-3 rounded-full primary-gradient text-[#e2e2e2] text-sm font-semibold hover:opacity-90 spring-transition disabled:opacity-50"
              >
                {savingNotes ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {firm.internal_notes ? 'Update notes' : 'Save notes'}
              </button>
            </section>
          )}

        </div>

        {/* Right Sidebar — Quick Info */}
        <div className="space-y-6">
          <div className="surface-lowest rounded-3xl p-6" style={{ backgroundColor: '#ffffff' }}>
            <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-4">Location</p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-[#131b2e] font-medium">
                <div className="w-8 h-8 rounded-lg surface-high flex items-center justify-center text-[#474747] shrink-0"><MapPin size={14} /></div>
                City: <span className="text-[#474747] font-normal">{firm.city || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#131b2e] font-medium">
                <div className="w-8 h-8 rounded-lg surface-high flex items-center justify-center text-[#474747] shrink-0"><MapPin size={14} /></div>
                State: <span className="text-[#474747] font-normal">{firm.state || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#131b2e] font-medium">
                <div className="w-8 h-8 rounded-lg surface-high flex items-center justify-center text-[#474747] shrink-0"><Globe size={14} /></div>
                Country: <span className="text-[#474747] font-normal">{firm.country || '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <ContactModal
        contact={selectedContact}
        onClose={() => setSelectedContact(null)}
        onRequestDelete={(c) => void deleteContactById(c)}
      />
    </div>
  );
}
