import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Download, Filter, ArrowUpDown, ChevronDown, BookmarkPlus } from 'lucide-react';
import { toast } from 'sonner';
import { exportFirms } from '../api';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import { downloadObjectsAsCsv } from '../utils/csvExport';
import { TEMP_FIRMS } from '../utils/mockData';
import type { Firm } from '../types/database';
import clsx from 'clsx';

type SortConfig = { key: keyof Firm; direction: 'asc' | 'desc' } | null;
type FirmFilters = Partial<Firm & { minExits: string; maxExits: string; minAum: string }>;
interface SavedListRow { id: string; name: string; entity_type: string; }

const COLUMNS: { key: keyof Firm; label: string; align?: 'right' | 'center' }[] = [
  { key: 'name',                   label: 'Firm' },
  { key: 'primary_investor_type',  label: 'Type' },
  { key: 'aum',                    label: 'AUM',         align: 'right' },
  { key: 'hq_country',             label: 'Country' },
  { key: 'hq_global_region',       label: 'Region' },
  { key: 'total_exits',            label: 'Exits',       align: 'center' },
  { key: 'total_investments',      label: 'Investments', align: 'center' },
  { key: 'total_active_portfolio', label: 'Portfolio',   align: 'center' },
  { key: 'investment_professionals',label: 'Team',       align: 'center' },
  { key: 'investor_status',        label: 'Status' },
  { key: 'stage',                  label: 'Stage' },
  { key: 'industry_focus',         label: 'Industry' },
];

export default function Firms() {
  const navigate = useNavigate();
  const [firmsData, setFirmsData] = useState<Firm[]>([]);
  const [savedLists, setSavedLists] = useState<SavedListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [rowListPick, setRowListPick] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<FirmFilters>({});

  useEffect(() => {
    fetchFirms(); fetchSavedLists();
    if (!isRealtimeEnabled()) return;
    const channel = supabase.channel('firms-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'firms' }, fetchFirms)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchSavedLists = async () => {
    try {
      const { data, error } = await supabase.from('saved_lists').select('id, name, entity_type').eq('entity_type', 'firms').order('created_at', { ascending: false });
      if (error) throw error;
      setSavedLists((data as SavedListRow[]) || []);
    } catch { setSavedLists([]); }
  };

  const fetchFirms = async () => {
    try {
      const { data, error } = await supabase.from('firms').select('*').order('name', { ascending: true });
      if (error) throw error;
      const list = data || [];
      setFirmsData(list.length > 0 ? list : TEMP_FIRMS);
    } catch { setFirmsData(TEMP_FIRMS); }
    finally { setLoading(false); }
  };

  const handleSort = (key: keyof Firm) => {
    setSortConfig(cur => {
      if (cur?.key === key) { if (cur.direction === 'asc') return { key, direction: 'desc' }; return null; }
      return { key, direction: 'asc' };
    });
  };

  const filteredFirms = useMemo(() => {
    let result = firmsData.filter(firm => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const s = [firm.name, firm.description, firm.primary_investor_type, firm.hq_country, firm.industry_focus].join(' ').toLowerCase();
        if (!s.includes(q)) return false;
      }
      for (const [key, value] of Object.entries(filters)) {
        if (!value) continue;
        if (key === 'minExits') { if (parseInt(firm.total_exits || '0', 10) < parseInt(value as string, 10)) return false; continue; }
        if (key === 'maxExits') { if (parseInt(firm.total_exits || '0', 10) > parseInt(value as string, 10)) return false; continue; }
        if (key === 'minAum') { if (parseFloat((firm.aum || '0').replace(/[^0-9.]/g, '')) < parseFloat(value as string)) return false; continue; }
        const fv = firm[key as keyof Firm];
        if (typeof fv === 'string') { if (!fv.toLowerCase().includes((value as string).toLowerCase())) return false; }
        else if (fv !== (value as unknown)) return false;
      }
      return true;
    });
    if (sortConfig) {
      result.sort((a, b) => {
        const av = a[sortConfig.key] || ''; const bv = b[sortConfig.key] || '';
        if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1;
        if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [firmsData, searchQuery, filters, sortConfig]);

  const getUniques = (key: keyof Firm) => Array.from(new Set(firmsData.map(f => f[key]).filter(Boolean))).sort() as string[];
  const updateFilter = (key: string, value: string) => setFilters(prev => ({ ...prev, [key]: value }));

  const serverExportEnabled = import.meta.env.VITE_ENABLE_SERVER_EXPORT === 'true';

  const handleExport = async () => {
    if (filteredFirms.length === 0) {
      toast.error('Nothing to export');
      return;
    }
    if (serverExportEnabled) {
      try {
        await exportFirms({ entity: 'firms', filters });
        toast.success('Export triggered');
        return;
      } catch {
        toast.message('Server export failed; downloaded CSV instead.');
      }
    }
    downloadObjectsAsCsv(
      filteredFirms as unknown as Record<string, unknown>[],
      'firms-export.csv',
    );
    toast.success('Downloaded CSV', {
      description: serverExportEnabled
        ? 'Visible rows saved (fallback after server error).'
        : 'Visible rows saved. Enable VITE_ENABLE_SERVER_EXPORT for n8n webhook.',
    });
  };

  const handleAddToList = async (e: React.MouseEvent, firmId: string) => {
    e.stopPropagation();
    const listId = rowListPick[firmId];
    if (!listId) { toast.error('Choose a saved list first'); return; }
    try {
      const { error } = await supabase.from('saved_list_items').insert({
        list_id: listId,
        entity_id: firmId,
      });
      if (error) {
        if (error.code === '23505') throw new Error('Already in list');
        throw error;
      }

      // Find the firm and list name for the activity log
      const firm = firmsData.find(f => f.id === firmId);
      const list = savedLists.find(l => l.id === listId);

      if (firm && list) {
        await supabase.from('activity_logs').insert({
          actor_name: 'User',
          action_type: 'add',
          entity_type: 'list_item',
          entity_name: firm.name,
          description: `Added ${firm.name} to list "${list.name}"`,
        });
      }

      toast.success('Added to list');
      setRowListPick(prev => ({ ...prev, [firmId]: '' }));
    } catch (e: any) {
      if (e.message === 'Already in list') {
        toast.error('Firm is already in this list');
      } else {
        console.error(e);
        toast.error('Could not add to list');
      }
    }
  };

  const industries = getUniques('industry_focus');
  const colCount = COLUMNS.length + 2;

  const SortIcon = ({ column }: { column: keyof Firm }) => {
    if (sortConfig?.key !== column) return <ArrowUpDown size={13} className="ml-1 opacity-30" />;
    return sortConfig.direction === 'asc'
      ? <ChevronDown size={13} className="ml-1 text-[#131b2e] rotate-180" />
      : <ChevronDown size={13} className="ml-1 text-[#131b2e]" />;
  };

  const cellValue = (firm: Firm, key: keyof Firm) => {
    const v = firm[key];
    if (key === 'aum') return firm.aum ? `$${firm.aum}M` : '—';
    if (key === 'investor_status' && v) {
      return (
        <span className="inline-flex rounded-lg surface-low px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#131b2e]">
          {String(v).replace('Actively Seeking New Investments', 'Active')}
        </span>
      );
    }
    if (v === null || v === undefined || v === '') return <span className="text-[#c6c6c6]">—</span>;
    return String(v);
  };

  return (
    <div className="flex flex-col gap-8 pb-10 fade-up">

      {/* ── Page header ─────────────────────────────────────────── */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#474747] uppercase tracking-widest">Directory</p>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-4xl font-bold text-[#131b2e]"
          >
            Firms
          </h1>
          <p className="text-base text-[#474747] leading-relaxed max-w-xl">
            Search, filter, and manage your firm universe.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 surface-low px-5 py-2.5 rounded-full text-sm font-semibold text-[#131b2e] spring-transition hover:surface-high"
          >
            <Plus size={16} /> Add firm
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 primary-gradient text-[#e2e2e2] px-5 py-2.5 rounded-full text-sm font-semibold spring-transition hover:opacity-90 hover:scale-[1.01] active:scale-[0.98]"
          >
            <Download size={16} /> Export
          </button>
        </div>
      </header>

      {/* ── Filter section — tonal bg, no border ─────────────────── */}
      <section className="surface-low rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-bold text-[#131b2e]">
            <Filter size={16} className="text-[#474747]" /> Filters
          </h2>
          {Object.keys(filters).length > 0 && (
            <button
              type="button"
              onClick={() => setFilters({})}
              className="text-sm font-semibold text-[#131b2e] hover:text-[#000000]"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#474747]" />
          <input
            type="search"
            placeholder="Search by name, industry, country…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input-tonal w-full py-3 pl-11 pr-4 text-sm rounded-2xl"
          />
        </div>

        {/* Dropdowns */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[
            { k: 'hq_global_region' as const, label: 'Region' },
            { k: 'state' as const, label: 'State' },
            { k: 'hq_country' as const, label: 'Country' },
            { k: 'primary_investor_type' as const, label: 'Investor type' },
            { k: 'investor_status' as const, label: 'Status' },
            { k: 'stage' as const, label: 'Stage' },
            { k: 'preferred_geography' as const, label: 'Pref. geography' },
          ].map(({ k, label }) => (
            <label key={k} className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#474747]">{label}</span>
              <select value={filters[k] || ''} onChange={e => updateFilter(k, e.target.value)} className="select-tonal">
                <option value="">All</option>
                {getUniques(k).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          ))}
        </div>

        <div className="grid gap-4 border-t border-[rgba(198,198,198,0.2)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5 lg:col-span-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#474747]">Industry focus</span>
            <select value={filters.industry_focus || ''} onChange={e => updateFilter('industry_focus', e.target.value)} className="select-tonal">
              <option value="">All industries</option>
              {industries.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#474747]">Min AUM (M)</span>
            <input type="number" placeholder="0" value={filters.minAum || ''} onChange={e => updateFilter('minAum', e.target.value)} className="input-tonal px-3 py-2 text-sm rounded-xl" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#474747]">Min exits</span>
              <input type="number" min={0} placeholder="0" value={filters.minExits || ''} onChange={e => updateFilter('minExits', e.target.value)} className="input-tonal px-3 py-2 text-sm rounded-xl" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#474747]">Max exits</span>
              <input type="number" min={0} placeholder="Any" value={filters.maxExits || ''} onChange={e => updateFilter('maxExits', e.target.value)} className="input-tonal px-3 py-2 text-sm rounded-xl" />
            </label>
          </div>
        </div>

        {savedLists.length === 0 && (
          <p className="surface-high px-4 py-3 text-sm text-[#131b2e] rounded-xl">
            <strong>Saved lists:</strong> create a firm list on{' '}
            <Link to="/lists" className="font-semibold underline underline-offset-2">Saved Lists</Link>{' '}
            to add firms from the table.
          </p>
        )}
      </section>

      {/* ── Table card ──────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl surface-lowest" style={{ backgroundColor: '#ffffff' }}>
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-[1100px] border-collapse text-left">
            <thead>
              <tr className="sticky top-0 z-20 surface-low">
                <th className="w-12 px-4 py-4 text-center text-[10px] font-bold uppercase tracking-wider text-[#474747]">#</th>
                {COLUMNS.map(col => (
                  <th
                    key={String(col.key)}
                    onClick={() => handleSort(col.key)}
                    className={clsx(
                      'cursor-pointer px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-[#474747] spring-transition hover:text-[#131b2e] hover:surface-high',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                    )}
                  >
                    <span className="inline-flex items-center">{col.label}<SortIcon column={col.key} /></span>
                  </th>
                ))}
                <th className="min-w-[200px] px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#474747]">List</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={colCount} className="px-4 py-5">
                      <div className="h-4 rounded-lg surface-low" />
                    </td>
                  </tr>
                ))
              ) : filteredFirms.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="px-6 py-20 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-[#474747]">
                      <Search className="size-10 opacity-20" />
                      <p className="text-lg font-semibold text-[#131b2e]">No firms match</p>
                      <p className="text-sm">Try adjusting filters or search.</p>
                      <button
                        type="button"
                        onClick={() => { setFilters({}); setSearchQuery(''); }}
                        className="mt-2 text-sm font-semibold text-[#131b2e] hover:underline"
                      >
                        Reset filters and search
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredFirms.map((firm, i) => (
                  <tr
                    key={firm.id}
                    onClick={() => navigate(`/firms/${firm.id}`)}
                    className={clsx('cursor-pointer spring-transition', i % 2 === 0 ? '' : 'surface-low', 'hover:surface-high')}
                  >
                    <td className="px-4 py-4 text-center font-mono text-xs text-[#474747]">{i + 1}</td>
                    {COLUMNS.map(col => (
                      <td
                        key={String(col.key)}
                        className={clsx(
                          'max-w-[200px] px-4 py-4 text-sm text-[#131b2e]',
                          col.align === 'right' && 'text-right font-mono tabular-nums',
                          col.align === 'center' && 'text-center font-mono tabular-nums',
                          col.key === 'name' && 'max-w-[240px]',
                        )}
                      >
                        {col.key === 'name' ? (
                          <div className="flex items-center gap-3">
                            <div className={clsx('flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold', firm.color || 'surface-high text-[#131b2e]')}>
                              {firm.symbol || firm.name.charAt(0)}
                            </div>
                            <span className="truncate font-semibold">{firm.name}</span>
                          </div>
                        ) : col.key === 'industry_focus' ? (
                          <span className="line-clamp-2 text-[#474747]">{cellValue(firm, col.key)}</span>
                        ) : cellValue(firm, col.key)}
                      </td>
                    ))}
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <select
                          value={rowListPick[firm.id] || ''}
                          onChange={e => setRowListPick(p => ({ ...p, [firm.id]: e.target.value }))}
                          className="select-tonal min-w-0 flex-1 text-xs"
                          disabled={savedLists.length === 0}
                        >
                          <option value="">Select list…</option>
                          {savedLists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={e => handleAddToList(e, firm.id)}
                          className="flex size-9 shrink-0 items-center justify-center rounded-xl primary-gradient text-[#e2e2e2] spring-transition hover:opacity-90 disabled:opacity-40"
                          title="Add to list"
                          disabled={savedLists.length === 0}
                        >
                          <BookmarkPlus size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 surface-low px-6 py-4 rounded-b-3xl">
          <p className="text-sm font-medium text-[#474747]">
            <span className="font-bold text-[#131b2e]">{filteredFirms.length}</span>{' '}
            firm{filteredFirms.length !== 1 ? 's' : ''} shown
            {firmsData.length !== filteredFirms.length && (
              <span className="text-[#474747]"> · {firmsData.length} total</span>
            )}
          </p>
        </footer>
      </div>
    </div>
  );
}
