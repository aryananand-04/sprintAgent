// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a
import { describe, it, expect } from 'vitest'
import { crossSprintCalibration, firstTriage, heldLine, laneReport, median, type TriageEvent } from './calibration'

const at = (day: number, h = 9) => new Date(Date.UTC(2026, 10, day, h)).toISOString()

describe('laneReport', () => {
  it('ACT holds when work ships, misses when escalated later, waits otherwise', () => {
    const r = laneReport(
      [{ taskId: 'a', lane: 'ACT', at: at(1) }, { taskId: 'b', lane: 'ACT', at: at(1) }, { taskId: 'c', lane: 'ACT', at: at(1) }],
      [{ id: 'a', status: 'done' }, { id: 'b', status: 'in-progress' }, { id: 'c', status: 'in-progress' }],
      [{ taskId: 'b', createdAt: at(2), resolvedAt: null }, { taskId: 'c', createdAt: at(0), resolvedAt: at(0, 10) }],
      [],
    )
    expect(r.act).toMatchObject({ settled: 2, held: 1 }) // c's escalation was before the ACT
  })

  it('ASK holds when a person answers, misses when work goes ahead without an answer', () => {
    const r = laneReport(
      [{ taskId: 'a', lane: 'ASK', at: at(1) }, { taskId: 'b', lane: 'ASK', at: at(1) }, { taskId: 'c', lane: 'ASK', at: at(1) }, { taskId: 'd', lane: 'ASK', at: at(1) }],
      [{ id: 'a', status: 'triaged' }, { id: 'b', status: 'done' }, { id: 'c', status: 'backlog' }, { id: 'd', status: 'in-progress' }],
      [],
      [{ taskId: 'a', at: at(2), human: true }, { taskId: 'c', at: at(2), human: false }, { taskId: 'd', at: at(0), human: true }],
    )
    expect(r.ask).toMatchObject({ settled: 3, held: 1 }) // c: only the agent spoke; d: answer predates the question
  })

  it('ESCALATE reports resolution and median time, not accuracy', () => {
    const r = laneReport(
      [{ taskId: 'a', lane: 'ESCALATE', at: at(1) }, { taskId: 'b', lane: 'ESCALATE', at: at(1) }, { taskId: 'c', lane: 'ESCALATE', at: at(1) }, { taskId: 'z', lane: 'ESCALATE', at: at(1) }],
      [],
      [
        { taskId: 'a', createdAt: at(1), resolvedAt: at(1, 11) },
        { taskId: 'b', createdAt: at(1), resolvedAt: at(1, 15) },
        { taskId: 'c', createdAt: at(1), resolvedAt: null },
      ],
      [],
    )
    expect(r.escalate).toEqual({ total: 3, resolved: 2, medianHours: 4 })
  })

  it('nothing settled is an honest zero, with no claimed accuracy', () => {
    const r = laneReport([], [], [], [])
    expect(r.act).toEqual({ settled: 0, held: 0, lower: 0 })
    expect(heldLine(r.act)).toBeNull()
    expect(heldLine({ settled: 50, held: 42, lower: 0.7 })).toBe('84% held (42 of 50)')
  })
})

describe('crossSprintCalibration', () => {
  it('uses each ticket’s first triage and buckets it by sprint', () => {
    const triage: TriageEvent[] = [
      { taskId: 'a', lane: 'ASK', at: at(2) },
      { taskId: 'a', lane: 'ACT', at: at(3) }, // re-triaged after the answer: same ticket
      { taskId: 'b', lane: 'ACT', at: at(16) },
    ]
    expect(firstTriage(triage).map((e) => e.lane)).toEqual(['ASK', 'ACT'])
    const r = crossSprintCalibration(
      [{ id: 's2', name: 'Sprint 2', startDate: '2026-11-15', endDate: '2026-11-28' }, { id: 's1', name: 'Sprint 1', startDate: '2026-11-01', endDate: '2026-11-14' }],
      triage,
      [{ id: 'a', status: 'done' }, { id: 'b', status: 'done' }],
      [],
      [{ taskId: 'a', at: at(2, 12), human: true }],
    )
    expect(r.sprints.map((s) => s.name)).toEqual(['Sprint 1', 'Sprint 2'])
    expect(r.sprints[0]).toMatchObject({ ask: { settled: 1, held: 1 }, act: { settled: 0 } })
    expect(r.sprints[1]).toMatchObject({ act: { settled: 1, held: 1 } })
    expect(r.overall.act.held + r.overall.ask.held).toBe(2)
  })
})

describe('median', () => {
  it('handles odd, even and empty', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(median([])).toBeNull()
  })
})
