// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { crossSprintCalibration, type TriageEvent } from '@/logic/calibration'

const SPRINTS = 6
const PAGE = 1_000
const MAX = 20_000

/**
 * How the agent's ACT / ASK / ESCALATE calls held up over the last six sprints, from what happened
 * afterwards. Read through the member's own session, so RLS applies.
 */
export async function GET(): Promise<Response> {
  const session = await getSession()
  if (!session?.current) return Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const db = await createClient()
  const ws = session.current.workspace.id

  const { data: sprints, error } = await db.from('sprints').select('id, name, start_date, end_date')
    .eq('workspace_id', ws).in('status', ['active', 'archived']).order('start_date', { ascending: false }).limit(SPRINTS)
  if (error) return Response.json({ error: 'READ_FAILED' }, { status: 500 })
  if (!sprints?.length) return Response.json({ overall: null, sprints: [] })
  const since = sprints.at(-1)!.start_date

  const triage: TriageEvent[] = []
  for (let from = 0; from < MAX; from += PAGE) {
    const { data, error: e } = await db.from('decisions').select('subject_id, decision, created_at')
      .eq('workspace_id', ws).eq('kind', 'triage').in('source', ['ai', 'rules']).not('decision', 'is', null).not('subject_id', 'is', null)
      .gte('created_at', since).order('chain_index').range(from, from + PAGE - 1)
    if (e) return Response.json({ error: 'READ_FAILED' }, { status: 500 })
    for (const d of data ?? []) triage.push({ taskId: d.subject_id!, lane: d.decision!, at: d.created_at })
    if (!data || data.length < PAGE) break
  }

  // Tasks by id (a ticket may be older than the sprints it was triaged in), in chunks the URL can carry.
  const ids = [...new Set(triage.map((t) => t.taskId))]
  const chunks = Array.from({ length: Math.ceil(ids.length / 200) }, (_, i) => ids.slice(i * 200, i * 200 + 200))
  const [taskPages, escalations, comments] = await Promise.all([
    Promise.all(chunks.map((c) => db.from('tasks').select('id, status').in('id', c))),
    db.from('escalations').select('task_id, created_at, resolved_at').eq('workspace_id', ws).gte('created_at', since).limit(MAX),
    db.from('task_comments').select('task_id, created_at, author_name').eq('workspace_id', ws).gte('created_at', since).limit(MAX),
  ])
  const tasks = { data: taskPages.flatMap((p) => p.data ?? []), error: taskPages.find((p) => p.error)?.error }
  if (tasks.error || escalations.error || comments.error) return Response.json({ error: 'READ_FAILED' }, { status: 500 })

  return Response.json(crossSprintCalibration(
    sprints.map((s) => ({ id: s.id, name: s.name, startDate: s.start_date, endDate: s.end_date })),
    triage,
    (tasks.data ?? []).map((t) => ({ id: t.id, status: t.status })),
    (escalations.data ?? []).map((e) => ({ taskId: e.task_id, createdAt: e.created_at, resolvedAt: e.resolved_at })),
    (comments.data ?? []).map((c) => ({ taskId: c.task_id, at: c.created_at, human: c.author_name !== 'Agent' })),
  ), { headers: { 'Cache-Control': 'no-store' } })
}
