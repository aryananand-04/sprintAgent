// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { BurndownChart } from './BurndownChart'
import { Flag, TrendingUp, CheckCircle, AlertTriangle, RotateCcw, Zap, ThumbsUp, ThumbsDown, Lightbulb, Archive, Plus, X, ChevronDown } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import { useCan } from '../auth/SessionProvider'
import { GaugeCircle } from '../ui/GaugeCircle'
import { VelocityChart } from './VelocityChart'
import { SprintReceiptDialog } from './SprintReceiptDialog'
import { Download, ReceiptText, RotateCcw as UndoIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { TONE_PILL, TONE_SOLID, TONE_SURFACE, TONE_TEXT, card, field, fine, ghostButton, healthTone, inset, neutralPill, pill, sectionTitle, viewBody, viewHeader, viewTitle, type Tone } from './styles'

function generateRetro(
  completedPct: number, blockedCount: number, escalationCount: number,
  overloadedNames: string[], spilledTasks: { title: string }[],
  doneTasks: { title: string }[],
) {
  const wentWell: string[] = []
  const didntGo: string[] = []
  const tryNext: string[] = []

  if (completedPct >= 70) wentWell.push(`Strong delivery: ${Math.round(completedPct)}% of committed scope shipped.`)
  if (doneTasks.length >= 4) wentWell.push(`${doneTasks.length} tasks completed. Team maintained consistent throughput.`)
  if (escalationCount <= 1) wentWell.push('Low escalation rate — agent handled most decisions autonomously.')
  if (blockedCount === 0) wentWell.push('Zero blocked tasks at sprint close. Dependencies resolved cleanly.')
  if (overloadedNames.length === 0) wentWell.push('Team load stayed healthy. No engineer was overextended.')
  if (wentWell.length === 0) wentWell.push('Sprint executed. Core loop (intake → triage → assign → ship) ran without major incident.')

  if (completedPct < 60) didntGo.push(`Delivery fell short: only ${Math.round(completedPct)}% of committed scope shipped.`)
  if (blockedCount >= 2) didntGo.push(`${blockedCount} tasks ended the sprint blocked. Dependency resolution took too long.`)
  if (escalationCount >= 3) didntGo.push(`${escalationCount} escalations required PM intervention. Requirements clarity was a recurring bottleneck.`)
  if (overloadedNames.length > 0) didntGo.push(`${overloadedNames.join(', ')} exceeded 85% load. Ad-hoc requests absorbed capacity without explicit trade-off decisions.`)
  if (spilledTasks.length > 0) didntGo.push(`${spilledTasks.length} task${spilledTasks.length > 1 ? 's' : ''} spilled to next sprint.`)
  if (didntGo.length === 0) didntGo.push('Spec quality was inconsistent — several tasks arrived without acceptance criteria.')

  tryNext.push('Start sprint with a clarity audit: no task enters planning without clarity ≥ 3/5.')
  if (blockedCount >= 1) tryNext.push('Assign dependency owners at sprint kickoff, not at the moment of blocking.')
  if (escalationCount >= 2) tryNext.push('Schedule a 30-min escalation retro to review each escalation for preventable patterns.')
  if (spilledTasks.length > 0) tryNext.push('Buffer 10% of sprint capacity for ad-hoc rather than fully committing.')
  tryNext.push("Tune agent autonomy thresholds based on this sprint's false positives.")

  return { wentWell, didntGo, tryNext }
}


import type { SprintArchive } from '../../types'

const pctTone = (pct: number): Tone => (pct >= 70 ? 'act' : pct >= 50 ? 'ask' : 'esc')

function SprintHistorySection({ sprintHistory }: { sprintHistory: SprintArchive[] }) {
  const { openArchivedSprint, setView } = useSprintStore()
  const [expanded, setExpanded] = useState<string | null>(sprintHistory[0]?.id ?? null)

  return (
    <section>
      <h2 className={cn(sectionTitle, 'mb-2 flex items-center gap-2')}>
        <Archive size={15} className="text-mute" strokeWidth={1.75} /> Sprint history
        <span className="text-[13px] font-normal tabular-nums text-mute">{sprintHistory.length} archived</span>
      </h2>
      <div className="flex flex-col gap-2">
        {sprintHistory.map(s => {
          const pct = s.committedPoints > 0 ? Math.round((s.completedPoints / s.committedPoints) * 100) : 0
          const tone = healthTone(s.health)
          const endLabel = new Date(s.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          const startLabel = s.startDate ? new Date(s.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null
          const isOpen = expanded === s.id
          return (
            <div key={s.id} className={cn(card, 'overflow-hidden')}>
              <button type="button" onClick={() => setExpanded(isOpen ? null : s.id)} aria-expanded={isOpen}
                className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className={cn('h-8 w-1 shrink-0 rounded-full', TONE_SOLID[tone])} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold tracking-tight text-ink">{s.name}</span>
                    <span className={cn(pill, 'font-semibold tabular-nums', TONE_PILL[pctTone(pct)])}>{pct}%</span>
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-mute">{s.goal}</p>
                </div>
                <span className="shrink-0 text-[12px] text-mute">{startLabel ? `${startLabel} → ` : ''}{endLabel}</span>
                <ChevronDown size={15} className={cn('shrink-0 text-mute transition-transform', isOpen && 'rotate-180')} />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeInOut' }} className="overflow-hidden">
                    <div className="flex flex-col gap-3 border-t border-line-soft px-4 pb-4 pt-3">
                      <dl className="flex flex-wrap gap-x-6 gap-y-2">
                        {[
                          { label: 'Delivery', value: `${pct}%`, cls: TONE_TEXT[pctTone(pct)] },
                          { label: 'Velocity', value: `${s.completedPoints} pt`, cls: 'text-ink' },
                          { label: 'Committed', value: `${s.committedPoints} pt`, cls: 'text-ink' },
                          { label: 'Tasks done', value: `${s.doneCount}/${s.taskCount}`, cls: 'text-ink' },
                          { label: 'Escalations', value: `${s.escalationCount}`, cls: s.escalationCount >= 3 ? 'text-esc-accent' : 'text-ink' },
                        ].map(({ label, value, cls }) => (
                          <div key={label}>
                            <dt className="text-[12px] text-mute">{label}</dt>
                            <dd className={cn('text-[16px] font-semibold tabular-nums tracking-tight', cls)}>{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className={cn(inset, 'px-3 py-2.5')}>
                        <div className="mb-0.5 text-[12px] font-semibold text-mute">Sprint goal</div>
                        <p className="text-[13px] leading-relaxed text-ink-2">{s.goal}</p>
                      </div>
                      {s.snapshot ? (
                        <button onClick={() => { openArchivedSprint(s.id); setView('sprint') }} className="btn btn-primary w-full">
                          <Zap size={13} /> Open Sprint — restore all tasks &amp; data
                        </button>
                      ) : (
                        <p className="text-[12px] italic text-mute">Summary only: this sprint was archived before full snapshots were kept.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function SprintReview() {
  const { tasks, sprint, team, escalations, sprintHistory, archiveSprint, startNewSprint, setView, exportToCSV, undoLastAgentAction, actionHistory } = useSprintStore()
  const canManageSprint = useCan('sprint:manage')
  const [showNewSprint, setShowNewSprint] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const nextNum = parseInt(sprint.name.replace(/\D/g, '') || '23') + 1
  const [newName, setNewName] = useState(`Sprint ${nextNum}`)
  const [newGoal, setNewGoal] = useState('')
  const [newStart, setNewStart] = useState(() => new Date().toISOString().slice(0, 10))
  const [newEnd, setNewEnd] = useState(() => new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10))
  const [newPts, setNewPts] = useState(() => sprint.velocity)
  const done = tasks.filter(t => t.status === 'done')
  const inProgress = tasks.filter(t => t.status === 'in-progress')
  const blocked = tasks.filter(t => t.status === 'blocked')
  const completedPct = sprint.committedPoints > 0 ? Math.round((sprint.completedPoints / sprint.committedPoints) * 100) : 0
  const openEsc = escalations.filter(e => !e.resolved)
  const overloaded = team.filter(m => m.currentLoad > 85)
  const velocityPct = Math.round((sprint.velocity / Math.max(sprint.committedPoints, 1)) * 100)

  const retro = generateRetro(
    completedPct, blocked.length, openEsc.length,
    overloaded.map(m => m.name.split(' ')[0]),
    blocked, done,
  )
  const deliveryTone = pctTone(completedPct)
  const velocityTone: Tone = velocityPct >= 100 ? 'act' : velocityPct >= 75 ? 'ask' : 'esc'
  const TONE_VAR: Record<Tone, string> = { act: 'var(--act-accent)', ask: 'var(--ask-accent)', esc: 'var(--esc-accent)', agent: 'var(--agent-accent)', neutral: 'var(--mute)' }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <div className="mb-1 flex items-center gap-2.5">
          <h1 className={viewTitle}>Sprint Review</h1>
          <span className={cn(neutralPill, 'font-semibold')}>{sprint.name}</span>
        </div>
        <p className={fine}>Delivery, velocity and a retrospective, written from the sprint’s own data.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-6')}>
        {/* Delivery + Velocity */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cn(card, 'flex items-center gap-4 p-4')}>
            <GaugeCircle value={completedPct} size={72} strokeWidth={6} color={TONE_VAR[deliveryTone]} trackColor="var(--paper-3)" label="%" />
            <div>
              <h2 className="mb-0.5 text-[13px] font-medium text-mute">Delivery</h2>
              <p className="text-[13.5px] leading-relaxed text-ink-2">
                <span className={cn('font-semibold tabular-nums', TONE_TEXT[deliveryTone])}>{sprint.completedPoints} pt</span> shipped
                <br />of <span className="font-semibold tabular-nums text-ink">{sprint.committedPoints} pt</span> committed
              </p>
            </div>
          </div>
          <div className={cn(card, 'flex items-center gap-4 p-4')}>
            <GaugeCircle value={Math.min(velocityPct, 100)} size={72} strokeWidth={6} color="var(--agent-accent)" trackColor="var(--paper-3)" label="%" delay={0.15} />
            <div>
              <h2 className="mb-0.5 text-[13px] font-medium text-mute">Velocity</h2>
              <p className="text-[13.5px] leading-relaxed text-ink-2">
                <span className="font-semibold tabular-nums text-agent-accent">{sprint.velocity} pt</span> / sprint
                <br /><span className={cn('font-semibold', TONE_TEXT[velocityTone])}>{velocityPct >= 100 ? 'On target' : velocityPct >= 75 ? 'Below target' : 'Off target'}</span> vs {sprint.committedPoints} pt
              </p>
            </div>
          </div>
        </div>

        {/* Outcomes */}
        <section>
          <h2 className={cn(sectionTitle, 'mb-2')}>Task outcomes</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Shipped', count: done.length, pts: sprint.completedPoints, tone: 'act' as Tone, icon: CheckCircle },
              { label: 'In Flight', count: inProgress.length, pts: inProgress.reduce((s,t) => s+(t.storyPoints??2),0), tone: 'agent' as Tone, icon: TrendingUp },
              { label: 'Blocked', count: blocked.length, pts: blocked.reduce((s,t) => s+(t.storyPoints??2),0), tone: 'esc' as Tone, icon: AlertTriangle },
              { label: 'Escalated', count: openEsc.length, pts: 0, tone: 'ask' as Tone, icon: Flag },
            ].map(({ label, count, pts, tone, icon: Icon }) => (
              <div key={label} className={cn('rounded-xl px-4 py-3', TONE_SURFACE[tone])}>
                <Icon size={15} className={TONE_TEXT[tone]} />
                <div className={cn('mt-1.5 font-display text-[28px] font-medium leading-none tabular-nums tracking-tight', TONE_TEXT[tone])}>{count}</div>
                <div className="mt-1 text-[12.5px] text-ink-2">{label}{pts > 0 && <span className="text-mute"> · {pts} pt</span>}</div>
              </div>
            ))}
          </div>
        </section>

        {done.length > 0 && (
          <section>
            <h2 className={cn(sectionTitle, 'mb-2')}>Shipped this sprint <span className="font-normal text-mute">({done.length})</span></h2>
            <div className="flex flex-col gap-1.5">
              {done.map((task, i) => {
                const assignee = team.find(m => m.id === task.assigneeId)
                return (
                  <motion.div key={task.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                    className={cn(card, 'flex items-center gap-3 px-3.5 py-2.5')}>
                    <CheckCircle size={14} className="shrink-0 text-act-accent" />
                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{task.title}</span>
                    {assignee && <Avatar member={assignee} size={20} />}
                    {task.storyPoints && <span className="shrink-0 text-[12px] tabular-nums text-mute">{task.storyPoints} pt</span>}
                  </motion.div>
                )
              })}
            </div>
          </section>
        )}

        {blocked.length > 0 && (
          <section>
            <h2 className={cn(sectionTitle, 'mb-2')}>Spilling to next sprint <span className="font-normal text-mute">({blocked.length})</span></h2>
            <div className="flex flex-col gap-1.5">
              {blocked.map((task, i) => (
                <motion.div key={task.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-3 rounded-xl bg-esc-tint px-3.5 py-2.5">
                  <AlertTriangle size={14} className="shrink-0 text-esc-accent" />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{task.title}</span>
                  {task.storyPoints && <span className="shrink-0 text-[12px] tabular-nums text-esc-accent">{task.storyPoints} pt</span>}
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 data-feature-id="velocity-section" className={cn(sectionTitle, 'mb-2')}>Velocity trend</h2>
          <div className={cn(card, 'p-4')}><VelocityChart /></div>
        </section>

        <section>
          <h2 data-feature-id="burndown-section" className={cn(sectionTitle, 'mb-2')}>Burndown</h2>
          <div className={cn(card, 'p-4')}><BurndownChart /></div>
        </section>

        {/* Archive + New Sprint */}
        <div className="flex flex-wrap gap-2 border-t border-line-soft pt-4">
          {canManageSprint && <>
            <button data-feature-id="archive-btn" onClick={() => { archiveSprint(); setShowNewSprint(true) }} className="btn btn-secondary flex-1">
              <Archive size={14} strokeWidth={1.75} /> Archive Sprint
            </button>
            <button onClick={() => setShowNewSprint(true)} className="btn btn-primary flex-1">
              <Plus size={14} strokeWidth={2} /> New Sprint
            </button>
          </>}
          <button type="button" onClick={() => setShowReceipt(true)} className="btn btn-secondary">
            <ReceiptText size={14} strokeWidth={1.75} /> Receipt
          </button>
          <button onClick={exportToCSV} className="btn btn-secondary">
            <Download size={14} strokeWidth={1.75} /> CSV
          </button>
          {actionHistory.length > 0 && (
            <button onClick={undoLastAgentAction} className="btn btn-secondary" title="Undo last agent action">
              <UndoIcon size={14} strokeWidth={1.75} /> Undo
            </button>
          )}
        </div>

        {showReceipt && <SprintReceiptDialog onClose={() => setShowReceipt(false)} />}

        {/* New Sprint Modal */}
        <AnimatePresence>
          {showNewSprint && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowNewSprint(false)}
                className="fixed inset-0 z-[9998] bg-ink/30 backdrop-blur-[3px]" />
              <div className="pointer-events-none fixed inset-0 z-[9999] flex items-start justify-center px-4 py-12">
                <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  role="dialog" aria-labelledby="new-sprint-title"
                  className="pointer-events-auto w-full max-w-[460px] overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line">
                  <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
                    <h2 id="new-sprint-title" className="font-display text-[18px] font-medium tracking-tight text-ink">Start New Sprint</h2>
                    <button onClick={() => setShowNewSprint(false)} aria-label="Close" className={ghostButton}><X size={15} /></button>
                  </div>
                  <div className="flex flex-col gap-4 p-5">
                    {[
                      { label: 'Sprint name', value: newName, onChange: setNewName, placeholder: `Sprint ${nextNum}` },
                      { label: 'Sprint goal', value: newGoal, onChange: setNewGoal, placeholder: 'e.g. Ship checkout v2 with Apple Pay support' },
                    ].map(({ label, value, onChange, placeholder }) => (
                      <label key={label} className="block">
                        <span className="mb-1 block text-[12.5px] font-medium text-ink-2">{label}</span>
                        <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={field} />
                      </label>
                    ))}
                    <div className="flex gap-3">
                      <label className="block flex-1">
                        <span className="mb-1 block text-[12.5px] font-medium text-ink-2">Start date</span>
                        <input type="date" value={newStart} onChange={e => setNewStart(e.target.value)} className={field} />
                      </label>
                      <label className="block flex-1">
                        <span className="mb-1 block text-[12.5px] font-medium text-ink-2">End date</span>
                        <input type="date" value={newEnd} onChange={e => setNewEnd(e.target.value)} className={field} />
                      </label>
                    </div>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[12.5px] font-medium text-ink-2">
                        Committed points <span className="font-semibold tabular-nums text-ink">{newPts} pt</span>
                      </span>
                      <input type="range" min={10} max={120} value={newPts} onChange={e => setNewPts(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
                      <span className={fine}>Previous velocity: {sprint.velocity} pt</span>
                    </label>
                    <button
                      onClick={() => {
                        startNewSprint({ name: newName, goal: newGoal, startDate: newStart, endDate: newEnd, committedPoints: newPts })
                        // Clear bootstrap flag so agent re-triages carried tasks
                        sessionStorage.removeItem('sprint-agent-bootstrapped')
                        setShowNewSprint(false)
                        setView('sprint')
                      }}
                      className="btn btn-primary w-full"
                      disabled={!newName.trim() || !newGoal.trim()}
                    >
                      <Zap size={14} /> Start Sprint
                    </button>
                  </div>
                </motion.div>
              </div>
            </>
          )}
        </AnimatePresence>

        {/* Retrospective */}
        <section>
          <h2 className={cn(sectionTitle, 'mb-2 flex items-center gap-2')}><RotateCcw size={15} className="text-mute" /> Retrospective</h2>
          <div className="grid gap-2 lg:grid-cols-3">
            {[
              { icon: ThumbsUp, label: 'What went well', items: retro.wentWell, tone: 'act' as Tone },
              { icon: ThumbsDown, label: "What didn't go well", items: retro.didntGo, tone: 'esc' as Tone },
              { icon: Lightbulb, label: 'Try next sprint', items: retro.tryNext, tone: 'agent' as Tone },
            ].map(({ icon: Icon, label, items, tone }) => (
              <div key={label} className={cn('rounded-2xl p-4', TONE_SURFACE[tone])}>
                <div className={cn('mb-2 flex items-center gap-2 text-[13.5px] font-semibold', TONE_TEXT[tone])}>
                  <Icon size={15} /> {label}
                </div>
                <ul className="flex flex-col gap-1.5">
                  {items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
                      <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', TONE_SOLID[tone])} />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-mute">
            <Zap size={12} className="text-agent-accent" /> Written by the agent from this sprint’s data and escalation log.
          </p>
        </section>

        {sprintHistory.length > 0 && (
          <div data-feature-id="sprint-history"><SprintHistorySection sprintHistory={sprintHistory} /></div>
        )}
      </div>
    </div>
  )
}
