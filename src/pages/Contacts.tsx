import { useState, useEffect, useMemo } from 'react';
import {
  Search, Plus, Download, Copy, Verified, Clock,
  Filter, Check, ArrowUpDown, ChevronDown, Linkedin, Mail, Users, Phone, Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import { exportFirms } from '../api';
import { TEMP_CONTACTS } from '../utils/mockData';
import type { Contact } from '../types/database';
import ContactModal from '../components/ContactModal';
import { downloadObjectsAsCsv } from '../utils/csvExport';
import clsx from 'clsx';

type SortConfig = { key: keyof Contact; direction: 'asc' | 'desc' } | null;

export default function Contacts() {
  const [contactsData, setContactsData] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [filters, setFilters] = useState<Partial<Contact>>({});
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  useEffect(() => {
    fetchContacts();
    if (!isRealtimeEnabled()) return;
    const channel = supabase.channel('contacts-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contacts' }, fetchContacts)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchContacts = async () => {
    try {
      const { data, error } = await supabase.from('contacts').select('*').order('name', { ascending: true });
      if (error) throw error;
      setContactsData(data || []);
    } catch {
      setContactsData(TEMP_CONTACTS);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: keyof Contact) => {
    setSortConfig(cur => {
      if (cur?.key === key) { if (cur.direction === 'asc') return { key, direction: 'desc' }; return null; }
      return { key, direction: 'asc' };
    });
  };

  const filteredContacts = useMemo(() => {
    let result = contactsData.filter(c => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (![c.name, c.email, c.title, c.organization_name, c.firm_name].join(' ').toLowerCase().includes(q)) return false;
      }
      for (const [key, value] of Object.entries(filters)) {
        if (!value) continue;
        const cur = c[key as keyof Contact];
        if (cur === null || cur === undefined) return false;
        if (typeof cur === 'string') { if (!cur.toLowerCase().includes((value as string).toLowerCase())) return false; }
        else if (cur != value) return false;
      }
      return true;
    });
    if (sortConfig) {
      result.sort((a, b) => {
        const av = (a[sortConfig.key] || '').toString().toLowerCase();
        const bv = (b[sortConfig.key] || '').toString().toLowerCase();
        if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1;
        if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [contactsData, searchQuery, filters, sortConfig]);

  const getUniques = (key: keyof Contact) => {
    const values = contactsData.flatMap(c => {
      const val = c[key];
      if (!val) return [];
      if (typeof val === 'string' && val.includes(',')) return val.split(',').map(s => s.trim());
      return [val.toString()];
    });
    return Array.from(new Set(values)).sort();
  };

  const updateFilter = (key: string, value: string) => setFilters(prev => ({ ...prev, [key]: value }));
  const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

  const serverExportEnabled = import.meta.env.VITE_ENABLE_SERVER_EXPORT === 'true';

  const handleExport = async () => {
    if (filteredContacts.length === 0) {
      toast.error('Nothing to export');
      return;
    }
    if (serverExportEnabled) {
      try {
        await exportFirms({ entity: 'contacts', filters });
        toast.success('Export triggered');
        return;
      } catch {
        toast.message('Server export failed; downloaded CSV instead.');
      }
    }
    downloadObjectsAsCsv(
      filteredContacts as unknown as Record<string, unknown>[],
      'contacts-export.csv',
    );
    toast.success('Downloaded CSV', {
      description: serverExportEnabled
        ? 'Visible rows saved (fallback after server error).'
        : 'Visible rows saved. Enable VITE_ENABLE_SERVER_EXPORT for n8n webhook.',
    });
  };

  const deleteContactById = async (contact: Contact) => {
    if (!window.confirm(`Delete ${contact.name || 'this contact'}? This cannot be undone.`)) return;
    const prev = contactsData;
    setContactsData(cur => cur.filter(c => c.id !== contact.id));
    setSelectedContact(cur => (cur?.id === contact.id ? null : cur));
    try {
      const { error } = await supabase.from('contacts').delete().eq('id', contact.id);
      if (error) throw error;
      toast.success('Contact deleted');
    } catch {
      setContactsData(prev);
      toast.error('Could not delete contact');
    }
  };

  const handleDeleteContact = (e: React.MouseEvent, contact: Contact) => {
    e.stopPropagation();
    void deleteContactById(contact);
  };

  const SortIcon = ({ column }: { column: keyof Contact }) => {
    if (sortConfig?.key !== column) return <ArrowUpDown size={12} className="ml-1.5 opacity-25" />;
    return sortConfig.direction === 'asc'
      ? <ChevronDown size={13} className="ml-1.5 text-[#131b2e] rotate-180" />
      : <ChevronDown size={13} className="ml-1.5 text-[#131b2e]" />;
  };

  const FilterGroup = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="space-y-2.5">
      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#474747]">{title}</p>
      {children}
    </div>
  );

  return (
    <div className="flex flex-col gap-6 h-full fade-up">
      {/* Header */}
      <div className="flex items-end justify-between shrink-0">
        <div>
          <p className="text-xs font-semibold text-[#474747] uppercase tracking-widest mb-2">Network</p>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-4xl font-bold text-[#131b2e]"
          >
            Contacts
          </h1>
          <p className="text-[#474747] mt-2 text-sm">Professional network enrichment and relationship manager.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <button className="flex items-center gap-2 surface-low text-[#131b2e] px-4 py-2.5 rounded-full font-semibold spring-transition hover:surface-high">
            <Plus size={15} /> Add contact
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 primary-gradient text-[#e2e2e2] px-4 py-2.5 rounded-full font-semibold spring-transition hover:opacity-90"
          >
            <Download size={15} /> Export
          </button>
        </div>
      </div>

      <div className="flex flex-1 gap-5 min-h-0">
        {/* ── Sidebar Filters (tonal background, no hard border) ── */}
        <aside className="w-64 shrink-0 flex flex-col gap-5 overflow-y-auto pb-6 scrollbar-hide surface-low rounded-3xl p-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#474747]" size={14} />
            <input
              type="text"
              placeholder="Search names, firms…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-tonal w-full pl-9 pr-3 py-2.5 text-sm rounded-2xl"
            />
          </div>

          <div className="space-y-5">
            <div className="flex items-center justify-between text-sm font-bold text-[#131b2e]">
              <span className="flex items-center gap-1.5"><Filter size={13} /> Filters</span>
              {Object.keys(filters).length > 0 && (
                <button onClick={() => setFilters({})} className="text-xs text-[#474747] font-medium hover:text-[#131b2e]">Reset</button>
              )}
            </div>

            <FilterGroup title="Role & authority">
              {(['seniority', 'functional', 'role_category'] as const).map(k => (
                <select key={k} value={filters[k] || ''} onChange={e => updateFilter(k, e.target.value)} className="select-tonal">
                  <option value="">Any {k.replace('_', ' ')}</option>
                  {getUniques(k).map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              ))}
            </FilterGroup>

            <FilterGroup title="Company info">
              {(['organization_name', 'organization_industry', 'organization_size'] as const).map(k => (
                <select key={k} value={filters[k] || ''} onChange={e => updateFilter(k, e.target.value)} className="select-tonal">
                  <option value="">Any</option>
                  {getUniques(k).map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              ))}
            </FilterGroup>

            <FilterGroup title="Location">
              {(['city', 'state', 'country'] as const).map(k => (
                <select key={k} value={filters[k] || ''} onChange={e => updateFilter(k, e.target.value)} className="select-tonal">
                  <option value="">Any {k}</option>
                  {getUniques(k).map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              ))}
            </FilterGroup>

            <FilterGroup title="Verification status">
              <div className="flex flex-col gap-1.5">
                {getUniques('email_verification_status').map(s => (
                  <label key={s} className="flex items-center gap-2.5 cursor-pointer group">
                    <div className={clsx(
                      'w-4 h-4 rounded border flex items-center justify-center spring-transition',
                      filters.email_verification_status === s
                        ? 'bg-[#000000] border-[#000000]'
                        : 'border-[rgba(198,198,198,0.5)] group-hover:border-[#474747]'
                    )}>
                      {filters.email_verification_status === s && <Check size={10} className="text-[#e2e2e2]" />}
                    </div>
                    <span className="text-sm text-[#474747] group-hover:text-[#131b2e] spring-transition">{s}</span>
                    <input type="radio" value={s} checked={filters.email_verification_status === s} onChange={e => updateFilter('email_verification_status', e.target.value)} className="hidden" />
                  </label>
                ))}
              </div>
            </FilterGroup>
          </div>
        </aside>

        {/* ── Data grid ─────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col surface-lowest rounded-3xl overflow-hidden min-w-0" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex-1 overflow-auto scrollbar-hide">
            <table className="w-full text-left border-collapse whitespace-nowrap text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="surface-low">
                  <th className="px-5 py-4 font-semibold text-[#474747] text-[10px] uppercase tracking-wider w-8 text-center">#</th>
                  <th className="px-3 py-4 font-semibold text-[#474747] text-[10px] uppercase tracking-wider text-center w-[52px]">Del</th>
                  <th className="px-5 py-4 font-semibold text-[#474747] text-[10px] uppercase tracking-wider min-w-[200px]">Email &amp; links</th>
                  <th className="px-5 py-4 font-semibold text-[#474747] cursor-pointer hover:text-[#131b2e] spring-transition select-none text-[10px] uppercase tracking-wider" onClick={() => handleSort('name')}>
                    <div className="flex items-center">Identity <SortIcon column="name" /></div>
                  </th>
                  <th className="px-5 py-4 font-semibold text-[#474747] cursor-pointer hover:text-[#131b2e] spring-transition select-none text-[10px] uppercase tracking-wider" onClick={() => handleSort('organization_name')}>
                    <div className="flex items-center">Organization <SortIcon column="organization_name" /></div>
                  </th>
                  <th className="px-5 py-4 font-semibold text-[#474747] cursor-pointer hover:text-[#131b2e] spring-transition select-none text-[10px] uppercase tracking-wider" onClick={() => handleSort('city')}>
                    <div className="flex items-center">Location <SortIcon column="city" /></div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 12 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-4 py-3 h-10 surface-low opacity-50" />
                    </tr>
                  ))
                ) : filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-20 text-center">
                      <div className="flex flex-col items-center text-[#474747]">
                        <Users size={32} className="opacity-20 mb-3" />
                        <p className="font-semibold text-[#131b2e]">No contacts matching filters</p>
                        <button onClick={() => setFilters({})} className="text-[#474747] text-xs mt-2 hover:text-[#131b2e] hover:underline">Clear all filters</button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredContacts.map((contact, i) => (
                    <tr 
                      key={contact.id} 
                      onClick={() => setSelectedContact(contact)}
                      className={clsx('spring-transition group border-b border-[rgba(198,198,198,0.15)] last:border-0 hover:surface-low cursor-pointer')}
                    >
                      <td className="px-5 py-4 text-center text-[#474747] font-mono text-[10px] align-top">{i + 1}</td>

                      <td className="px-2 py-4 align-top text-center">
                        <button
                          type="button"
                          title="Delete contact"
                          onClick={(e) => handleDeleteContact(e, contact)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#474747] hover:text-[#dc2626] hover:bg-[#fef2f2] spring-transition mx-auto"
                          aria-label={`Delete ${contact.name || 'contact'}`}
                        >
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      </td>

                      {/* Email & links */}
                      <td className="px-5 py-4 align-top">
                        <div className="flex flex-col gap-2">
                          {contact.email ? (
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(contact.email!); }} className="w-max max-w-[240px] px-3 py-1.5 text-[11px] font-mono font-medium surface-high text-[#131b2e] hover:bg-[#e2e7ff] rounded-lg spring-transition flex items-center gap-1.5 group/btn text-left">
                              <Mail size={12} className="shrink-0" /> <span className="truncate">Work: {contact.email}</span>
                              <Copy size={10} className="opacity-0 group-hover/btn:opacity-100 spring-transition shrink-0" />
                            </button>
                          ) : (
                            <span className="text-xs text-[#474747] italic">No work email</span>
                          )}

                          {contact.personal_email && contact.personal_email !== 'N/A' && (
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(contact.personal_email!); }} className="w-max max-w-[240px] px-3 py-1.5 text-[11px] font-mono font-medium surface-high text-[#131b2e] hover:bg-[#e2e7ff] rounded-lg spring-transition flex items-center gap-1.5 group/btn text-left">
                              <Mail size={12} className="shrink-0" /> <span className="truncate">Personal: {contact.personal_email}</span>
                              <Copy size={10} className="opacity-0 group-hover/btn:opacity-100 spring-transition shrink-0" />
                            </button>
                          )}

                          {contact.phone_numbers && contact.phone_numbers !== 'N/A' && (
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(contact.phone_numbers!); }} className="w-max max-w-[240px] px-3 py-1.5 text-[11px] font-mono font-medium surface-high text-[#131b2e] hover:bg-[#e2e7ff] rounded-lg spring-transition flex items-center gap-1.5 group/btn text-left">
                              <Phone size={12} className="shrink-0" /> <span className="truncate">{contact.phone_numbers}</span>
                              <Copy size={10} className="opacity-0 group-hover/btn:opacity-100 spring-transition shrink-0" />
                            </button>
                          )}

                          {contact.linkedin && (
                            <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="w-max px-3 py-1 text-[11px] font-bold surface-high text-[#131b2e] hover:bg-[#e2e7ff] rounded-lg spring-transition flex items-center gap-1.5 mt-0.5">
                              <Linkedin size={10} /> LinkedIn profile
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Identity Column */}
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl surface-low flex items-center justify-center font-bold text-[#131b2e] shrink-0 mt-0.5">
                            {contact.first_name?.charAt(0) || contact.name?.charAt(0) || '?'}
                          </div>
                          <div className="flex flex-col gap-1 text-sm">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-[#131b2e] leading-none">{contact.name}</span>
                              {contact.email_verification_status === 'Verified' || (contact.email_verification_status || '').toLowerCase() === 'good' ? (
                                <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#059669] bg-[#ecfdf5] px-1.5 py-0.5 rounded-md leading-none border border-[#059669]/20">
                                  <Verified size={9} /> Verified
                                </span>
                              ) : (contact.email_verification_status || '').toLowerCase() === 'invalid' ? (
                                <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#dc2626] bg-[#fef2f2] px-1.5 py-0.5 rounded-md leading-none border border-[#dc2626]/20">
                                  Invalid
                                </span>
                              ) : (contact.email_verification_status || '').toLowerCase() === 'catch_all' || (contact.email_verification_status || '').toLowerCase() === 'risky' ? (
                                <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#b45309] bg-[#fffbeb] px-1.5 py-0.5 rounded-md leading-none border border-[#b45309]/20">
                                  Risky
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#d97706] bg-[#fffbeb] px-1.5 py-0.5 rounded-md leading-none border border-[#d97706]/20">
                                  <Clock size={9} /> Pending
                                </span>
                              )}
                            </div>
                            <span className="text-[#474747] font-medium leading-none" title={contact.title || ''}>{contact.title || 'No Title'}</span>
                            <div className="flex gap-1.5 mt-1">
                               {contact.seniority && (
                                <span className="text-[9px] px-1.5 py-0.5 surface-high rounded-md text-[#131b2e] font-bold tracking-tight uppercase">
                                  {contact.seniority.split(',')[0]}
                                </span>
                              )}
                              {contact.functional?.split(',').slice(0, 1).map(f => (
                                <span key={f} className="text-[9px] px-1.5 py-0.5 surface-high rounded-md text-[#474747] uppercase tracking-tight">{f.trim()}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Organization Column */}
                      <td className="px-5 py-4 align-top">
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-bold text-[#131b2e] truncate max-w-[200px] leading-none">
                            {contact.organization_name || contact.firm_name || '—'}
                          </span>
                          <span className="text-xs text-[#474747] truncate max-w-[200px] italic leading-none">
                            {contact.organization_industry || 'No Industry'}
                          </span>
                          {contact.organization_size && (
                            <span className="text-[10px] text-[#474747] font-mono mt-1 leading-none border border-[rgba(198,198,198,0.3)] w-max px-1.5 py-0.5 rounded">
                              {contact.organization_size} emp.
                            </span>
                          )}
                          {contact.organization_founded_year && (
                            <span className="text-[10px] text-[#474747] font-mono mt-1 leading-none border border-[rgba(198,198,198,0.3)] w-max px-1.5 py-0.5 rounded">
                              Est. {contact.organization_founded_year}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Location Column */}
                      <td className="px-5 py-4 align-top">
                         <div className="flex flex-col gap-1">
                          <span className="text-xs font-bold text-[#131b2e] leading-none">{contact.city || '—'}</span>
                          <span className="text-xs text-[#474747] font-medium tracking-tight leading-none">{contact.state || contact.country || '—'}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 surface-low flex items-center justify-between text-[10px] font-bold text-[#474747] uppercase tracking-widest rounded-b-3xl">
            <p>Showing {filteredContacts.length} professionals</p>
            <div className="flex items-center gap-1">
              <button className="px-3 py-1.5 surface-lowest rounded-lg text-[#474747] cursor-not-allowed opacity-50">Previous</button>
              <button className="w-7 h-7 flex items-center justify-center primary-gradient text-[#e2e2e2] rounded-lg">1</button>
              <button className="px-3 py-1.5 surface-lowest rounded-lg text-[#131b2e] hover:surface-high spring-transition">Next</button>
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
