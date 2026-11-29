// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useSprintStore } from '../../store/useSprintStore'
import { loadColor } from '../../lib/loadColor'
import { TriageCalibration } from './TriageCalibration'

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ flexShrink: 0, padding: '13px 18px', borderBottom: '1px solid var(--border)' }}>
        <span data-feature-id="team-report-header" style={{ fontSize: 13, fontWeight: 700, color: 'var(--foreground)', letterSpacing: '-0.015em' }}>Team Utilization</span>
        <p style={{ fontSize: 11, color: 'var(--muted-foreground)', marginTop: 3 }}>
          Per-engineer sprint performance. Real-time from current sprint data.
        </p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Per-member table */}
        <div>
          <div className="label" style={{ marginBottom: 6 }}>Engineers</div>
          {/* Sticky header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 40px 40px 40px 48px 48px 44px',
            gap: 8, padding: '5px 10px', borderRadius: 4,
            background: 'var(--muted)', fontSize: 9, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted-foreground)',
            marginBottom: 2,
          }}>
            <span>Engineer</span>
            <span style={{ textAlign: 'center' }}>Done</span>
            <span style={{ textAlign: 'center' }}>Active</span>
            <span style={{ textAlign: 'center' }}>Blk</span>
            <span style={{ textAlign: 'center' }}>Pts</span>
            <span style={{ textAlign: 'center' }}>Conf.</span>
            <span style={{ textAlign: 'center' }}>Load</span>
          </div>
          {/* Scrollable rows — fits ~5 rows, scroll for the rest */}
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
            {rows.map(({ member, done, inProgress, blocked, ptsShipped, avgConf }) => {
              const lc = loadColor(member.currentLoad)
              return (
                <div key={member.id} style={{
                  display: 'grid', gridTemplateColumns: '1fr 40px 40px 40px 48px 48px 44px',
                  gap: 8, padding: '6px 10px', borderRadius: 4,
                  background: 'var(--card)', border: '1px solid var(--border)',
                  fontSize: 11, color: 'var(--foreground)',
                  alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 11, letterSpacing: '-0.01em' }}>{member.name.split(' ')[0]}</div>
                    <div style={{ fontSize: 9, color: 'var(--muted-foreground)', marginTop: 1 }}>{member.role}</div>
                  </div>
                  <span style={{ textAlign: 'center', fontFamily: 'var(--font-mono), monospace', fontWeight: 700, color: 'var(--ok)' }}>{done}</span>
                  <span style={{ textAlign: 'center', fontFamily: 'var(--font-mono), monospace', color: 'var(--foreground)' }}>{inProgress}</span>
                  <span style={{ textAlign: 'center', fontFamily: 'var(--font-mono), monospace', color: blocked > 0 ? 'var(--crit)' : 'var(--muted-foreground)' }}>{blocked}</span>
                  <span style={{ textAlign: 'center', fontFamily: 'var(--font-mono), monospace', fontWeight: 600, color: 'var(--act)' }}>{ptsShipped}pt</span>
                  <span style={{ textAlign: 'center', fontFamily: 'var(--font-mono), monospace', color: avgConf ? (avgConf >= 75 ? 'var(--ok)' : avgConf >= 55 ? 'var(--warn)' : 'var(--crit)') : 'var(--muted-foreground)' }}>
                    {avgConf !== null ? `${avgConf}%` : '—'}
                  </span>
                  <div>
                    <div style={{ height: 3, borderRadius: 3, background: 'var(--muted)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: 3, background: lc, width: `${member.currentLoad}%` }} />
                    </div>
                    <div style={{ fontSize: 8, color: lc, fontFamily: 'var(--font-mono), monospace', marginTop: 2, textAlign: 'center' }}>
                      {member.currentLoad}%
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <TriageCalibration />
      </div>
    </div>
  )
}
