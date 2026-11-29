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
    <section aria-labelledby="calibration-heading" data-feature-id="calibration-section">
      <h2 id="calibration-heading" className="mb-1 text-[14px] font-semibold tracking-tight text-ink">How the agent’s calls held up</h2>
      <p className="mb-3 text-[12.5px] leading-relaxed text-mute">
        ACT held if the work shipped without being escalated later. ASK held if someone answered the question rather than going ahead without it. Escalations are a person’s call by design, so they show how quickly they were resolved. Open tickets wait until they settle.
      </p>
      {r === null ? (
        <p className="text-[13px] text-mute">Adding it up…</p>
      ) : r === 'error' ? (
        <p className="text-[13px] text-mute">Couldn’t load this just now.</p>
      ) : !r.overall ? (
        <p className="text-[13px] text-mute">Nothing to measure until the first sprint has some triaged work.</p>
      ) : (
        <>
          <dl className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {([['ACT', r.overall.act, 'var(--act-accent)'], ['ASK', r.overall.ask, 'var(--ask-accent)']] as const).map(([lane, s, color]) => (
              <div key={lane} className="rounded-xl bg-paper px-4 py-3 shadow-soft ring-1 ring-line-soft">
                <dt className="text-[12px] font-semibold" style={{ color }}>{lane}</dt>
                <dd className="mt-1 text-[15px] font-semibold tracking-tight text-ink">{heldLine(s) ?? 'Nothing settled yet'}</dd>
                {s.settled > 0 && <dd className="text-[12px] text-mute">At least {Math.round(s.lower * 100)}% at 95% confidence</dd>}
              </div>
            ))}
            <div className="rounded-xl bg-paper px-4 py-3 shadow-soft ring-1 ring-line-soft">
              <dt className="text-[12px] font-semibold text-esc-accent">ESCALATE</dt>
              <dd className="mt-1 text-[15px] font-semibold tracking-tight text-ink">
                {r.overall.escalate.total ? `${r.overall.escalate.resolved} of ${r.overall.escalate.total} resolved` : 'None raised'}
              </dd>
              <dd className="text-[12px] text-mute">{hours(r.overall.escalate.medianHours).replace(' · ', '') || ' '}</dd>
            </div>
          </dl>
          {measured(r.sprints).length > 1 && (
            <table className="w-full overflow-hidden rounded-xl bg-paper text-left text-[13px] shadow-soft ring-1 ring-line-soft">
              <caption className="sr-only">By sprint</caption>
              <thead>
                <tr className="text-[12px] text-mute">
                  <th scope="col" className="px-4 py-2 font-medium">Sprint</th>
                  <th scope="col" className="px-4 py-2 font-medium">ACT held</th>
                  <th scope="col" className="px-4 py-2 font-medium">ASK held</th>
                  <th scope="col" className="px-4 py-2 font-medium">Escalations</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {measured(r.sprints).map((s) => (
                  <tr key={s.sprintId} className="border-t border-line-soft">
                    <th scope="row" className="px-4 py-2 font-medium text-ink">{s.name}</th>
                    <td className="px-4 py-2 text-ink">{pct(s.act)} <span className="text-mute">({s.act.settled})</span></td>
                    <td className="px-4 py-2 text-ink">{pct(s.ask)} <span className="text-mute">({s.ask.settled})</span></td>
                    <td className="px-4 py-2 text-ink">{s.escalate.total ? `${s.escalate.resolved}/${s.escalate.total}${hours(s.escalate.medianHours)}` : '–'}</td>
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
