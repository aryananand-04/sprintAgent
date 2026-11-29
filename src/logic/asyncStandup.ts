// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a
import type { Task } from '../types'

/** What happened to a task (status changes by trigger, linked PRs from GitHub). */
export interface ActivityItem {
  taskId: string
  memberId: string | null
  kind: 'started' | 'blocked' | 'finished' | 'pr_opened' | 'pr_merged'
  title: string | null
  at: string
}

const zoneDay = (now: Date, tz: string) => {
  try { return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz }).format(now) } catch { return now.toUTCString().slice(0, 3) }
}

/** "Yesterday" starts at the previous working day's standup: Friday's on a Monday, else 24 hours ago. */
export function standupSince(now: Date, timeZone = 'UTC'): Date {
  const day = zoneDay(now, timeZone)
  const hours = day === 'Mon' ? 72 : day === 'Sun' ? 48 : 24
  return new Date(now.getTime() - hours * 3_600_000)
}

// Most telling first: one line per task.
const RANK: Record<ActivityItem['kind'], number> = { pr_merged: 0, finished: 1, pr_opened: 2, started: 3, blocked: 4 }
export const taskKey = (title: string) => title.split(':')[0].trim()

function line(a: ActivityItem, task: Pick<Task, 'title'> | undefined): string {
  const key = task ? taskKey(task.title) : 'a task'
  switch (a.kind) {
    case 'pr_merged': return `Merged ${a.title ?? 'a PR'} (${key})`
    case 'pr_opened': return `Opened ${a.title ?? 'a PR'} (${key})`
    case 'finished': return `Finished ${key}`
    case 'started': return `Started ${key}`
    case 'blocked': return `Got blocked on ${key}`
  }
}

/** A person's "Yesterday", from activity on their tickets since `since`. At most `max` lines. */
export function yesterdayFor(memberId: string, activity: ActivityItem[], tasks: Pick<Task, 'id' | 'title'>[], since: Date, max = 5): string[] {
  const best = new Map<string, ActivityItem>()
  for (const a of activity) {
    if (a.memberId !== memberId || Date.parse(a.at) < since.getTime()) continue
    const cur = best.get(a.taskId)
    if (!cur || RANK[a.kind] < RANK[cur.kind] || (RANK[a.kind] === RANK[cur.kind] && a.at > cur.at)) best.set(a.taskId, a)
  }
  return [...best.values()]
    .sort((x, y) => RANK[x.kind] - RANK[y.kind] || y.at.localeCompare(x.at))
    .slice(0, max)
    .map((a) => line(a, tasks.find((t) => t.id === a.taskId)))
}
