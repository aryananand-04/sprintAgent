// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Runs against the local Supabase (npm run test:db).
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/db/database.types'
import { receiptByToken, receiptInput, revokeReceipt, shareReceipt } from './receipt'

const db = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })
let ws = ''
let sprint = ''
let user = ''

beforeAll(async () => {
  ws = (await db.from('workspaces').select('id').eq('slug', 'acme-demo').single()).data!.id
  sprint = (await db.from('sprints').select('id').eq('workspace_id', ws).eq('status', 'active').single()).data!.id
  user = (await db.from('workspace_members').select('user_id').eq('workspace_id', ws).eq('role', 'pm').single()).data!.user_id
})
afterAll(async () => { await db.from('sprint_receipts').delete().eq('workspace_id', ws) })

describe('receiptInput', () => {
  it('counts the sprint from the database, team totals only', async () => {
    const i = (await receiptInput(db, ws, sprint))!
    const { count: done } = await db.from('tasks').select('id', { count: 'exact', head: true }).eq('sprint_id', sprint).eq('status', 'done')
    expect(i.workspaceName).toBe('Acme Checkout')
    expect(i.shippedTickets).toBe(done)
    expect(i.lanes.ACT + i.lanes.ASK + i.lanes.ESCALATE).toBeGreaterThan(0) // seeded triage
    expect(i.agentActions).toBeGreaterThanOrEqual(i.lanes.ACT + i.lanes.ASK + i.lanes.ESCALATE)
    expect(JSON.stringify(i)).not.toMatch(/Ananya|Arjun/) // no names
  })
  it('refuses another workspace’s sprint', async () => {
    const other = (await db.from('workspaces').insert({ name: 'Receipt other', slug: `receipt-other-${Date.now()}` }).select('id').single()).data!.id
    expect(await receiptInput(db, other, sprint)).toBeNull()
    await db.from('workspaces').delete().eq('id', other)
  })
})

describe('sharing', () => {
  it('freezes a copy behind a token, keeps the link on re-share, and revoking ends it', async () => {
    const a = (await shareReceipt(db, ws, sprint, user))!
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{24}$/)
    expect((await receiptByToken(db, a.token))?.subtitle).toMatch(/^Acme Checkout · /)
    expect((await shareReceipt(db, ws, sprint, user))!.token).toBe(a.token)
    await revokeReceipt(db, ws, sprint)
    expect(await receiptByToken(db, a.token)).toBeNull()
    expect((await shareReceipt(db, ws, sprint, user))!.token).not.toBe(a.token) // a new link after revoking
  })
  it('rejects malformed tokens without a query', async () => {
    expect(await receiptByToken(db, "x' or 1=1")).toBeNull()
  })
})
