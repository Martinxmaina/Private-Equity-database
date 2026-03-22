import { useState, useEffect } from 'react';
import { BookmarkPlus, Loader2, Building2, Users, Trash2, ChevronRight } from 'lucide-react';
import { supabase, isRealtimeEnabled } from '../utils/supabase';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import clsx from 'clsx';

interface SavedList {
  id: string;
  name: string;
  description: string | null;
  entity_type: string;
  created_at: string | null;
  item_count?: number;
}

interface SavedListItem {
  id: string;
  entity_id: string;
  added_at: string;
  firm?: { id: string; name: string; industry_focus: string | null; aum: string | null; symbol: string | null; color: string | null } | null;
}

export default function Lists() {
  const navigate = useNavigate();
  const [lists, setLists] = useState<SavedList[]>([]);
  const [expandedList, setExpandedList] = useState<string | null>(null);
  const [listItems, setListItems] = useState<Record<string, SavedListItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [entityType, setEntityType] = useState<'firms' | 'contacts'>('firms');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchLists();
    if (!isRealtimeEnabled()) return;
    const channel = supabase
      .channel('saved-lists-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'saved_lists' }, fetchLists)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'saved_list_items' }, () => {
        if (expandedList) fetchListItems(expandedList);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [expandedList]);

  const fetchLists = async () => {
    try {
      const { data, error } = await supabase
        .from('saved_lists')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      // get item counts
      const listsWithCounts = await Promise.all((data || []).map(async (list) => {
        const { count } = await supabase
          .from('saved_list_items')
          .select('*', { count: 'exact', head: true })
          .eq('list_id', list.id);
        return { ...list, item_count: count || 0 };
      }));

      setLists(listsWithCounts as SavedList[]);
    } catch (err) {
      console.error('fetchLists error:', err);
      toast.error('Could not load saved lists');
      setLists([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchListItems = async (listId: string) => {
    try {
      const { data, error } = await supabase
        .from('saved_list_items')
        .select('id, entity_id, added_at')
        .eq('list_id', listId)
        .order('added_at', { ascending: false });
      if (error) throw error;

      // Now fetch the firm details for each item
      const items = data || [];
      const enriched = await Promise.all(items.map(async (item) => {
        const { data: firmData } = await supabase
          .from('firms')
          .select('id, name, industry_focus, aum, symbol, color')
          .eq('id', item.entity_id)
          .single();
        return { ...item, firm: firmData || null };
      }));

      setListItems(prev => ({ ...prev, [listId]: enriched as SavedListItem[] }));
    } catch (err) {
      console.error('fetchListItems error:', err);
    }
  };

  const toggleExpand = async (listId: string) => {
    if (expandedList === listId) {
      setExpandedList(null);
    } else {
      setExpandedList(listId);
      if (!listItems[listId]) {
        await fetchListItems(listId);
      }
    }
  };

  const createList = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const { error } = await supabase
        .from('saved_lists')
        .insert({ name: newName.trim(), entity_type: entityType });
      if (error) throw error;

      // Log activity
      await supabase.from('activity_logs').insert({
        actor_name: 'User',
        action_type: 'create',
        entity_type: 'list',
        entity_name: newName.trim(),
        description: `Created new saved list "${newName.trim()}" for ${entityType}.`,
      });

      setNewName('');
      toast.success('List created');
      fetchLists();
    } catch (err) {
      console.error(err);
      toast.error('Could not create list');
    } finally {
      setCreating(false);
    }
  };

  const deleteList = async (id: string, name: string) => {
    if (!confirm(`Delete list "${name}"? This cannot be undone.`)) return;
    try {
      const { error } = await supabase.from('saved_lists').delete().eq('id', id);
      if (error) throw error;
      toast.success('List deleted');
      if (expandedList === id) setExpandedList(null);
      fetchLists();
    } catch (err) {
      console.error(err);
      toast.error('Could not delete list');
    }
  };

  const removeItem = async (listId: string, itemId: string) => {
    try {
      const { error } = await supabase.from('saved_list_items').delete().eq('id', itemId);
      if (error) throw error;
      setListItems(prev => ({
        ...prev,
        [listId]: (prev[listId] || []).filter(i => i.id !== itemId),
      }));
      fetchLists(); // refresh counts
    } catch (err) {
      console.error(err);
      toast.error('Could not remove item');
    }
  };

  return (
    <div className="flex flex-col gap-8 fade-up">
      <div>
        <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-2">Collections</p>
        <h1
          style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
          className="text-4xl font-bold text-[#131b2e]"
        >
          Saved lists
        </h1>
        <p className="text-[#474747] mt-2 text-sm max-w-lg">
          Curated subsets of firms and contacts. Add firms from the Firms page using the list picker in each row.
        </p>
      </div>

      {/* Create list */}
      <div className="surface-low rounded-3xl p-6">
        <p className="text-xs font-bold text-[#474747] uppercase tracking-widest mb-4">New list</p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && createList()}
            placeholder="e.g. Top Tier Growth Equity"
            className="input-tonal flex-1 px-5 py-3 text-sm rounded-2xl"
          />
          <select
            value={entityType}
            onChange={e => setEntityType(e.target.value as 'firms' | 'contacts')}
            className="select-tonal w-auto px-4 py-3 rounded-2xl"
          >
            <option value="firms">Firms</option>
            <option value="contacts">Contacts</option>
          </select>
          <button
            onClick={createList}
            disabled={creating || !newName.trim()}
            className="flex items-center justify-center gap-2 primary-gradient text-[#e2e2e2] px-6 py-3 rounded-full text-sm font-semibold hover:opacity-90 spring-transition active:scale-95 disabled:opacity-40 shrink-0"
          >
            {creating ? <Loader2 size={14} className="animate-spin" /> : <BookmarkPlus size={14} />}
            Create list
          </button>
        </div>
      </div>

      {/* Lists */}
      <div className="surface-lowest rounded-3xl overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        {loading ? (
          <div className="h-48 flex items-center justify-center text-[#474747] gap-3">
            <Loader2 size={18} className="animate-spin text-[#131b2e]" /> Loading lists…
          </div>
        ) : lists.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-[#474747] gap-3">
            <BookmarkPlus size={28} className="opacity-20" />
            <p className="font-medium text-sm">No lists yet — create one above.</p>
            <p className="text-[10px] text-[#474747] max-w-[240px] text-center">
              Then go to <strong>Firms</strong>, pick a list in the last column of each row, and click the bookmark icon to save.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {lists.map((list, i) => (
              <div key={list.id} className={clsx('spring-transition', i % 2 !== 0 && 'surface-low')}>
                {/* List header row */}
                <div className="flex items-center gap-4 px-6 py-4 group">
                  <div className="w-9 h-9 rounded-xl surface-high flex items-center justify-center shrink-0">
                    {list.entity_type === 'firms'
                      ? <Building2 size={14} className="text-[#131b2e]" />
                      : <Users size={14} className="text-[#131b2e]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-[#131b2e] truncate">{list.name}</p>
                      <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 surface-high rounded-full text-[#474747]">
                        {list.item_count} {list.item_count === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <p className="text-xs text-[#474747] capitalize mt-0.5">
                      {list.entity_type} · {list.created_at ? new Date(list.created_at).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 spring-transition">
                    <button
                      onClick={() => toggleExpand(list.id)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#474747] hover:text-[#131b2e] surface-high px-3 py-1.5 rounded-full spring-transition"
                    >
                      <ChevronRight size={12} className={clsx('spring-transition', expandedList === list.id && 'rotate-90')} />
                      {expandedList === list.id ? 'Close' : 'View'}
                    </button>
                    <button
                      onClick={() => deleteList(list.id, list.name)}
                      className="p-2 text-[#474747] hover:text-[#131b2e] rounded-lg spring-transition active:scale-90"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Expanded items */}
                {expandedList === list.id && (
                  <div className="px-6 pb-4">
                    {!listItems[list.id] ? (
                      <div className="py-4 flex items-center justify-center gap-2 text-[#474747] text-sm">
                        <Loader2 size={14} className="animate-spin" /> Loading…
                      </div>
                    ) : listItems[list.id].length === 0 ? (
                      <div className="py-6 text-center">
                        <p className="text-sm text-[#474747] mb-1">This list is empty.</p>
                        <button
                          onClick={() => navigate('/firms')}
                          className="text-xs font-semibold text-[#131b2e] underline underline-offset-2"
                        >
                          Go to Firms to add items →
                        </button>
                      </div>
                    ) : (
                      <div className="surface-low rounded-2xl overflow-hidden divide-y divide-[rgba(198,198,198,0.15)]">
                        {listItems[list.id].map(item => (
                          <div key={item.id} className="flex items-center gap-3 px-4 py-3 hover:surface-high spring-transition group/item">
                            {item.firm ? (
                              <>
                                <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0', item.firm.color || 'surface-high text-[#131b2e]')}>
                                  {item.firm.symbol || item.firm.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <button
                                    onClick={() => navigate(`/firms/${item.firm!.id}`)}
                                    className="text-sm font-bold text-[#131b2e] hover:underline text-left truncate block"
                                  >
                                    {item.firm.name}
                                  </button>
                                  <p className="text-[10px] text-[#474747]">{item.firm.industry_focus} {item.firm.aum ? `· $${item.firm.aum}M` : ''}</p>
                                </div>
                              </>
                            ) : (
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-mono text-[#474747] truncate">{item.entity_id}</p>
                              </div>
                            )}
                            <button
                              onClick={() => removeItem(list.id, item.id)}
                              className="opacity-0 group-hover/item:opacity-100 p-1.5 text-[#474747] hover:text-[#131b2e] spring-transition"
                              title="Remove from list"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
