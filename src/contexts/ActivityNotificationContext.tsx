import { useEffect } from 'react'
import { toast } from 'sonner'
import { supabase, isRealtimeEnabled } from '../utils/supabase'
import { useAuth } from './AuthContext'

export function ActivityNotificationProvider({ children }: { children: React.ReactNode }) {
	const { user, devBypass } = useAuth()

	useEffect(() => {
		if (devBypass || !user || !isRealtimeEnabled()) return

		const channel = supabase
			.channel('activity-notifications')
			.on(
				'postgres_changes',
				{ event: 'INSERT', schema: 'public', table: 'activity_logs' },
				(payload) => {
					const row = payload.new as { action_type?: string; entity_type?: string; description?: string; entity_name?: string }
					const msg = row.description ?? `${row.action_type ?? 'Activity'} ${row.entity_type ?? ''}${row.entity_name ? `: ${row.entity_name}` : ''}`
					toast(msg, { duration: 4000 })
				}
			)
			.subscribe()

		return () => {
			supabase.removeChannel(channel)
		}
	}, [user, devBypass])

	return <>{children}</>
}
