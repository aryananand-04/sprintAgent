// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useEffect, useState } from 'react'
import { heldLine, type LaneReport, type LaneScore, type SprintLaneReport } from '../../logic/calibration'

type Report = { overall: LaneReport | null; sprints: SprintLaneReport[] }

const pct = (s: LaneScore) => (s.settled ? `${Math.round((s.held / s.settled) * 100)}%` : '–')
const measured = (xs: SprintLaneReport[]) => xs.filter((s) => s.act.settled || s.ask.settled || s.escalate.total)
const hours = (h: number | null) => (h === null ? '' : h < 1 ? ` · median ${Math.round(h * 60)} min` : ` · median ${h.toFixed(1)} h`)

/**
 * How the agent's ACT / ASK / ESCALATE calls held up, sprint by sprint, measured from what happened
 * afterwards (server-computed; see logic/calibration).
 */
export function TriageCalibration() {
  const [r, setR] = useState<Report | null | 'error'>(null)
  useEffect(() => {
    fetch('/api/calibration').then((x) => (x.ok ? x.json() : 'error')).then(setR).catch(() => setR('error'))
  }, [])

  return (
    <section aria-labelledby="calibration-heading" data-feature-id="calibration-section" className="rounded-md border border-[var(--border)] bg-[var(--muted)] p-3.5">
      <h2 id="calibration-heading" className="label mb-1">How the agent’s calls held up</h2>
      <p className="mb-3 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
        ACT held if the work shipped without being escalated later. ASK held if someone answered the question rather than going ahead without it. Escalations are a person’s call by design, so they show how quickly they were resolved. Open tickets wait until they settle.
      </p>
      {r === null ? (
        <p className="text-[11px] text-[var(--muted-foreground)]">Adding it up…</p>
      ) : r === 'error' ? (
        <p className="text-[11px] text-[var(--muted-foreground)]">Couldn’t load this just now.</p>
      ) : !r.overall ? (
        <p className="text-[11px] text-[var(--muted-foreground)]">Nothing to measure until the first sprint has some triaged work.</p>
      ) : (
        <>
          <dl className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {([['ACT', r.overall.act, 'var(--act)'], ['ASK', r.overall.ask, 'var(--warn)']] as const).map(([lane, s, color]) => (
              <div key={lane} className="rounded border border-[var(--border)] bg-[var(--card)] px-2.5 py-2">
                <dt className="font-mono text-[9px] font-extrabold tracking-wider" style={{ color }}>{lane}</dt>
                <dd className="mt-0.5 text-[12px] font-semibold text-[var(--foreground)]">{heldLine(s) ?? 'Nothing settled yet'}</dd>
                {s.settled > 0 && <dd className="text-[10px] text-[var(--muted-foreground)]">At least {Math.round(s.lower * 100)}% at 95% confidence</dd>}
              </div>
            ))}
            <div className="rounded border border-[var(--border)] bg-[var(--card)] px-2.5 py-2">
              <dt className="font-mono text-[9px] font-extrabold tracking-wider text-[var(--crit)]">ESC</dt>
              <dd className="mt-0.5 text-[12px] font-semibold text-[var(--foreground)]">
                {r.overall.escalate.total ? `${r.overall.escalate.resolved} of ${r.overall.escalate.total} resolved` : 'None raised'}
              </dd>
              <dd className="text-[10px] text-[var(--muted-foreground)]">{hours(r.overall.escalate.medianHours).replace(' · ', '') || ' '}</dd>
            </div>
          </dl>
          {measured(r.sprints).length > 1 && (
            <table className="w-full border-collapse text-left text-[11px]">
              <caption className="sr-only">By sprint</caption>
              <thead>
                <tr className="text-[9px] uppercase tracking-wider text-[var(--muted-foreground)]">
                  <th scope="col" className="py-1 font-semibold">Sprint</th>
                  <th scope="col" className="py-1 font-semibold">ACT held</th>
                  <th scope="col" className="py-1 font-semibold">ASK held</th>
                  <th scope="col" className="py-1 font-semibold">Escalations</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {measured(r.sprints).map((s) => (
                  <tr key={s.sprintId} className="border-t border-[var(--border)]">
                    <th scope="row" className="py-1 font-sans font-medium text-[var(--foreground)]">{s.name}</th>
                    <td className="py-1 text-[var(--foreground)]">{pct(s.act)} <span className="text-[var(--muted-foreground)]">({s.act.settled})</span></td>
                    <td className="py-1 text-[var(--foreground)]">{pct(s.ask)} <span className="text-[var(--muted-foreground)]">({s.ask.settled})</span></td>
                    <td className="py-1 text-[var(--foreground)]">{s.escalate.total ? `${s.escalate.resolved}/${s.escalate.total}${hours(s.escalate.medianHours)}` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  )
}
