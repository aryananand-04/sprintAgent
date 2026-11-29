// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { z } from 'zod'
import { getSession } from '@/lib/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildSprintReceipt } from '@/server/receipt'

/** A sprint's receipt, live, for any member. The service key is used only within the member's workspace. */
export async function GET(req: Request): Promise<Response> {
  const session = await getSession()
  if (!session?.current) return Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const sprint = z.guid().safeParse(new URL(req.url).searchParams.get('sprint'))
  if (!sprint.success) return Response.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const db = createAdminClient()
  const ws = session.current.workspace.id
  const [receipt, { data: shared }] = await Promise.all([
    buildSprintReceipt(db, ws, sprint.data),
    db.from('sprint_receipts').select('token').eq('workspace_id', ws).eq('sprint_id', sprint.data).is('revoked_at', null).maybeSingle(),
  ])
  if (!receipt) return Response.json({ error: 'NOT_FOUND' }, { status: 404 })
  return Response.json({ receipt, token: shared?.token ?? null }, { headers: { 'Cache-Control': 'no-store' } })
}
