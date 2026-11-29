// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { loadWorkspace } from '@/lib/data/loadWorkspace'
import { generateStandupText } from '@/logic/standup'
import { standupSince } from '@/logic/asyncStandup'
import { loadActivity } from '@/server/agent/activity'

/** Today's standup, exactly as the agent would post it, read through the member's own session (RLS). */
export async function GET(): Promise<Response> {
  const session = await getSession()
  if (!session?.current) return Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const ws = session.current.workspace.id
  const db = await createClient()
  const [snap, { data: w }] = await Promise.all([loadWorkspace(ws), db.from('workspaces').select('timezone').eq('id', ws).single()])
  if (!snap) return Response.json({ error: 'NO_SPRINT' }, { status: 404 })
  const now = new Date()
  const tz = w?.timezone ?? 'UTC'
  const activity = await loadActivity(db, ws, standupSince(now, tz))
  return Response.json({ text: generateStandupText(snap.tasks, snap.team, snap.sprint, snap.escalations, now, tz, activity) }, { headers: { 'Cache-Control': 'no-store' } })
}
