// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import type { TriageAudit } from '../../types'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Zap, AlertTriangle, HelpCircle, GitBranch, CheckCircle, Sparkles } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import { triageTask } from '../../logic/triage'
import { findBestAssignee } from '../../logic/assign'
import { NumberTicker } from '../ui/NumberTicker'
import { generateAcceptanceCriteria } from '../../services/acceptanceCriteria'
import { Typewriter } from '../ui/typewriter'
import { GaugeCircle } from '../ui/GaugeCircle'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { TONE_PILL, TONE_SOLID, TONE_SURFACE, TONE_TEXT, body, card, eyebrow, ghostButton, neutralPill, pill, sectionTitle, type Tone } from './styles'

const DEC = {
  ACT:      { icon: Zap,           label: 'Act',      subtitle: 'The agent acts on its own', tone: 'act' as const },
  ASK:      { icon: HelpCircle,    label: 'Ask',      subtitle: 'One question before anyone starts', tone: 'ask' as const },
  ESCALATE: { icon: AlertTriangle, label: 'Escalate', subtitle: 'A person decides', tone: 'esc' as const },
}

const DIM = [
  { key: 'urgency' as const, label: 'Urgency' },
  { key: 'impact'  as const, label: 'Impact' },
  { key: 'effort'  as const, label: 'Effort' },
  { key: 'risk'    as const, label: 'Risk' },
  { key: 'clarity' as const, label: 'Clarity' },
]

function Dots({ tone, size = 6 }: { tone: Tone; size?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {[0, 1, 2].map(i => (
        <motion.span key={i} className={cn('rounded-full', TONE_SOLID[tone])} style={{ width: size, height: size }}
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.22 }} />
      ))}
    </div>
  )
}

const STATUS_BOX = 'flex flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold'

export function TriagePanel() {
  const {
    selectedTaskId, isTriagePanelOpen, setTriagePanelOpen, selectTask,
    tasks, team, autonomyConfig, triageTaskById, assignTaskById, triagingTaskId, triageError, setAcceptanceCriteria,
  } = useSprintStore()
  const task = tasks.find(t => t.id === selectedTaskId)
  const isLoading = triagingTaskId === selectedTaskId
  const triage = task ? triageTask(task, autonomyConfig) : null
  const dec = task?.decision ?? triage?.decision ?? 'ACT'
  const score = task?.triageScore ?? triage?.score ?? 50
  const dims = triage?.dimensions ?? { urgency: 3, impact: 3, effort: 3, risk: 3, clarity: 3 }
  const reason = task?.decisionReason ?? triage?.reason ?? ''

  // Hooks MUST come before any conditional return (Rules of Hooks)
  const [criteria, setCriteria] = useState<string[]>([])
  const [loadingCriteria, setLoadingCriteria] = useState(false)

  if (!task) return null

  const meta = DEC[dec]
  const bestAssignee = dec !== 'ESCALATE' ? findBestAssignee(task, team, tasks) : null
  const close = () => { setTriagePanelOpen(false); selectTask(null); setCriteria([]) }

  const handleGenerateCriteria = async () => {
    if (loadingCriteria) return
    setLoadingCriteria(true)
    const blockingQ = reason.includes('Blocking question:') ? reason.split('Blocking question:')[1]?.split('.')[0] ?? reason : reason
    const result = await generateAcceptanceCriteria(task, blockingQ)
    setCriteria(result.length > 0 ? result : ['AI unavailable — criteria could not be generated. Try again later.'])
    setLoadingCriteria(false)
  }

  const tone = meta.tone

  return (
    <AnimatePresence>
      {isTriagePanelOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={close}
            className="fixed inset-0 z-40 bg-ink/25 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            role="dialog" aria-label="Triage analysis"
            className="fixed inset-y-0 right-0 z-50 flex w-[min(460px,100vw)] flex-col overflow-hidden bg-paper shadow-lift ring-1 ring-line"
          >
            {/* Header */}
            <div className="shrink-0 border-b border-line-soft px-6 pb-4 pt-5">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={eyebrow}>Triage analysis</span>
                  {task.isAITriaged && <span className={cn(pill, 'font-semibold', TONE_PILL.agent)}><Sparkles size={10} /> AI</span>}
                </div>
                <button onClick={close} aria-label="Close triage analysis" className={ghostButton}><X size={15} /></button>
              </div>
              <h2 className="font-display text-[20px] font-medium leading-snug tracking-[-0.02em] text-ink">{task.title}</h2>
              <p className="mt-1 text-[12.5px] text-mute">
                <span className="text-ink-2">{task.source}</span>
                <span className="mx-1">·</span>
                <span className="capitalize">{task.type}</span>
              </p>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {/* Verdict: the product's money moment, styled like the site's triage demo */}
              <div className="px-6 pt-5">
                <div className={cn('rounded-2xl p-5', TONE_SURFACE[tone])}>
                  <div className="mb-3 flex items-end justify-between">
                    <div>
                      {isLoading ? <Dots tone={tone} /> : (
                        <motion.div key={meta.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                          <div className={cn('font-display text-[40px] font-medium leading-none tracking-[-0.04em]', TONE_TEXT[tone])}>{meta.label}</div>
                          <div className="mt-1.5 text-[12.5px] text-ink-2">{meta.subtitle}</div>
                        </motion.div>
                      )}
                    </div>
                    {!isLoading && (
                      <div className="shrink-0 pb-0.5 text-right">
                        <div className={cn('font-display text-[30px] font-medium leading-none tabular-nums tracking-[-0.03em]', TONE_TEXT[tone])}>
                          <NumberTicker value={score} duration={0.7} />
                        </div>
                        <div className="mt-1 text-[11.5px] text-mute">score / 100</div>
                      </div>
                    )}
                  </div>
                  <div className="mb-3 h-px bg-ink/10" />
                  {isLoading ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="mb-1 flex items-center gap-2"><Dots tone={tone} size={4} /><span className="text-[12.5px] text-mute">Analyzing…</span></div>
                      {[72, 88, 54].map((w, i) => <div key={i} className="skeleton h-2.5" style={{ width: `${w}%` }} />)}
                    </div>
                  ) : (
                    <div className="text-[13px] leading-relaxed text-ink">
                      <Typewriter text={reason} speed={10} loop={false} showCursor hideCursorOnType={false}
                        cursorChar={<span className={cn('ml-px', TONE_TEXT[tone])}>|</span>} cursorClassName="" />
                    </div>
                  )}
                  {task?.triageAudit && !isLoading && <TriageAuditNote audit={task.triageAudit} />}
                  {dec === 'ASK' && !isLoading && (
                    <div className="mt-3">
                      {criteria.length > 0 ? (
                        <div>
                          <div className="mb-1.5 text-[12px] font-semibold text-ask-accent">Proposed acceptance criteria</div>
                          <ul className="flex flex-col gap-1.5">
                            {criteria.map((c, i) => (
                              <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-ink">
                                <CheckCircle size={13} className="mt-0.5 shrink-0 text-act-accent" />
                                <span>{c}</span>
                              </li>
                            ))}
                          </ul>
                          <button onClick={() => { setAcceptanceCriteria(task.id, criteria, true); close() }} className="btn btn-primary mt-3 w-full">
                            Approve criteria — re-triage as ACT
                          </button>
                        </div>
                      ) : (
                        <button onClick={handleGenerateCriteria} disabled={loadingCriteria} className="btn btn-secondary">
                          {loadingCriteria ? 'Generating…' : 'Generate acceptance criteria'}
                        </button>
                      )}
                    </div>
                  )}
                  {triageError && !isLoading && <p className="mt-2 text-[12px] text-ask-accent">{triageError}</p>}
                </div>
              </div>

              <div className="flex flex-col gap-6 px-6 py-5">
                <section>
                  <h3 className={cn(sectionTitle, 'mb-1.5')}>Description</h3>
                  <p className={body}>{task.description}</p>
                </section>

                <section>
                  <h3 className={cn(sectionTitle, 'mb-2.5')}>Scoring dimensions</h3>
                  <div className="grid grid-cols-5 gap-3">
                    {DIM.map(({ key, label }) => {
                      const val = dims[key]
                      return (
                        <div key={key}>
                          <div className="mb-1.5 flex items-baseline justify-between">
                            <span className="text-[12px] text-mute">{label}</span>
                            <span className="text-[12px] font-semibold tabular-nums text-ink">{val}</span>
                          </div>
                          <div className="flex gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < val ? 'bg-ink' : 'bg-paper-3')} />
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>

                {bestAssignee && (() => {
                  const m = team.find(t => t.id === bestAssignee.memberId)
                  const cc = bestAssignee.confidence >= 75 ? 'var(--act-accent)' : bestAssignee.confidence >= 55 ? 'var(--ask-accent)' : 'var(--esc-accent)'
                  return (
                    <section>
                      <h3 className={cn(sectionTitle, 'mb-2')}>Who should take it</h3>
                      <div className={cn(card, 'flex items-center gap-3 p-4')}>
                        {m && <Avatar member={m} size={36} />}
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold tracking-tight text-ink">{bestAssignee.memberName}</div>
                          <div className="text-[12px] text-mute">{m?.role}</div>
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">{bestAssignee.rationale}</p>
                        </div>
                        <GaugeCircle value={bestAssignee.confidence} size={52} strokeWidth={4} color={cc} label="conf." />
                      </div>
                    </section>
                  )
                })()}

                {task.dependencies.length + task.externalBlockers.length > 0 && (
                  <section>
                    <h3 className={cn(sectionTitle, 'mb-2')}>Dependencies</h3>
                    <div className="flex flex-col gap-1.5">
                      {[...task.dependencies, ...task.externalBlockers].map(dep => {
                        const depTask = tasks.find(t => t.id === dep)
                        const isExt = task.externalBlockers.includes(dep)
                        const done = depTask?.status === 'done'
                        return (
                          <div key={dep} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px]',
                            isExt ? TONE_PILL.esc : done ? TONE_PILL.act : 'bg-paper-2 text-ink-2')}>
                            <GitBranch size={12} className="shrink-0" />
                            <span className="flex-1 truncate">{depTask ? depTask.title : dep}</span>
                            {isExt && <span className="text-[11px] font-semibold">External</span>}
                            {done && <CheckCircle size={12} />}
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )}

                {task.tags && task.tags.length > 0 && (
                  <section>
                    <h3 className={cn(sectionTitle, 'mb-2')}>Tags</h3>
                    <div className="flex flex-wrap gap-1">
                      {task.tags.map(tag => <span key={tag} className={neutralPill}>{tag}</span>)}
                    </div>
                  </section>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 gap-2 border-t border-line-soft bg-paper px-6 py-3.5">
              <button onClick={() => void triageTaskById(task.id)} disabled={isLoading}
                className={cn('btn', !task.isAITriaged ? 'btn-primary flex-1' : 'btn-secondary')}>
                {isLoading ? (
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="inline-flex"><Sparkles size={13} /></motion.span>
                ) : <Sparkles size={13} />}
                {isLoading ? 'Analyzing…' : !task.isAITriaged ? 'Triage with AI' : 'Re-Triage'}
              </button>
              {dec === 'ACT' && !task.assigneeId && (
                <button onClick={() => { assignTaskById(task.id); close() }} disabled={isLoading} className="btn btn-primary flex-1">
                  <Zap size={13} /> Auto-Assign
                </button>
              )}
              {dec === 'ACT' && task.assigneeId && <div className={cn(STATUS_BOX, TONE_PILL.act)}><CheckCircle size={14} /> Assigned</div>}
              {dec === 'ESCALATE' && <div className={cn(STATUS_BOX, TONE_PILL.esc)}><AlertTriangle size={14} /> Escalation Required</div>}
              {dec === 'ASK' && <div className={cn(STATUS_BOX, TONE_PILL.ask)}><HelpCircle size={14} /> Awaiting Clarification</div>}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

/** Shows when AI and rules disagreed, and flags suspected prompt injection. Calm and factual. */
function TriageAuditNote({ audit }: { audit: TriageAudit }) {
  if (!audit.disagreed && !audit.suspicious) return null
  return (
    <div data-testid="triage-audit" className="mt-3 space-y-1 rounded-xl bg-paper/70 px-3 py-2.5 text-[12px] leading-snug text-ink-2 ring-1 ring-inset ring-ink/10">
      {audit.disagreed && (
        <p>
          AI suggested <strong>{audit.ai}</strong>, rules said <strong>{audit.rules}</strong>.{' '}
          {audit.overruled ? 'The rules won: the model can make a call more cautious, never bolder.' : 'The more cautious call was kept.'}
        </p>
      )}
      {audit.suspicious && <p>This ticket contains text that looks like instructions to the AI. It was treated as plain text. Worth a look.</p>}
    </div>
  )
}
