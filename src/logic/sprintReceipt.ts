// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a

/**
 * The Sprint Receipt: an itemised end-of-sprint summary of the admin the agent did, meant to be
 * shared. Team-level numbers only: no names, no ticket titles, no sprint goal, so a public link
 * can't leak who did what or what's being built.
 */
export interface ReceiptInput {
  workspaceName: string
  sprintName: string
  startDate: string // YYYY-MM-DD
  endDate: string
  committedPoints: number
  shippedPoints: number
  shippedTickets: number
  lanes: { ACT: number; ASK: number; ESCALATE: number }
  answered: number
  escalations: { raised: number; resolved: number; medianHours: number | null }
  standups: number
  agentActions: number
  /** Licence promotions in the sprint, already phrased: "Bug · assign work → Act". */
  earned: string[]
}

export interface ReceiptLine { label: string; value: string; indent?: boolean }
export interface Receipt {
  title: string
  subtitle: string
  period: string
  lines: ReceiptLine[]
  earned: string[]
  total: ReceiptLine
  note: string
}

const n = (x: number) => x.toLocaleString('en-US')
const plural = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`

export function formatPeriod(start: string, end: string): string {
  const fmt = (d: string, withYear: boolean) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC', ...(withYear && { year: 'numeric' }) })
  return `${fmt(start, false)} – ${fmt(end, true)}`
}

export function formatHours(h: number | null): string {
  if (h === null) return '–'
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h < 10 ? h.toFixed(1) : Math.round(h)} h`
}

/** One plain, true line about the sprint. Deadpan, never a joke at anyone's expense. */
export function receiptNote(i: ReceiptInput): string {
  if (i.shippedTickets === 0) return 'Nothing shipped yet. The receipt will wait.'
  if (i.escalations.raised === 0) return 'No escalations. A calm sprint, or a well-written backlog.'
  if (i.standups > 0) return `${plural(i.standups, 'standup')} posted. Nobody stood.`
  if (i.committedPoints > 0 && i.shippedPoints >= i.committedPoints) return 'Shipped what was committed.'
  return 'Itemised for the retro.'
}

export function buildReceipt(i: ReceiptInput): Receipt {
  const triaged = i.lanes.ACT + i.lanes.ASK + i.lanes.ESCALATE
  const lines: ReceiptLine[] = [
    { label: 'Tickets shipped', value: n(i.shippedTickets) },
    { label: 'Points shipped', value: i.committedPoints ? `${n(i.shippedPoints)} / ${n(i.committedPoints)}` : n(i.shippedPoints) },
    { label: 'Tickets triaged by the agent', value: n(triaged) },
    { label: 'Assigned (ACT)', value: n(i.lanes.ACT), indent: true },
    { label: 'One question asked (ASK)', value: n(i.lanes.ASK), indent: true },
    { label: 'Sent to a person (ESCALATE)', value: n(i.lanes.ESCALATE), indent: true },
    { label: 'Questions answered', value: n(i.answered) },
    { label: 'Escalations resolved', value: i.escalations.raised ? `${n(i.escalations.resolved)} / ${n(i.escalations.raised)}` : '0' },
    { label: 'Median time to decide', value: formatHours(i.escalations.medianHours) },
    { label: 'Standups posted', value: n(i.standups) },
  ]
  return {
    title: 'Sprint receipt',
    subtitle: `${i.workspaceName} · ${i.sprintName}`,
    period: formatPeriod(i.startDate, i.endDate),
    lines,
    earned: i.earned,
    total: { label: 'Admin done by the agent', value: plural(i.agentActions, 'action') },
    note: receiptNote(i),
  }
}

/** Plain text, for pasting into Slack or a retro doc. Fixed-width columns. */
export function receiptText(r: Receipt, width = 44): string {
  const row = (l: ReceiptLine) => {
    const label = `${l.indent ? '  ' : ''}${l.label}`
    return `${label}${' '.repeat(Math.max(1, width - label.length - l.value.length))}${l.value}`
  }
  const rule = '-'.repeat(width)
  return [
    r.title.toUpperCase(), r.subtitle, r.period, rule,
    ...r.lines.map(row),
    ...(r.earned.length ? [rule, 'Autonomy earned', ...r.earned.map((e) => `  ${e}`)] : []),
    rule, row(r.total), '', r.note,
  ].join('\n')
}
