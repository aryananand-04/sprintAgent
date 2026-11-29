// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a
import { describe, it, expect } from 'vitest'
import { buildReceipt, formatHours, formatPeriod, receiptNote, receiptText, type ReceiptInput } from './sprintReceipt'

const input = (over: Partial<ReceiptInput> = {}): ReceiptInput => ({
  workspaceName: 'Acme', sprintName: 'Sprint 23', startDate: '2026-11-15', endDate: '2026-11-28',
  committedPoints: 40, shippedPoints: 34, shippedTickets: 14,
  lanes: { ACT: 12, ASK: 6, ESCALATE: 4 }, answered: 5,
  escalations: { raised: 4, resolved: 4, medianHours: 3.24 }, standups: 0, agentActions: 1_204,
  earned: ['Bug · assign work → Act'], ...over,
})

describe('buildReceipt', () => {
  it('itemises the sprint with team-level numbers only', () => {
    const r = buildReceipt(input())
    expect(r.subtitle).toBe('Acme · Sprint 23')
    expect(r.period).toBe('Nov 15 – Nov 28, 2026')
    expect(r.lines.find((l) => l.label === 'Points shipped')?.value).toBe('34 / 40')
    expect(r.lines.find((l) => l.label === 'Tickets triaged by the agent')?.value).toBe('22')
    expect(r.lines.find((l) => l.label === 'Escalations resolved')?.value).toBe('4 / 4')
    expect(r.total.value).toBe('1,204 actions')
  })
  it('reads sensibly with nothing in it', () => {
    const r = buildReceipt(input({ committedPoints: 0, shippedPoints: 0, shippedTickets: 0, escalations: { raised: 0, resolved: 0, medianHours: null }, agentActions: 1, earned: [] }))
    expect(r.lines.find((l) => l.label === 'Points shipped')?.value).toBe('0')
    expect(r.lines.find((l) => l.label === 'Escalations resolved')?.value).toBe('0')
    expect(r.lines.find((l) => l.label === 'Median time to decide')?.value).toBe('–')
    expect(r.total.value).toBe('1 action')
  })
})

describe('receiptNote', () => {
  it('picks one true line', () => {
    expect(receiptNote(input({ shippedTickets: 0 }))).toMatch(/Nothing shipped/)
    expect(receiptNote(input({ escalations: { raised: 0, resolved: 0, medianHours: null } }))).toMatch(/No escalations/)
    expect(receiptNote(input({ standups: 1 }))).toBe('1 standup posted. Nobody stood.')
    expect(receiptNote(input({ shippedPoints: 40 }))).toBe('Shipped what was committed.')
    expect(receiptNote(input())).toBe('Itemised for the retro.')
  })
})

describe('formatting', () => {
  it('hours and periods', () => {
    expect(formatHours(0.2)).toBe('12 min')
    expect(formatHours(3.24)).toBe('3.2 h')
    expect(formatHours(30.4)).toBe('30 h')
    expect(formatPeriod('2026-12-28', '2027-01-10')).toBe('Dec 28 – Jan 10, 2027')
  })
  it('plain text lines up in columns', () => {
    const text = receiptText(buildReceipt(input()))
    const rows = text.split('\n').slice(3).filter((l) => /\d( actions)?$/.test(l))
    expect(new Set(rows.map((l) => l.length))).toEqual(new Set([44]))
    expect(text).toContain('Autonomy earned\n  Bug · assign work → Act')
    expect(text.endsWith('Itemised for the retro.')).toBe(true)
  })
})
