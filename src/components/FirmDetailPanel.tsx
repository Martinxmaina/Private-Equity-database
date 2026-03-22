import { useState, useEffect } from 'react';
import { X, Globe, MapPin, Mail, Phone, ExternalLink, Loader2, TrendingUp, Users, RefreshCw, Building2 } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { TEMP_FIRMS } from '../utils/mockData';
import type { Firm } from '../types/database';
import clsx from 'clsx';

interface FirmDetailPanelProps {
  firmId: string;
  onClose: () => void;
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value || value === 'N/A') return null;
  return (
    <div className="space-y-1">
      <p className="text-[9px] font-bold text-[#474747] uppercase tracking-widest">{label}</p>
      <p className="text-sm text-[#131b2e]">{value}</p>
    </div>
  );
}

export default function FirmDetailPanel({ firmId, onClose }: FirmDetailPanelProps) {
  const [firm, setFirm] = useState<Firm | null>(null);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'contact' | 'activity'>('overview');

  useEffect(() => { fetchFirm(); }, [firmId]);

  const fetchFirm = async () => {
    setLoading(true);
    try {
      const [{ data: firmData, error: firmErr }, { data: logs }] = await Promise.all([
        supabase.from('firms').select('*').eq('id', firmId).single(),
        supabase.from('activity_logs').select('*').eq('entity_id', firmId).order('created_at', { ascending: false }).limit(5)
      ]);
      if (firmErr) throw firmErr;
      setFirm(firmData);
      setActivityLogs(logs || []);
    } catch (err) {
      console.error('Error loading firm panel:', err);
      const fallback = TEMP_FIRMS.find(f => f.id === firmId);
      setFirm(fallback || null);
      setActivityLogs([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-full h-full surface-lowest flex flex-col shrink-0 overflow-hidden ambient-shadow relative animate-in slide-in-from-right-8 duration-300" style={{ backgroundColor: '#ffffff' }}>

      {/* Header bar */}
      <div className="px-5 py-4 surface-low flex items-center justify-between shrink-0">
        <button
          onClick={onClose}
          className="p-2 -ml-1 text-[#474747] hover:text-[#131b2e] hover:surface-high rounded-full spring-transition active:scale-90"
        >
          <X size={18} />
        </button>
        {firm && (
          <div className="flex items-center gap-2">
            {firm.website && (
              <a
                href={`https://${firm.website.replace(/^https?:\/\//, '')}`}
                target="_blank" rel="noopener noreferrer"
                className="p-2 rounded-full surface-high hover:surface-container-high text-[#474747] hover:text-[#131b2e] spring-transition active:scale-90"
              >
                <Globe size={14} />
              </a>
            )}
            {firm.company_url && (
              <a
                href={firm.company_url}
                target="_blank" rel="noopener noreferrer"
                className="p-2 rounded-full surface-high text-[#474747] hover:text-[#131b2e] spring-transition active:scale-90"
              >
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-[#474747]">
          <Loader2 size={24} className="animate-spin text-[#131b2e]" />
        </div>
      ) : !firm ? (
        <div className="flex-1 flex items-center justify-center text-[#474747] text-sm">Firm not found.</div>
      ) : (
        <>
          {/* Identity block */}
          <div className="px-6 py-5 space-y-4 shrink-0">
            <div className="flex items-start gap-4">
              <div className={clsx(
                'w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base flex-shrink-0',
                firm.color || 'surface-high text-[#131b2e]'
              )}>
                {firm.symbol || firm.name.charAt(0)}
              </div>
              <div>
                <h3
                  style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
                  className="text-lg font-bold text-[#131b2e]"
                >
                  {firm.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {firm.city && (
                    <span className="flex items-center gap-1 text-xs text-[#474747]">
                      <MapPin size={10} />{firm.city}{firm.country ? `, ${firm.country}` : ''}
                    </span>
                  )}
                  {firm.investor_status && (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full surface-high text-[#131b2e] uppercase tracking-wide">
                      {firm.investor_status.replace('Actively Seeking New Investments', 'Active')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick stats — inset surface-high */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'AUM', value: firm.aum ? `$${firm.aum}M` : '—', icon: TrendingUp },
                { label: 'Investments', value: firm.total_investments || '—', icon: Building2 },
                { label: 'Exits', value: firm.total_exits || '—', icon: RefreshCw },
              ].map(({ label, value }) => (
                <div key={label} className="surface-high rounded-2xl p-3.5 text-center">
                  <p
                    style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
                    className="text-base font-bold text-[#131b2e]"
                  >
                    {value}
                  </p>
                  <p className="text-[9px] text-[#474747] font-bold uppercase tracking-wider mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex surface-low px-4 shrink-0">
            {(['overview', 'contact', 'activity'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={clsx(
                  'py-3 px-3 mr-0.5 text-[10px] font-bold uppercase tracking-wider spring-transition capitalize border-b-2',
                  activeTab === tab
                    ? 'border-[#131b2e] text-[#131b2e]'
                    : 'border-transparent text-[#474747] hover:text-[#131b2e]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-hide">
            {activeTab === 'overview' && (
              <>
                {firm.description && (
                  <div className="space-y-1.5">
                    <p className="text-[9px] font-bold text-[#474747] uppercase tracking-widest">About</p>
                    <p className="text-sm text-[#474747] leading-relaxed">{firm.description}</p>
                  </div>
                )}
                <InfoRow label="Stage" value={firm.stage} />
                <InfoRow label="Primary investor type" value={firm.primary_investor_type} />
                <InfoRow label="Geography" value={firm.preferred_geography} />
                <InfoRow label="Check size" value={firm.check_size} />
                <InfoRow label="Investment professionals" value={firm.investment_professionals} />
                <InfoRow label="Active portfolio" value={firm.total_active_portfolio} />
                {firm.preferred_industry && (
                  <div className="space-y-2">
                    <p className="text-[9px] font-bold text-[#474747] uppercase tracking-widest">Industries</p>
                    <div className="flex flex-wrap gap-1.5">
                      {firm.preferred_industry.split(',').slice(0, 8).map(i => (
                        <span key={i} className="text-xs px-2 py-0.5 rounded-lg surface-high text-[#131b2e]">{i.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'contact' && (
              <div className="space-y-5">
                {firm.primary_contact ? (
                  <div className="surface-low rounded-2xl p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl primary-gradient flex items-center justify-center text-[#e2e2e2] font-bold text-sm">
                        {firm.primary_contact.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-[#131b2e] text-sm">{firm.primary_contact}</p>
                        <p className="text-xs text-[#474747]">{firm.primary_contact_title}</p>
                      </div>
                    </div>
                    {firm.primary_contact_email && firm.primary_contact_email !== 'N/A' && (
                      <a href={`mailto:${firm.primary_contact_email}`} className="flex items-center gap-2.5 text-sm text-[#474747] hover:text-[#131b2e] spring-transition">
                        <Mail size={13} /> {firm.primary_contact_email}
                      </a>
                    )}
                    {firm.primary_contact_phone && firm.primary_contact_phone !== 'N/A' && (
                      <a href={`tel:${firm.primary_contact_phone}`} className="flex items-center gap-2.5 text-sm text-[#474747] hover:text-[#131b2e] spring-transition">
                        <Phone size={13} /> {firm.primary_contact_phone}
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-[#474747]">
                    <Users size={22} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No primary contact on record.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="space-y-4">
                {activityLogs.length === 0 ? (
                  <div className="text-center py-8 text-[#474747]">
                    <p className="text-sm">No activity logged for this firm.</p>
                  </div>
                ) : (
                  activityLogs.map(log => (
                    <div key={log.id} className="relative pl-9">
                      <div className="absolute left-0 top-0.5 w-6 h-6 rounded-lg surface-high flex items-center justify-center">
                        <Building2 size={10} className="text-[#474747]" />
                      </div>
                      <p className="text-sm font-medium text-[#131b2e]">{log.description}</p>
                      <p className="text-xs text-[#474747] mt-0.5">{log.actor_name} · {log.created_at ? new Date(log.created_at).toLocaleDateString() : '—'}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-4 surface-low flex gap-3 shrink-0">
            <a
              href={`/firms/${firmId}`}
              className="flex-1 text-center surface-highest py-2.5 rounded-full text-sm font-semibold text-[#131b2e] hover:surface-high spring-transition active:scale-95"
            >
              Full profile
            </a>
            <button className="flex-1 primary-gradient text-[#e2e2e2] py-2.5 rounded-full text-sm font-semibold hover:opacity-90 spring-transition active:scale-95">
              Log activity
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
