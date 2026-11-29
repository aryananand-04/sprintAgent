// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { z } from 'zod'
import { getSession } from '@/lib/session'
import { can } from '@/lib/permissions'
import { createAdminClient } from '@/lib/supabase/admin'
import { revokeReceipt, shareReceipt } from '@/server/receipt'

async function pm(): Promise<{ error: Response } | { ws: string; userId: string }> {
  const session = await getSession()
  if (!session?.current) return { error: Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) }
  if (!can(session.current.role, 'task:manage')) return { error: Response.json({ error: 'FORBIDDEN' }, { status: 403 }) }
  return { ws: session.current.workspace.id, userId: session.user.id }
}

/** PM+ shares a sprint's receipt: a frozen copy behind an unguessable link. */
export async function POST(req: Request): Promise<Response> {
  const ctx = await pm()
  if ('error' in ctx) return ctx.error
  const body = z.object({ sprintId: z.guid() }).safeParse(await req.json().catch(() => null))
  if (!body.success) return Response.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const shared = await shareReceipt(createAdminClient(), ctx.ws, body.data.sprintId, ctx.userId)
  if (!shared) return Response.json({ error: 'NOT_FOUND' }, { status: 404 })
  return Response.json({ token: shared.token, path: `/r/${shared.token}` })
}

/** Stops sharing: the link stops working at once. */
export async function DELETE(req: Request): Promise<Response> {
  const ctx = await pm()
  if ('error' in ctx) return ctx.error
  const sprint = z.guid().safeParse(new URL(req.url).searchParams.get('sprint'))
  if (!sprint.success) return Response.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  await revokeReceipt(createAdminClient(), ctx.ws, sprint.data)
  return Response.json({ ok: true })
}
