// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Runs against the local Supabase (npm run test:db). Uses its own throwaway workspace.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/db/database.types'
import { loadActivity } from '@/server/agent/activity'
import { pullActivityKind, recordPullRequest } from './pulls'

const db = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })
let ws = '', member = '', task = ''
const issue = 'https://github.com/acme/api/issues/12'
const pr = { number: 41, title: 'Add limiter', body: 'Fixes #12', html_url: 'https://github.com/acme/api/pull/41', merged: true, user: { login: 'mei' } }

beforeAll(async () => {
  ws = (await db.from('workspaces').insert({ name: 'Activity test', slug: `activity-test-${Date.now()}` }).select('id').single()).data!.id
  member = (await db.from('team_members').insert({ workspace_id: ws, name: 'Mei', initials: 'ML', title: 'Engineer', color: '#000' }).select('id').single()).data!.id
  task = (await db.from('tasks').insert({ workspace_id: ws, title: 'API-2: Rate limit', type: 'bug', impact: 3, effort: 2, risk: 2, clarity: 4, assignee_id: member, status: 'assigned', external_ref: issue }).select('id').single()).data!.id
})
afterAll(async () => { await db.from('workspaces').delete().eq('id', ws) })

describe('task activity', () => {
  it('status changes are recorded by trigger, under the assignee', async () => {
    await db.from('tasks').update({ status: 'in-progress' }).eq('id', task)
    await db.from('tasks').update({ title: 'API-2: Rate limit (renamed)' }).eq('id', task) // not a status change
    const rows = await loadActivity(db, ws, new Date(Date.now() - 60_000))
    expect(rows).toEqual([expect.objectContaining({ taskId: task, memberId: member, kind: 'started' })])
  })

  it('a merged PR that mentions the issue is recorded once, however often GitHub redelivers', async () => {
    expect(await recordPullRequest(db, ws, 'acme/api', 'closed', pr)).toBe(1)
    expect(await recordPullRequest(db, ws, 'acme/api', 'closed', pr)).toBe(0)
    const merged = (await loadActivity(db, ws, new Date(Date.now() - 60_000))).filter((a) => a.kind === 'pr_merged')
    expect(merged).toEqual([expect.objectContaining({ taskId: task, memberId: member, title: '#41 Add limiter' })])
  })

  it('ignores unmerged closes, drafts and PRs that mention nothing we track', async () => {
    expect(await recordPullRequest(db, ws, 'acme/api', 'closed', { ...pr, merged: false })).toBe(0)
    expect(await recordPullRequest(db, ws, 'acme/api', 'opened', { ...pr, body: 'See #99' })).toBe(0)
    expect(pullActivityKind('opened', { ...pr, draft: true })).toBeNull()
    expect(pullActivityKind('ready_for_review', pr)).toBe('pr_opened')
    expect(pullActivityKind('edited', pr)).toBeNull()
  })
})
