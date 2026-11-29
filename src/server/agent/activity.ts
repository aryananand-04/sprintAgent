// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/db/database.types'
import type { ActivityItem } from '@/logic/asyncStandup'

/** Activity since a moment (for "Yesterday"), newest first, bounded. */
export async function loadActivity(db: SupabaseClient<Database>, ws: string, since: Date): Promise<ActivityItem[]> {
  const { data, error } = await db.from('task_activity').select('task_id, member_id, kind, title, at')
    .eq('workspace_id', ws).gte('at', since.toISOString()).order('at', { ascending: false }).limit(2_000)
  if (error) throw error
  return (data ?? []).map((a) => ({ taskId: a.task_id, memberId: a.member_id, kind: a.kind, title: a.title, at: a.at }))
}
