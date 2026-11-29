// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a
import type { AgentDecision, TaskStatus } from '../types'
import { wilson } from './earnedAutonomy'

/**
 * How the agent's triage lanes held up, measured from what happened afterwards (not from what the
 * agent says about itself):
 * - ACT held if the work shipped without being escalated later; it missed if it was escalated later.
 * - ASK held if a person answered the question; it missed if work went ahead with no answer, meaning
 *   the question wasn't needed.
 * - ESCALATE has no right or wrong here (a person decides by design): we report how many were
 *   resolved and how long that took.
 * Anything not yet settled either way is left out.
 */
export interface TriageEvent { taskId: string; lane: AgentDecision; at: string }
export interface TaskOutcome { id: string; status: TaskStatus }
export interface EscalationEvent { taskId: string | null; createdAt: string; resolvedAt: string | null }
export interface CommentEvent { taskId: string; at: string; human: boolean }
export interface SprintWindow { id: string; name: string; startDate: string; endDate: string }

export interface LaneScore { settled: number; held: number; lower: number }
export interface LaneReport {
  act: LaneScore
  ask: LaneScore
  escalate: { total: number; resolved: number; medianHours: number | null }
}
export interface SprintLaneReport extends LaneReport { sprintId: string; name: string }

const score = (held: number, settled: number): LaneScore => ({ settled, held, lower: wilson(held, settled).lower })

export function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** The first agent triage per task: later re-triage (e.g. after an answer) is the same ticket's story. */
export function firstTriage(events: TriageEvent[]): TriageEvent[] {
  const first = new Map<string, TriageEvent>()
  for (const e of events) {
    const cur = first.get(e.taskId)
    if (!cur || e.at < cur.at) first.set(e.taskId, e)
  }
  return [...first.values()]
}

export function laneReport(
  triage: TriageEvent[], tasks: TaskOutcome[], escalations: EscalationEvent[], comments: CommentEvent[],
): LaneReport {
  const status = new Map(tasks.map((t) => [t.id, t.status]))
  let actHeld = 0, actSettled = 0, askHeld = 0, askSettled = 0
  const hours: number[] = []
  let escTotal = 0, escResolved = 0

  for (const e of triage) {
    const later = (at: string) => at >= e.at
    if (e.lane === 'ACT') {
      const escalated = escalations.some((x) => x.taskId === e.taskId && later(x.createdAt))
      if (escalated) actSettled++
      else if (status.get(e.taskId) === 'done') { actSettled++; actHeld++ }
    } else if (e.lane === 'ASK') {
      const answered = comments.some((c) => c.taskId === e.taskId && c.human && later(c.at))
      const wentAhead = ['in-progress', 'done'].includes(status.get(e.taskId) ?? '')
      if (answered) { askSettled++; askHeld++ } else if (wentAhead) askSettled++
    } else {
      const esc = escalations.filter((x) => x.taskId === e.taskId && x.createdAt >= new Date(Date.parse(e.at) - 60_000).toISOString())
      if (!esc.length) continue
      escTotal++
      const done = esc.find((x) => x.resolvedAt)
      if (done) { escResolved++; hours.push((Date.parse(done.resolvedAt!) - Date.parse(done.createdAt)) / 3_600_000) }
    }
  }
  return {
    act: score(actHeld, actSettled),
    ask: score(askHeld, askSettled),
    escalate: { total: escTotal, resolved: escResolved, medianHours: median(hours) },
  }
}

/** One report per sprint (by when the agent triaged), oldest first, plus the whole record. */
export function crossSprintCalibration(
  sprints: SprintWindow[], triage: TriageEvent[], tasks: TaskOutcome[], escalations: EscalationEvent[], comments: CommentEvent[],
): { overall: LaneReport; sprints: SprintLaneReport[] } {
  const first = firstTriage(triage)
  const ordered = [...sprints].sort((a, b) => a.startDate.localeCompare(b.startDate))
  return {
    overall: laneReport(first, tasks, escalations, comments),
    sprints: ordered.map((s) => {
      const inSprint = first.filter((e) => e.at.slice(0, 10) >= s.startDate && e.at.slice(0, 10) <= s.endDate)
      return { sprintId: s.id, name: s.name, ...laneReport(inSprint, tasks, escalations, comments) }
    }),
  }
}

/** "84% held (42 of 50)" or null with nothing settled. */
export function heldLine(s: LaneScore): string | null {
  return s.settled ? `${Math.round((s.held / s.settled) * 100)}% held (${s.held} of ${s.settled})` : null
}
