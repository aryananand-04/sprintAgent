// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { can, type Role } from '@/lib/permissions'
import { requestWriteBack } from '@/server/trackers/jobs'

const Decision = z.enum(['ACT', 'ASK', 'ESCALATE'])

const Body = z.object({
  workspaceId: z.guid(),
  decisions: z.array(z.object({
    taskId: z.guid().nullable(),
    kind: z.enum(['triage', 'assign', 'rebalance', 'escalate', 'ad-hoc']),
    source: z.enum(['ai', 'rules']),
    decision: Decision.nullable(),
    rationale: z.string().min(1).max(2_000),
    payload: z.record(z.string(), z.unknown()).default({}),
  })).max(50).default([]),
})

/**
 * Agent decisions made in the app, written to the decision log (which users can't write directly
 * under RLS). Contributors+ may log decisions their client made.
 */
export async function POST(req: Request): Promise<Response> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims?.sub
  if (!userId) return Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const { workspaceId, decisions } = parsed.data

  // Role is read through RLS with the caller's own session.
  const { data: member } = await supabase.from('workspace_members').select('role')
    .eq('workspace_id', workspaceId).eq('user_id', userId).maybeSingle()
  const role = (member?.role ?? null) as Role | null
  if (!can(role, 'task:create')) return Response.json({ error: 'FORBIDDEN' }, { status: 403 })

  const admin = createAdminClient()

  if (decisions.length) {
    const { error } = await admin.from('decisions').insert(decisions.map((d) => ({
      workspace_id: workspaceId,
      task_id: d.taskId,
      kind: d.kind,
      source: d.source,
      decision: d.decision,
      rationale: d.rationale,
      payload: d.payload as never,
      actor_id: userId,
    })))
    if (error) return Response.json({ error: 'WRITE_FAILED' }, { status: 409 })
    // Triage made in the app is mirrored to GitHub issues (if the workspace opted in).
    const triaged = [...new Set(decisions.filter((d) => d.kind === 'triage' && d.taskId).map((d) => d.taskId as string))]
    await requestWriteBack(workspaceId, triaged).catch((e) => console.error('[trackers] write-back request', e))
  }

  return Response.json({ ok: true })
}
