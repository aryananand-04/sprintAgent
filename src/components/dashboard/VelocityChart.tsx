// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState } from 'react'
import { useSprintStore } from '../../store/useSprintStore'

/** Completed points per sprint against what was committed (the committed bar is the track behind it). */
export function VelocityChart() {
  const { sprintHistory, sprint } = useSprintStore()
  const [hover, setHover] = useState<number | null>(null)

  const all = [
    ...sprintHistory.slice().reverse(),
    { id: 'current', name: sprint.name, completedPoints: sprint.completedPoints, committedPoints: sprint.committedPoints },
  ].slice(-8)

  if (all.length < 2) {
    return <p className="py-6 text-center text-[13px] text-mute">Archive finished sprints to see the velocity trend here.</p>
  }

  const W = 640, H = 180
  const PAD = { t: 12, r: 8, b: 26, l: 36 }
  const chartW = W - PAD.l - PAD.r
  const chartH = H - PAD.t - PAD.b
  const max = Math.max(...all.map(s => Math.max(s.committedPoints, s.completedPoints)), 10)
  const slot = chartW / all.length
  const barW = Math.min(40, slot - 12)
  const y = (v: number) => PAD.t + chartH - (v / max) * chartH
  // A bar with only its top corners rounded, anchored to the baseline.
  const bar = (x: number, v: number, w: number) => {
    const h = Math.max(0, (v / max) * chartH), r = Math.min(4, h, w / 2), top = PAD.t + chartH - h, base = PAD.t + chartH
    return h <= 0 ? '' : `M ${x} ${base} V ${top + r} Q ${x} ${top} ${x + r} ${top} H ${x + w - r} Q ${x + w} ${top} ${x + w} ${top + r} V ${base} Z`
  }
  const h = hover !== null ? all[hover] : null

  return (
    <figure>
      <div className="mb-2 flex items-center gap-4 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--chart-series)]" /> Completed</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-paper-3 ring-1 ring-inset ring-line" /> Committed</span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label="Velocity: completed points per sprint against committed">
          {[0, 0.5, 1].map(r => (
            <g key={r}>
              <line x1={PAD.l} x2={PAD.l + chartW} y1={y(max * r)} y2={y(max * r)} stroke="var(--line-soft)" strokeWidth={1} />
              <text x={PAD.l - 8} y={y(max * r) + 4} textAnchor="end" fontSize={11} fill="var(--mute)">{Math.round(max * r)}</text>
            </g>
          ))}
          {all.map((s, i) => {
            const x = PAD.l + i * slot + (slot - barW) / 2
            const current = s.id === 'current'
            return (
              <g key={s.id} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={PAD.l + i * slot} y={PAD.t} width={slot} height={chartH} fill="transparent" />
                <path d={bar(x, s.committedPoints, barW)} fill="var(--paper-3)" stroke="var(--line)" strokeWidth={1} />
                <path d={bar(x + 4, s.completedPoints, barW - 8)} fill="var(--chart-series)" opacity={hover === null || hover === i ? 1 : 0.55} />
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize={11} fill={current ? 'var(--ink)' : 'var(--mute)'} fontWeight={current ? 600 : 400}>
                  {current ? 'Now' : s.name.replace('Sprint ', 'S')}
                </text>
              </g>
            )
          })}
        </svg>
        {h && (
          <div role="status" className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-paper shadow-lift"
            style={{ left: `${((PAD.l + hover! * slot + slot / 2) / W) * 100}%`, top: `${(y(Math.max(h.committedPoints, h.completedPoints)) / H) * 100}%`, marginTop: -8 }}>
            {h.name}: <span className="font-semibold tabular-nums">{h.completedPoints}</span> of {h.committedPoints} pt
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>Velocity by sprint</caption>
        <thead><tr><th scope="col">Sprint</th><th scope="col">Completed</th><th scope="col">Committed</th></tr></thead>
        <tbody>{all.map(s => <tr key={s.id}><td>{s.name}</td><td>{s.completedPoints}</td><td>{s.committedPoints}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
