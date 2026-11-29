// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import 'server-only'
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/db/database.types'
import { firstTriage, median } from '@/logic/calibration'
import { ACTIONS, LEVEL_NAMES, type Level, type LicensedAction } from '@/logic/earnedAutonomy'
import { buildReceipt, type Receipt, type ReceiptInput } from '@/logic/sprintReceipt'

type Db = SupabaseClient<Database>

/** Escalations the sprint rollover closed automatically weren't decided by anyone. */
const AUTO_CLOSED = 'Closed at sprint end'
const LIMIT = 20_000

/**
 * Gathers one sprint's numbers. Pass a service client only after checking the caller belongs to `ws`;
 * every query is scoped to it. Null when the sprint isn't this workspace's.
 */
export async function receiptInput(db: Db, ws: string, sprintId: string, now = new Date()): Promise<ReceiptInput | null> {
  const [{ data: sprint }, { data: workspace }] = await Promise.all([
    db.from('sprints').select('id, name, start_date, end_date, committed_points, status').eq('workspace_id', ws).eq('id', sprintId).maybeSingle(),
    db.from('workspaces').select('name').eq('id', ws).single(),
  ])
  if (!sprint || !workspace) return null
  const from = `${sprint.start_date}T00:00:00Z`
  const endOfSprint = new Date(Date.parse(`${sprint.end_date}T00:00:00Z`) + 86_400_000)
  const to = (sprint.status === 'active' && now < endOfSprint ? now : endOfSprint).toISOString()

  const [done, triage, actions, escalations, standups, licences] = await Promise.all([
    db.from('tasks').select('story_points').eq('workspace_id', ws).eq('sprint_id', sprintId).eq('status', 'done').limit(LIMIT),
    db.from('decisions').select('subject_id, decision, created_at').eq('workspace_id', ws).eq('kind', 'triage')
      .in('source', ['ai', 'rules']).not('decision', 'is', null).not('subject_id', 'is', null).gte('created_at', from).lt('created_at', to).limit(LIMIT),
    db.from('decisions').select('id', { count: 'exact', head: true }).eq('workspace_id', ws).in('source', ['ai', 'rules']).gte('created_at', from).lt('created_at', to),
    db.from('escalations').select('created_at, resolved_at, resolution').eq('workspace_id', ws).gte('created_at', from).lt('created_at', to).limit(LIMIT),
    db.from('outbox').select('id', { count: 'exact', head: true }).eq('workspace_id', ws).eq('event', 'standup').gte('created_at', from).lt('created_at', to),
    db.from('decisions').select('payload').eq('workspace_id', ws).eq('kind', 'license').eq('source', 'rules').gte('created_at', from).lt('created_at', to).limit(100),
  ])
  for (const r of [done, triage, actions, escalations, standups, licences]) if (r.error) throw r.error

  const first = firstTriage((triage.data ?? []).map((d) => ({ taskId: d.subject_id!, lane: d.decision!, at: d.created_at })))
  const lanes = { ACT: 0, ASK: 0, ESCALATE: 0 }
  for (const t of first) lanes[t.lane]++

  // ASK tickets a person answered (a comment by anyone but the agent, after the question).
  const asks = first.filter((t) => t.lane === 'ASK')
  let answered = 0
  if (asks.length) {
    const { data: comments, error } = await db.from('task_comments').select('task_id, created_at, author_name')
      .eq('workspace_id', ws).in('task_id', asks.slice(0, 500).map((a) => a.taskId)).neq('author_name', 'Agent')
    if (error) throw error
    answered = asks.filter((a) => (comments ?? []).some((c) => c.task_id === a.taskId && c.created_at >= a.at)).length
  }

  const decided = (escalations.data ?? []).filter((e) => e.resolved_at && e.resolution !== AUTO_CLOSED)
  const earned = (licences.data ?? []).flatMap((d) => {
    const p = d.payload as { taskType?: string; action?: LicensedAction; from?: number; to?: number }
    if (!p.taskType || !p.action || !(p.action in ACTIONS) || p.to === undefined || p.from === undefined || p.to <= p.from) return []
    return [`${p.taskType[0].toUpperCase()}${p.taskType.slice(1)} · ${ACTIONS[p.action].label.toLowerCase()} → ${LEVEL_NAMES[p.to as Level]}`]
  })

  return {
    workspaceName: workspace.name,
    sprintName: sprint.name,
    startDate: sprint.start_date,
    endDate: sprint.end_date,
    committedPoints: sprint.committed_points,
    shippedPoints: (done.data ?? []).reduce((s, t) => s + (t.story_points ?? 2), 0),
    shippedTickets: done.data?.length ?? 0,
    lanes,
    answered,
    escalations: {
      raised: escalations.data?.length ?? 0,
      resolved: decided.length,
      medianHours: median(decided.map((e) => (Date.parse(e.resolved_at!) - Date.parse(e.created_at)) / 3_600_000)),
    },
    standups: standups.count ?? 0,
    agentActions: actions.count ?? 0,
    earned: [...new Set(earned)],
  }
}

export async function buildSprintReceipt(db: Db, ws: string, sprintId: string, now = new Date()): Promise<Receipt | null> {
  const input = await receiptInput(db, ws, sprintId, now)
  return input && buildReceipt(input)
}

/** 22+ url-safe characters: unguessable, and the format the table checks. */
export const newReceiptToken = () => randomBytes(18).toString('base64url')

/** Shares a sprint's receipt as it is now. Sharing again refreshes the numbers and keeps the link. */
export async function shareReceipt(db: Db, ws: string, sprintId: string, userId: string): Promise<{ token: string } | null> {
  const receipt = await buildSprintReceipt(db, ws, sprintId)
  if (!receipt) return null
  const { data: live } = await db.from('sprint_receipts').select('id, token').eq('sprint_id', sprintId).is('revoked_at', null).maybeSingle()
  if (live) {
    const { error } = await db.from('sprint_receipts').update({ receipt: receipt as never }).eq('id', live.id)
    if (error) throw error
    return { token: live.token }
  }
  const token = newReceiptToken()
  const { error } = await db.from('sprint_receipts').insert({ workspace_id: ws, sprint_id: sprintId, token, receipt: receipt as never, created_by: userId })
  if (error) throw error
  return { token }
}

export async function revokeReceipt(db: Db, ws: string, sprintId: string): Promise<void> {
  const { error } = await db.from('sprint_receipts').update({ revoked_at: new Date().toISOString() })
    .eq('workspace_id', ws).eq('sprint_id', sprintId).is('revoked_at', null)
  if (error) throw error
}

/** The public page's only read: a live (not revoked) receipt by token. */
export async function receiptByToken(db: Db, token: string): Promise<Receipt | null> {
  if (!/^[A-Za-z0-9_-]{22,64}$/.test(token)) return null
  const { data } = await db.from('sprint_receipts').select('receipt').eq('token', token).is('revoked_at', null).maybeSingle()
  return (data?.receipt as unknown as Receipt) ?? null
}
