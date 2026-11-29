// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useEffect, useState } from 'react'
import { useSprintStore } from '../../store/useSprintStore'

/** Records today's snapshot if not already done, then renders the burndown (actual vs ideal). */
export function BurndownChart() {
  const { sprint, burndownSnapshots, recordBurndownSnapshot } = useSprintStore()
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    recordBurndownSnapshot()
  }, [sprint.completedPoints, recordBurndownSnapshot])

  if (burndownSnapshots.length < 2 || sprint.committedPoints <= 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-[13px] text-mute">The burndown builds as tasks are finished each day.</p>
        <p className="mt-1 text-[12px] text-mute">Mark tasks done to see it fill in.</p>
      </div>
    )
  }

  const total = sprint.committedPoints
  const days = 14
  const W = 640, H = 200
  const PAD = { t: 12, r: 12, b: 28, l: 36 }
  const chartW = W - PAD.l - PAD.r
  const chartH = H - PAD.t - PAD.b
  const xFor = (d: number) => PAD.l + Math.min(d / days, 1) * chartW
  const yFor = (remaining: number) => PAD.t + (remaining / total) * chartH

  const sorted = [...burndownSnapshots].sort((a, b) => a.date.localeCompare(b.date))
  const first = new Date(sorted[0].date).getTime()
  const actual = sorted.map(s => {
    const day = Math.round((new Date(s.date).getTime() - first) / 86_400_000)
    return { day, date: s.date, remaining: Math.max(0, total - s.completed), x: xFor(day), y: yFor(Math.max(0, total - s.completed)) }
  })
  const path = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const yTicks = [total, Math.round(total / 2), 0]
  const h = hover !== null ? actual[hover] : null

  return (
    <figure>
      <div className="mb-2 flex items-center gap-4 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 rounded-full bg-[var(--chart-series)]" /> Remaining</span>
        <span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-mute" /> Ideal pace</span>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={`Burndown: ${total - sprint.completedPoints} of ${total} points remaining`}>
          {yTicks.map(v => (
            <g key={v}>
              <line x1={PAD.l} x2={PAD.l + chartW} y1={yFor(v)} y2={yFor(v)} stroke="var(--line-soft)" strokeWidth={1} />
              <text x={PAD.l - 8} y={yFor(v) + 4} textAnchor="end" fontSize={11} fill="var(--mute)">{v}</text>
            </g>
          ))}
          {[0, 7, 14].map(d => (
            <text key={d} x={xFor(d)} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--mute)">Day {d}</text>
          ))}
          <line x1={xFor(0)} y1={yFor(total)} x2={xFor(days)} y2={yFor(0)} stroke="var(--mute)" strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={`${path(actual)} L ${actual.at(-1)!.x} ${yFor(0)} L ${actual[0].x} ${yFor(0)} Z`} fill="var(--chart-series)" opacity={0.1} />
          <path d={path(actual)} fill="none" stroke="var(--chart-series)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          {h && <line x1={h.x} x2={h.x} y1={PAD.t} y2={PAD.t + chartH} stroke="var(--line)" strokeWidth={1} />}
          {actual.map((p, i) => (
            <g key={p.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={4} fill="var(--chart-series)" stroke="var(--paper)" strokeWidth={2} />
            </g>
          ))}
        </svg>
        {h && (
          <div role="status" className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-paper shadow-lift"
            style={{ left: `${(h.x / W) * 100}%`, top: `${(h.y / H) * 100}%`, marginTop: -10 }}>
            Day {h.day}: <span className="font-semibold tabular-nums">{h.remaining} pt</span> left
          </div>
        )}
      </div>

      <figcaption className="mt-2 flex justify-between text-[12.5px] tabular-nums text-mute">
        <span><span className="font-semibold text-ink">{sprint.completedPoints} pt</span> done</span>
        <span><span className="font-semibold text-ink">{total - sprint.completedPoints} pt</span> remaining</span>
      </figcaption>
      <table className="sr-only">
        <caption>Burndown by day</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Points remaining</th></tr></thead>
        <tbody>{actual.map(p => <tr key={p.date}><td>{p.day}</td><td>{p.remaining}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
