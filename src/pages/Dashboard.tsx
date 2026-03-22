import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Area, AreaChart, Cell
} from 'recharts';
import clsx from 'clsx';
import {
  ComposableMap, Geographies, Geography
} from '@vnedyalk0v/react19-simple-maps';
import {
  TrendingUp, TrendingDown, Users, Building2, Globe,
  ArrowUpRight, Activity, Zap, Map as MapIcon, ChevronRight, Clock, X
} from 'lucide-react';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import { TEMP_CONTACTS, TEMP_FIRMS } from '../utils/mockData';
import type { Firm, Contact } from '../types/database';
import type { Topology } from 'topojson-specification';
import statesTopology from '../assets/states-10m.json';

interface ActivityLog {
  id: string;
  actor_name: string;
  action_type: string;
  entity_type: string;
  entity_name: string | null;
  description: string | null;
  created_at: string | null;
}

function timeAgo(dateStr: string | null) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [firms, setFirms] = useState<Firm[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapPopup, setMapPopup] = useState<{ name: string; firms: Firm[]; x: number; y: number } | null>(null);

  useEffect(() => {
    fetchData();
    if (!isRealtimeEnabled()) return;
    const firmCh = supabase.channel('db-firms').on('postgres_changes', { event: '*', schema: 'public', table: 'firms' }, fetchData).subscribe();
    const contactCh = supabase.channel('db-contacts').on('postgres_changes', { event: '*', schema: 'public', table: 'contacts' }, fetchData).subscribe();
    const actCh = supabase.channel('db-activity').on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, fetchData).subscribe();
    return () => { supabase.removeChannel(firmCh); supabase.removeChannel(contactCh); supabase.removeChannel(actCh); };
  }, []);

  const fetchData = async () => {
    try {
      const [firmsRes, contactsRes, actRes] = await Promise.all([
        supabase.from('firms').select('*'),
        supabase.from('contacts').select('*'),
        supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(6),
      ]);
      if (firmsRes.error) throw firmsRes.error;
      if (contactsRes.error) throw contactsRes.error;
      setFirms(firmsRes.data?.length ? firmsRes.data : TEMP_FIRMS);
      setContacts(contactsRes.data || []);
      setActivityLogs((actRes.data as ActivityLog[]) || []);
    } catch {
      setFirms(TEMP_FIRMS);
      setContacts(TEMP_CONTACTS);
    } finally {
      setLoading(false);
    }
  };

  const industryData = useMemo(() => {
    const counts: Record<string, number> = {};
    firms.forEach(f => { 
      const focusStr = f.industry_focus || 'Other';
      const focuses = focusStr.split(',').map(s => s.trim()).filter(Boolean);
      focuses.forEach(ind => {
        counts[ind] = (counts[ind] || 0) + 1; 
      });
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [firms]);

  const maxIndustryValue = industryData.length > 0 ? industryData[0].value : 1;

  const investmentTrend = [
    { month: 'Oct', count: 12 }, { month: 'Nov', count: 18 }, { month: 'Dec', count: 15 },
    { month: 'Jan', count: 22 }, { month: 'Feb', count: 28 }, { month: 'Mar', count: 34 },
  ];

  const usStateFirms = useMemo(() => {
    const map: Record<string, Firm[]> = {};
    firms.filter(f => f.hq_country === 'United States' || f.hq_country === 'USA').forEach(f => {
      const state = f.state || 'NY';
      if (!map[state]) map[state] = [];
      map[state].push(f);
    });
    return map;
  }, [firms]);

  const maxStateCount = useMemo(() => {
    const lengths = Object.values(usStateFirms).map(arr => arr.length);
    return lengths.length > 0 ? Math.max(1, ...lengths) : 1;
  }, [usStateFirms]);

  const stats = [
    { label: 'Total firms', value: firms.length, icon: Building2, trend: '+4%', up: true },
    { label: 'Total contacts', value: contacts.length, icon: Users, trend: '+12%', up: true },
    {
      label: 'Verified rate',
      value: `${Math.round((contacts.filter(c => {
        const s = (c.email_verification_status || '').toLowerCase();
        return s === 'verified' || s === 'good';
      }).length / (contacts.length || 1)) * 100)}%`,
      icon: Zap, trend: '+2%', up: true
    },
    {
      label: 'Avg AUM',
      value: `$${Math.round(firms.reduce((acc, f) => acc + parseFloat((f.aum || '0').replace(/[^0-9.]/g, '') || '0'), 0) / (firms.length || 1))}M`,
      icon: TrendingUp, trend: '-1%', up: false
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-[3px] border-[#e2e7ff] border-t-[#000000] rounded-full animate-spin" />
          <p className="text-[#474747] text-sm tracking-widest uppercase">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-end justify-between gap-4 fade-up">
        <div>
          <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-2">Overview</p>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-4xl md:text-5xl font-bold text-[#131b2e] leading-none"
          >
            Executive dashboard
          </h1>
          <p className="text-[#474747] mt-3 text-sm leading-relaxed">
            Portfolio intelligence and network health at a glance.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 surface-low px-4 py-2 rounded-full text-sm font-medium text-[#131b2e] shrink-0">
          <Activity size={14} />
          System: optimal
        </div>
      </div>

      {/* ── Stats ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={clsx('surface-lowest rounded-3xl p-5 relative overflow-hidden group spring-transition hover:surface-low fade-up', `fade-up-delay-${i + 1}`)}
            style={{ backgroundColor: '#ffffff' }}
          >
            <div className="flex items-center justify-between mb-5 relative z-10">
              <div className="p-2 surface-low rounded-xl"><s.icon size={16} className="text-[#474747]" /></div>
              <div className={clsx('flex items-center gap-1 text-xs font-bold', s.up ? 'text-[#131b2e]' : 'text-[#474747]')}>
                {s.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {s.trend}
              </div>
            </div>
            <div className="relative z-10">
              <p style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }} className="text-3xl font-bold text-[#131b2e]">{s.value}</p>
              <p className="text-sm text-[#474747] mt-1 font-medium">{s.label}</p>
            </div>
            <div className="absolute -right-3 -bottom-3 opacity-[0.03] pointer-events-none"><s.icon size={100} /></div>
          </div>
        ))}
      </div>

      {/* ── Charts Row ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 fade-up fade-up-delay-2">
        {/* Area chart */}
        <div className="lg:col-span-2 surface-lowest rounded-3xl p-6" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[10px] text-[#474747] uppercase tracking-widest font-bold mb-1">Growth trend</p>
              <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-base font-bold text-[#131b2e] flex items-center gap-2">
                <ArrowUpRight size={15} /> Enrichment velocity
              </h3>
            </div>
            <select className="select-tonal text-xs w-auto px-3 py-1.5 rounded-full">
              <option>Last 6 months</option>
              <option>Last year</option>
            </select>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <AreaChart data={investmentTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#131b2e" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#131b2e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#474747', fontSize: 11, fontFamily: 'Inter' }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#474747', fontSize: 11, fontFamily: 'Inter' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '16px', border: 'none', background: '#f2f3ff', boxShadow: '0 20px 40px -4px rgba(19,27,46,0.08)', fontFamily: 'Inter' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 600, color: '#131b2e' }}
                />
                <Area type="monotone" dataKey="count" stroke="#000000" strokeWidth={2.5} fill="url(#grad)"
                  dot={{ r: 4, fill: '#000000', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6, fill: '#000000', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Industry Breakdown */}
        <div className="surface-lowest rounded-3xl p-6 flex flex-col" style={{ backgroundColor: '#ffffff' }}>
          <div className="mb-5 shrink-0">
            <p className="text-[10px] text-[#474747] uppercase tracking-widest font-bold mb-1">Breakdown</p>
            <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-base font-bold text-[#131b2e] flex items-center gap-2">
              <Globe size={15} /> Industrial focus
            </h3>
          </div>
          {industryData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center surface-low rounded-2xl text-sm text-[#474747]">No data yet.</div>
          ) : (
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-3 space-y-4 max-h-52">
              {industryData.map((ind, i) => (
                <div key={ind.name} className="group">
                  <div className="flex justify-between items-end mb-1.5">
                    <span className="text-xs font-bold text-[#131b2e] truncate max-w-[80%] pr-2">{ind.name}</span>
                    <span className="text-[10px] font-bold text-[#474747] font-mono">{ind.value}</span>
                  </div>
                  <div className="w-full bg-[#f2f3ff] rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-[#131b2e] h-full rounded-full transition-all duration-1000 ease-out" 
                      style={{ 
                        width: `${Math.max(2, (ind.value / maxIndustryValue) * 100)}%`, 
                        opacity: Math.max(0.2, 1 - i * 0.05) 
                      }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Row — Map + Recent Firms + Activity ───────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 fade-up fade-up-delay-3">

        {/* US Map */}
        <div className="surface-lowest rounded-3xl p-6 relative" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] text-[#474747] uppercase tracking-widest font-bold mb-1">Concentration</p>
              <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-base font-bold text-[#131b2e] flex items-center gap-2">
                <MapIcon size={15} /> US density
              </h3>
            </div>
          </div>
          <div className="surface-lowest rounded-2xl pt-2 relative" style={{ backgroundColor: '#ffffff' }}>
            {mapPopup && (
              <div 
                className="fixed z-[100] flex flex-col surface-lowest border border-[#c6c6c6]/20 shadow-2xl rounded-2xl fade-up max-w-[240px] w-full max-h-[300px] overflow-hidden"
                style={{
                  left: Math.min(Math.max(10, mapPopup.x), window.innerWidth - 250),
                  top: Math.min(Math.max(10, mapPopup.y), window.innerHeight - 310),
                  backgroundColor: '#ffffff' 
                }}
              >
                <div className="flex items-center justify-between p-3 border-b border-[#c6c6c6]/20 surface-low/50">
                  <div>
                    <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest leading-none mb-1">{mapPopup.name}</p>
                    <p className="font-bold text-[#131b2e] text-xs leading-none flex items-center gap-1.5">
                      <Building2 size={11} className="text-[#474747]" /> {mapPopup.firms.length} firm{mapPopup.firms.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <button onClick={() => setMapPopup(null)} className="p-1.5 hover:surface-high rounded-lg text-[#474747] spring-transition">
                    <X size={14} />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                  {mapPopup.firms.map(f => (
                    <button 
                      key={f.id} 
                      onClick={() => navigate(`/firms/${f.id}`)}
                      className="w-full text-left p-2 rounded-xl hover:surface-low spring-transition group flex items-center gap-2"
                    >
                      <div className={clsx('w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0', f.color || 'surface-high text-[#131b2e]')}>
                        {f.symbol || f.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#131b2e] truncate">{f.name}</p>
                        <p className="text-[9px] text-[#474747] font-mono truncate">{f.aum ? `$${f.aum}M` : '—'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            <ComposableMap projection="geoAlbersUsa" projectionConfig={{ scale: 1000 }} viewBox="0 80 800 420" className="w-full h-auto max-h-[260px]">
              <Geographies geography={statesTopology as unknown as Topology}>
                {({ geographies }: any) => {
                  return geographies.map((geo: any) => {
                    const stateFirmsArray = Object.entries(usStateFirms).find(([cd]) => geo.rsmKey?.includes(cd) || (geo.properties && geo.properties.name === cd))?.[1] || [];
                    const count = stateFirmsArray.length;
                    
                    const intensity = count > 0 ? 0.2 + (count / maxStateCount) * 0.8 : 0;
                    // Interpolate between a beautiful lighter blue and deep navy
                    const fill = count === 0 ? '#faf8ff' : `rgba(19, 27, 46, ${intensity})`;

                    return (
                      <Geography
                        key={geo.rsmKey || geo.id || geo.properties?.name || Math.random()}
                        geography={geo}
                        fill={fill}
                        stroke="#e2e7ff"
                        strokeWidth={0.8}
                        onClick={(e) => {
                          if (count > 0) {
                            const x = e.clientX;
                            const y = e.clientY;
                            const name = geo.properties.name || geo.id;
                            setMapPopup({ name, firms: stateFirmsArray, x, y });
                          }
                        }}
                        style={{ 
                          default: { outline: 'none' }, 
                          hover: { outline: 'none', fill: count > 0 ? '#131b2e' : fill, opacity: count > 0 ? 0.9 : 1, cursor: count > 0 ? 'pointer' : 'default' }, 
                          pressed: { outline: 'none' } 
                        }}
                      />
                    );
                  })
                }}
              </Geographies>
            </ComposableMap>
            
            {/* Color Legend */}
            <div className="flex items-center justify-between text-[10px] font-bold text-[#474747] px-4 pb-2 pt-4 border-t border-[#c6c6c6]/10 mt-2">
              <span>0</span>
              <div className="flex-1 mx-4 h-1.5 rounded-full" style={{ background: 'linear-gradient(to right, #faf8ff, rgba(19, 27, 46, 0.4), #131b2e)' }} />
              <span>{maxStateCount}</span>
            </div>
          </div>
        </div>

        {/* Recent Firms */}
        <div className="surface-lowest rounded-3xl p-6 flex flex-col" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] text-[#474747] uppercase tracking-widest font-bold mb-1">Recent</p>
              <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-base font-bold text-[#131b2e] flex items-center gap-2">
                <Building2 size={15} /> Latest firms
              </h3>
            </div>
            <button onClick={() => navigate('/firms')} className="text-xs font-bold text-[#474747] hover:text-[#131b2e] flex items-center gap-1 spring-transition">
              View all <ChevronRight size={11} />
            </button>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            {firms.slice(0, 5).map((firm) => (
              <div
                key={firm.id}
                onClick={() => navigate(`/firms/${firm.id}`)}
                className="flex items-center justify-between p-3 surface-low rounded-2xl hover:surface-high cursor-pointer spring-transition group"
              >
                <div className="flex items-center gap-2.5">
                  <div className={clsx('w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0', firm.color || 'surface-high text-[#131b2e]')}>
                    {firm.symbol || firm.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#131b2e] leading-tight">{firm.name}</p>
                    <p className="text-[10px] text-[#474747]">{firm.hq_country}</p>
                  </div>
                </div>
                <p className="text-xs font-bold text-[#131b2e] font-mono">{firm.aum ? `$${firm.aum}M` : '—'}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="surface-lowest rounded-3xl p-6 flex flex-col" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] text-[#474747] uppercase tracking-widest font-bold mb-1">Audit trail</p>
              <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-base font-bold text-[#131b2e] flex items-center gap-2">
                <Activity size={15} /> Recent activity
              </h3>
            </div>
            <button onClick={() => navigate('/activity')} className="text-xs font-bold text-[#474747] hover:text-[#131b2e] flex items-center gap-1 spring-transition">
              All <ChevronRight size={11} />
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center surface-low rounded-2xl py-8 text-center gap-2">
              <Activity size={22} className="opacity-20 text-[#474747]" />
              <p className="text-xs text-[#474747]">No activity recorded yet.</p>
              <p className="text-[10px] text-[#474747] max-w-[180px]">Actions like saving notes or adding firms to lists will appear here.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-2 overflow-y-auto scrollbar-hide">
              {activityLogs.map(log => (
                <div key={log.id} className="flex gap-3 p-3 surface-low rounded-2xl">
                  <div className="w-7 h-7 rounded-xl surface-high flex items-center justify-center shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#131b2e]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#131b2e] leading-snug line-clamp-2">
                      {log.description || `${log.action_type} ${log.entity_type}`}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Clock size={9} className="text-[#474747]" />
                      <p className="text-[10px] text-[#474747]">{timeAgo(log.created_at)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
