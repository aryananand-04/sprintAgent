// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/db/database.types'
import { linkedIssueUrls } from '@/logic/github'

type Db = SupabaseClient<Database>

export interface GhPull {
  number: number
  title: string
  body?: string | null
  html_url: string
  merged?: boolean
  draft?: boolean
  user?: { login: string } | null
}

/** The activity a pull request event means, if any. Drafts count once they're ready for review. */
export function pullActivityKind(action: string | undefined, pr: GhPull): 'pr_opened' | 'pr_merged' | null {
  if (action === 'closed') return pr.merged ? 'pr_merged' : null
  if ((action === 'opened' || action === 'reopened') && !pr.draft) return 'pr_opened'
  if (action === 'ready_for_review') return 'pr_opened'
  return null
}

/**
 * Records a pull request against the tickets it mentions (#12, fixes #12, owner/repo#12), under each
 * ticket's assignee. Redeliveries are absorbed by the (task, kind, url) unique key. Returns rows written.
 */
export async function recordPullRequest(db: Db, ws: string, repoFullName: string, action: string | undefined, pr: GhPull): Promise<number> {
  const kind = pullActivityKind(action, pr)
  if (!kind) return 0
  const urls = linkedIssueUrls(`${pr.title}\n${pr.body ?? ''}`, repoFullName)
  if (!urls.length) return 0
  const { data: tasks, error } = await db.from('tasks').select('id, assignee_id').eq('workspace_id', ws).in('external_ref', urls)
  if (error) throw error
  if (!tasks?.length) return 0
  const title = `#${pr.number} ${pr.title}`.slice(0, 200)
  const { data, error: e } = await db.from('task_activity').upsert(
    tasks.map((t) => ({ workspace_id: ws, task_id: t.id, member_id: t.assignee_id, kind, title, url: pr.html_url, actor: pr.user ? `@${pr.user.login}` : null })),
    { onConflict: 'task_id,kind,url', ignoreDuplicates: true },
  ).select('id')
  if (e) throw e
  return data?.length ?? 0
}
