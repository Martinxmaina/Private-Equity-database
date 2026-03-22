import { useState, useEffect } from 'react';
import { Loader2, Building2, Users, CheckCircle, UserPlus, Database, FileText } from 'lucide-react';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import clsx from 'clsx';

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
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getIcon(actionType: string) {
  switch (actionType.toLowerCase()) {
    case 'enrich': return <Database size={14} className="text-[#131b2e]" />;
    case 'verify': return <CheckCircle size={14} className="text-[#131b2e]" />;
    case 'create': return <UserPlus size={14} className="text-[#131b2e]" />;
    default:       return <FileText size={14} className="text-[#474747]" />;
  }
}

export default function ActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'firms' | 'contacts'>('all');

  useEffect(() => {
    fetchLogs();
    if (!isRealtimeEnabled()) return;
    const channel = supabase
      .channel('activity-page-stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, fetchLogs)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      // Filter out the old dummy data
      const realLogs = (data as ActivityLog[]).filter(
        l => l.actor_name !== 'n8n Automation' && l.actor_name !== 'System' && l.actor_name !== 'Jane Smith'
      );
      setLogs(realLogs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = filter === 'all' ? logs : logs.filter(l => l.entity_type === filter.slice(0, -1));

  return (
    <div className="flex flex-col gap-8 h-full fade-up">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold text-[#474747] uppercase tracking-widest mb-2">Audit trail</p>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-4xl font-bold text-[#131b2e]"
          >
            Activity
          </h1>
          <p className="text-[#474747] mt-2 text-sm">Full audit log across all firms, contacts, and automation workflows.</p>
        </div>

        {/* Filter pill group */}
        <div className="flex items-center gap-1 surface-low p-1 rounded-full">
          {(['all', 'firms', 'contacts'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx(
                'px-4 py-1.5 rounded-full text-sm font-medium spring-transition capitalize',
                filter === f
                  ? 'primary-gradient text-[#e2e2e2]'
                  : 'text-[#474747] hover:text-[#131b2e]'
              )}
            >
              {f === 'firms'
                ? <span className="flex items-center gap-1.5"><Building2 size={12} />Firms</span>
                : f === 'contacts'
                ? <span className="flex items-center gap-1.5"><Users size={12} />Contacts</span>
                : 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-lowest rounded-3xl flex-1 overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        {loading ? (
          <div className="h-64 flex items-center justify-center text-[#474747] gap-3">
            <Loader2 size={20} className="animate-spin text-[#131b2e]" /> Loading activity…
          </div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-[#474747] gap-3">
            <FileText size={32} className="opacity-20" />
            <p className="font-medium">No activity yet.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {filtered.map((log, i) => (
              <div
                key={log.id}
                className={clsx(
                  'flex items-start gap-4 px-8 py-5 spring-transition hover:surface-low',
                  i % 2 !== 0 && 'surface-low'
                )}
              >
                <div className="w-8 h-8 rounded-xl surface-high flex items-center justify-center flex-shrink-0 mt-0.5">
                  {getIcon(log.action_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#131b2e] text-sm">
                    {log.description || `${log.action_type} ${log.entity_type}`}
                  </p>
                  <p className="text-xs text-[#474747] mt-0.5">
                    By <span className="text-[#131b2e] font-medium">{log.actor_name}</span>
                    {log.entity_name && <> · <span className="text-[#131b2e]">{log.entity_name}</span></>}
                    {' '}· {timeAgo(log.created_at)}
                  </p>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full surface-high text-[#474747] flex-shrink-0 capitalize">
                  {log.entity_type}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
