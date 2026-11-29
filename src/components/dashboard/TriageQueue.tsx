// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion } from 'framer-motion'
import { Activity, Zap, HelpCircle, AlertTriangle, ChevronRight, CheckCircle } from 'lucide-react'
import { GaugeCircle } from '../ui/GaugeCircle'
import { useSprintStore } from '../../store/useSprintStore'
import { triageTask } from '../../logic/triage'
import { findBestAssignee } from '../../logic/assign'
import { loadColor } from '../../lib/loadColor'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { TONE_PILL, TONE_SOLID, TONE_TEXT, card, fine, neutralPill, pill, viewBody, viewHeader, viewTitle } from './styles'

const DEC_CONFIG = {
  ESCALATE: { icon: AlertTriangle, tone: 'esc' as const, label: 'Escalate', description: 'A person decides' },
  ASK:      { icon: HelpCircle,    tone: 'ask' as const, label: 'Ask',      description: 'One question first' },
  ACT:      { icon: Zap,           tone: 'act' as const, label: 'Act',      description: 'The agent handles it' },
}

const scoreColor = (score: number) => (score >= 70 ? 'var(--esc-accent)' : score >= 45 ? 'var(--ask-accent)' : 'var(--act-accent)')

export function TriageQueue() {
  const { tasks, team, escalations, autonomyConfig, selectTask, setTriagePanelOpen, bulkAssign } = useSprintStore()
  const triageable = tasks.filter(t => t.status !== 'done' && t.status !== 'blocked')

  function taskDecision(task: typeof triageable[number]) {
    const raw = (task.decision as 'ACT' | 'ASK' | 'ESCALATE' | undefined) ?? triageTask(task, autonomyConfig).decision
    if (raw === 'ESCALATE') {
      const hasOpenEsc = escalations.some(e => e.taskId === task.id && !e.resolved)
      if (!hasOpenEsc) return 'ASK' as const
    }
    return raw
  }

  const grouped = {
    ESCALATE: triageable.filter(t => taskDecision(t) === 'ESCALATE'),
    ASK:      triageable.filter(t => taskDecision(t) === 'ASK'),
    ACT:      triageable.filter(t => taskDecision(t) === 'ACT'),
  }
  const total = triageable.length

  // Bulk assign: uses single-pass store action, not 100 sequential state updates
  const unassignedACT = grouped.ACT.filter(t => !t.assigneeId)
  const handleAssignAll = () => bulkAssign(unassignedACT.map(t => t.id))

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <div className="mb-1 flex items-baseline gap-2.5">
          <h1 data-tour-step="5" className={viewTitle}>Triage Queue</h1>
          <span className="text-[13px] tabular-nums text-mute">{total} tasks</span>
        </div>
        <p className={cn(fine, 'mb-3')}>Every active task, sorted by the agent’s call. Open any row for the full scoring.</p>
        <div className="flex flex-wrap gap-1.5">
          {(['ESCALATE', 'ASK', 'ACT'] as const).map(d => {
            const cfg = DEC_CONFIG[d]
            const Icon = cfg.icon
            return (
              <span key={d} className={cn(pill, 'px-3 py-1.5 text-[12.5px] font-semibold', TONE_PILL[cfg.tone])}>
                <Icon size={13} />
                <span className="tabular-nums">{grouped[d].length}</span> {cfg.label}
              </span>
            )
          })}
        </div>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-6')}>
        {total === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-act-tint text-act-accent"><Activity size={18} /></span>
            <div>
              <p className="text-[14px] font-semibold text-ink">Nothing to triage</p>
              <p className={cn(fine, 'mt-1')}>Every active task has a decision.<br />New requests come in through Intake.</p>
            </div>
          </div>
        )}

        {(['ESCALATE', 'ASK', 'ACT'] as const).map(decision => {
          const cfg = DEC_CONFIG[decision]
          const Icon = cfg.icon
          const group = grouped[decision]
          if (group.length === 0) return null
          const canBulkAssign = decision === 'ACT' && unassignedACT.length > 0

          return (
            <section key={decision} aria-label={`${cfg.label}: ${cfg.description}`}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <Icon size={15} className={TONE_TEXT[cfg.tone]} />
                <h2 className={cn('text-[14px] font-semibold tracking-tight', TONE_TEXT[cfg.tone])}>{cfg.label}</h2>
                <span className="text-[13px] text-mute">— {cfg.description}</span>
                <span className="ml-auto text-[13px] font-semibold tabular-nums text-mute">{group.length}</span>
                {canBulkAssign && (
                  <button data-feature-id="bulk-assign-btn" onClick={handleAssignAll} className="btn btn-primary !h-8 !px-3 !text-[12.5px]">
                    <CheckCircle size={13} /> Assign all ({unassignedACT.length})
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {group.map((task, i) => {
                  const score = task.triageScore ?? triageTask(task, autonomyConfig).score
                  const best = decision === 'ACT' ? findBestAssignee(task, team, tasks) : null
                  const bestMember = best ? team.find(m => m.id === best.memberId) : null
                  const alignScore = task.goalAlignment
                  const isLowAlignment = alignScore !== undefined && alignScore <= 4
                  const assignedMember = task.assigneeId ? team.find(m => m.id === task.assigneeId) : null

                  return (
                    <motion.div key={task.id}
                      initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                      onClick={() => { selectTask(task.id); setTriagePanelOpen(true) }}
                      className={cn(card, 'flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-[box-shadow,transform] hover:-translate-y-px hover:shadow-lift', isLowAlignment && 'ring-ask-accent/40')}
                    >
                      <GaugeCircle value={score} size={38} strokeWidth={3} color={scoreColor(score)} trackColor="var(--paper-3)"
                        showValue valueStyle={{ fontSize: 10, fontWeight: 700 }} />

                      <div className="min-w-0 flex-1">
                        <p className="mb-1 truncate text-[13.5px] font-medium tracking-[-0.008em] text-ink">{task.title}</p>
                        <div className="flex flex-wrap items-center gap-1">
                          <span className={cn(pill, 'font-semibold capitalize',
                            task.urgency === 'critical' ? TONE_PILL.esc : task.urgency === 'high' ? TONE_PILL.ask : TONE_PILL.neutral)}>{task.urgency}</span>
                          <span className={cn(neutralPill, 'capitalize')}>{task.type}</span>
                          {task.storyPoints && <span className="px-1 text-[12px] tabular-nums text-mute">{task.storyPoints} pt</span>}
                          {isLowAlignment && <span className={cn(pill, 'font-semibold', TONE_PILL.ask)}>Goal fit {alignScore}/10</span>}
                        </div>
                      </div>

                      {/* Impact, effort, risk at a glance */}
                      <div className="hidden shrink-0 gap-1 sm:flex" aria-hidden>
                        {[
                          { v: task.impact ?? 3, cls: TONE_SOLID.act },
                          { v: task.effort ?? 2, cls: TONE_SOLID.ask },
                          { v: task.risk ?? 2,   cls: TONE_SOLID.esc },
                        ].map(({ v, cls }, idx) => (
                          <div key={idx} className="flex h-6 w-1.5 flex-col-reverse gap-px">
                            {Array.from({ length: 5 }).map((_, j) => <div key={j} className={cn('flex-1 rounded-[1px]', j < v ? cls : 'bg-paper-3')} />)}
                          </div>
                        ))}
                      </div>

                      {assignedMember ? (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Avatar member={assignedMember} size={22} />
                          <span className="text-[12px] font-semibold tabular-nums" style={{ color: loadColor(assignedMember.currentLoad) }}>{assignedMember.currentLoad}%</span>
                        </div>
                      ) : bestMember ? (
                        <div className="flex shrink-0 items-center gap-1.5 text-mute">
                          <span className="text-[12px]">→</span>
                          <Avatar member={bestMember} size={22} />
                          <span className="text-[12px] tabular-nums">{best?.confidence}%</span>
                        </div>
                      ) : null}

                      <ChevronRight size={15} className="shrink-0 text-mute" />
                    </motion.div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
