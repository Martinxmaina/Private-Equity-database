import { useState, useEffect } from 'react';
import { Database, CheckCircle, UserPlus, Zap, Loader2, FileText, ArrowRight } from 'lucide-react';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import type { ActivityLog } from '../types/database';
import clsx from 'clsx';

function timeAgo(dateString: string | null) {
  if (!dateString) return 'Unknown';
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const TEMP_LOGS: ActivityLog[] = [
  { id: '1', actor_name: 'n8n Automation', action_type: 'enrich', entity_type: 'firm', description: 'Automated update for 50 firms in your watchlist.', created_at: new Date(Date.now() - 120000).toISOString() },
  { id: '2', actor_name: 'System', action_type: 'verify', entity_type: 'contact', entity_name: 'Marcus Ellison', description: 'Contact info verified for Marcus Ellison at Advent International.', created_at: new Date(Date.now() - 900000).toISOString() },
  { id: '3', actor_name: 'Clara Bryant', action_type: 'create', entity_type: 'contact', entity_name: 'Priya Nair', description: 'Priya Nair added via LinkedIn sync integration workflow.', created_at: new Date(Date.now() - 3600000).toISOString() },
];

function getActionIcon(actionType: string) {
  switch (actionType.toLowerCase()) {
    case 'enrich': return <Database size={14} className="text-[#131b2e]" />;
    case 'verify': return <CheckCircle size={14} className="text-[#131b2e]" />;
    case 'create': return <UserPlus size={14} className="text-[#131b2e]" />;
    default:       return <FileText size={14} className="text-[#474747]" />;
  }
}

export default function ActivityFeed() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
    if (!isRealtimeEnabled()) return;
    const channel = supabase
      .channel('activity-logs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, () => fetchLogs())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchLogs = async () => {
    if (!import.meta.env.VITE_SUPABASE_URL) {
      setLogs(TEMP_LOGS); setLoading(false); return;
    }
    try {
      const { data, error } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(10);
      if (error) throw error;
      setLogs(data || []);
    } catch {
      setLogs(TEMP_LOGS);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-full lg:w-[390px] shrink-0">
      <div className="surface-lowest rounded-3xl ambient-shadow flex flex-col h-full sticky top-32 overflow-hidden" style={{ backgroundColor: '#ffffff' }}>

        {/* Header */}
        <div className="px-7 py-5 surface-low flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl primary-gradient flex items-center justify-center">
              <Zap size={14} className="text-[#e2e2e2]" fill="currentColor" />
            </div>
            <h3
              style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
              className="font-bold text-base text-[#131b2e]"
            >
              Activity feed
            </h3>
          </div>
          <div className="flex items-center gap-1.5 surface-high px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 bg-[#131b2e] rounded-full animate-pulse" />
            <span className="text-[9px] font-bold text-[#131b2e] uppercase tracking-widest">Live</span>
          </div>
        </div>

        {/* Feed */}
        <div className="flex flex-col flex-1 max-h-[calc(100vh-280px)] overflow-y-auto scrollbar-hide">
          {loading ? (
            <div className="flex flex-col items-center justify-center text-[#474747] py-12 gap-3">
              <Loader2 size={20} className="animate-spin text-[#131b2e]" />
              <p className="text-sm font-medium">Loading feed…</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-[#474747]">
              <p className="text-sm font-medium">No recent activity.</p>
            </div>
          ) : (
            logs.map((log, i) => (
              <div
                key={log.id}
                className={clsx(
                  'flex gap-3.5 px-6 py-4 spring-transition hover:surface-low',
                  i % 2 !== 0 && 'surface-low'
                )}
              >
                <div className="w-8 h-8 rounded-xl surface-high flex items-center justify-center flex-shrink-0 mt-0.5">
                  {getActionIcon(log.action_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <p className="text-sm font-semibold text-[#131b2e] leading-snug capitalize">
                      {log.action_type} {log.entity_type}
                    </p>
                    <span className="text-[10px] font-semibold text-[#474747] ml-2 shrink-0">{timeAgo(log.created_at)}</span>
                  </div>
                  <p className="text-xs text-[#474747] mt-0.5 leading-relaxed">{log.description}</p>
                </div>
              </div>
            ))
          )}

          {/* Processing skeleton */}
          {!loading && (
            <div className="px-6 py-5 surface-low mx-4 mb-4 rounded-2xl mt-2">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[9px] font-bold text-[#474747] uppercase tracking-widest">Processing webhooks</span>
                <div className="flex gap-1">
                  {[0, 200, 400].map(delay => (
                    <span key={delay} className="w-1 h-1 bg-[#c6c6c6] rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-3 animate-pulse">
                <div className="w-8 h-8 rounded-xl surface-high" />
                <div className="flex-1 space-y-2 py-0.5">
                  <div className="h-2.5 surface-high rounded w-3/4" />
                  <div className="h-2 surface-low rounded w-1/2" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 surface-low shrink-0">
          <button className="w-full text-center py-2.5 rounded-full text-sm font-semibold text-[#474747] hover:text-[#131b2e] spring-transition flex justify-center items-center gap-2">
            View full history <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
