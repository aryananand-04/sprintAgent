// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useSprintStore } from '../../store/useSprintStore'
import { loadColor } from '../../lib/loadColor'
import { TriageCalibration } from './TriageCalibration'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { card, fine, sectionTitle, viewBody, viewHeader, viewTitle } from './styles'

export function TeamUtilization() {
  const { tasks, team, escalations } = useSprintStore()

  const rows = team.map(member => {
    const memberTasks = tasks.filter(t => t.assigneeId === member.id)
    const done = memberTasks.filter(t => t.status === 'done')
    const inProgress = memberTasks.filter(t => t.status === 'in-progress')
    const blocked = memberTasks.filter(t => t.status === 'blocked')
    const ptsShipped = done.reduce((s, t) => s + (t.storyPoints ?? 2), 0)
    const escCount = escalations.filter(e => {
      const task = tasks.find(t => t.id === e.taskId)
      return task?.assigneeId === member.id
    }).length
    const confidences = memberTasks.filter(t => t.confidence !== undefined).map(t => t.confidence!)
    const avgConf = confidences.length ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length) : null

    return { member, done: done.length, inProgress: inProgress.length, blocked: blocked.length, ptsShipped, escCount, avgConf }
  })

  const confCls = (c: number | null) => (c === null ? 'text-mute' : c >= 75 ? 'text-act-accent' : c >= 55 ? 'text-ask-accent' : 'text-esc-accent')

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <h1 data-feature-id="team-report-header" className={cn(viewTitle, 'mb-1')}>Team Report</h1>
        <p className={fine}>Who’s carrying what this sprint, and how the agent’s calls have held up.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-6')}>
        <section>
          <h2 className={cn(sectionTitle, 'mb-2')}>Engineers</h2>
          <div className={cn(card, 'overflow-hidden')}>
            <div className="max-h-[360px] overflow-auto" tabIndex={0} role="region" aria-label="Engineers this sprint">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead className="sticky top-0 bg-paper">
                  <tr className="border-b border-line-soft text-[12px] text-mute">
                    <th scope="col" className="px-4 py-2.5 font-medium">Engineer</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-medium">Done</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-medium">Active</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-medium">Blocked</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-medium">Shipped</th>
                    <th scope="col" className="px-2 py-2.5 text-right font-medium">Confidence</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Load</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ member, done, inProgress, blocked, ptsShipped, avgConf }) => {
                    const lc = loadColor(member.currentLoad)
                    return (
                      <tr key={member.id} className="border-b border-line-soft last:border-0">
                        <th scope="row" className="px-4 py-2.5 font-normal">
                          <div className="flex items-center gap-2.5">
                            <Avatar member={member} size={26} />
                            <div>
                              <div className="font-semibold tracking-tight text-ink">{member.name}</div>
                              <div className="text-[12px] text-mute">{member.role}</div>
                            </div>
                          </div>
                        </th>
                        <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-act-accent">{done}</td>
                        <td className="px-2 py-2.5 text-right tabular-nums text-ink">{inProgress}</td>
                        <td className={cn('px-2 py-2.5 text-right tabular-nums', blocked > 0 ? 'font-semibold text-esc-accent' : 'text-mute')}>{blocked}</td>
                        <td className="px-2 py-2.5 text-right tabular-nums text-ink">{ptsShipped} pt</td>
                        <td className={cn('px-2 py-2.5 text-right tabular-nums', confCls(avgConf))}>{avgConf !== null ? `${avgConf}%` : '—'}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-paper-3">
                              <div className="h-full rounded-full" style={{ background: lc, width: `${Math.min(member.currentLoad, 100)}%` }} />
                            </div>
                            <span className="text-[12px] font-semibold tabular-nums" style={{ color: lc }}>{member.currentLoad}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <TriageCalibration />
      </div>
    </div>
  )
}
