// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, Zap, AlertTriangle } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import { TaskCard } from './TaskCard'
import { GitHubImport } from './GitHubImport'
import { checkForDuplicate, type DuplicateResult } from '../../services/duplicateDetection'
import type { UrgencyLevel } from '../../types'
import { cn } from '../../lib/utils'
import { DECISION_PILL, TONE_PILL, card, decisionLabel, field, fine, pill, sectionTitle, viewBody, viewHeader, viewTitle } from './styles'

const URGENCY_OPTIONS: { value: UrgencyLevel; label: string }[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'high',     label: 'High' },
  { value: 'medium',   label: 'Medium' },
  { value: 'low',      label: 'Low' },
]

export function IntakeInbox() {
  const { tasks, addAdHocTask } = useSprintStore()
  const [input, setInput] = useState('')
  const [urgency, setUrgency] = useState<UrgencyLevel>('medium')
  const [submitting, setSubmitting] = useState(false)
  const [lastAdded, setLastAdded] = useState<string | null>(null)
  const [duplicate, setDuplicate] = useState<DuplicateResult | null>(null)
  const [checkingDup, setCheckingDup] = useState(false)

  const backlogTasks = tasks.filter(t => t.status === 'backlog' || t.isNew)
  const recentAdHoc  = tasks.filter(t => t.isAdHoc).slice(0, 5)

  const handleCheckDuplicate = async (text: string) => {
    if (!text.trim() || checkingDup) return
    setCheckingDup(true)
    const result = await checkForDuplicate(text, tasks)
    setDuplicate(result)
    setCheckingDup(false)
  }

  const handleSubmit = () => {
    if (!input.trim() || submitting) return
    setSubmitting(true)
    const title = input.trim()
    // Agent takes over immediately: addAdHocTask → auto-triage → auto-assign
    addAdHocTask(title, `Submitted via intake. Urgency: ${urgency}.`, urgency)
    setLastAdded(title)
    setInput('')
    setDuplicate(null)
    setSubmitting(false)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <div className="mb-1 flex items-center gap-2.5">
          <h1 className={viewTitle}>Intake</h1>
          <AnimatePresence>
            {backlogTasks.length > 0 && (
              <motion.span key={backlogTasks.length}
                initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className={cn(pill, 'font-semibold tabular-nums', TONE_PILL.agent)}
              >{backlogTasks.length} waiting</motion.span>
            )}
          </AnimatePresence>
        </div>
        <p className={fine}>Describe a request. The agent triages and assigns it; nobody has to click anything.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-6')}>
        {/* Submit form */}
        <section className={cn(card, 'p-4')}>
          <textarea
            data-tour-step="4"
            value={input}
            onChange={e => { setInput(e.target.value); setDuplicate(null) }}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit() }}
            onBlur={() => handleCheckDuplicate(input)}
            placeholder="Describe the request… the agent handles everything from here"
            rows={3}
            className={cn(field, 'resize-none bg-paper-2 px-3.5 py-3 text-[14px] leading-relaxed')}
          />

          {duplicate?.isDuplicate && (
            <div className={cn('mt-2 flex items-start gap-2 rounded-xl px-3 py-2.5', TONE_PILL.ask)}>
              <AlertTriangle size={14} className="mt-0.5 shrink-0" strokeWidth={1.75} />
              <span className="text-[12.5px] leading-relaxed text-ink">
                <strong className="text-ask-accent">Possible duplicate ({duplicate.similarity}%):</strong> &quot;{duplicate.similarTaskTitle}&quot; is already in the backlog. {duplicate.reason}
              </span>
            </div>
          )}

          <div className="mt-3 flex items-center gap-2">
            <label className="flex items-center gap-2 text-[12.5px] text-mute">
              Urgency
              <select value={urgency} onChange={e => setUrgency(e.target.value as UrgencyLevel)}
                className="h-8 rounded-lg bg-paper px-2 text-[13px] font-medium text-ink ring-1 ring-inset ring-line outline-none focus:ring-2 focus:ring-agent-accent">
                {URGENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <button onClick={handleSubmit} disabled={!input.trim() || submitting} className="btn btn-primary ml-auto">
              <Zap size={13} strokeWidth={2} />
              {submitting ? 'Handing off…' : 'Hand off to Agent'}
              <span className="text-[11px] opacity-60">⌘↵</span>
            </button>
          </div>

          <AnimatePresence>
            {lastAdded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className={cn('mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5', TONE_PILL.act)}>
                  <CheckCircle size={14} className="mt-0.5 shrink-0" strokeWidth={1.75} />
                  <div className="text-[12.5px] leading-relaxed text-ink-2">
                    <span className="font-semibold text-act-accent">The agent has it:</span> &quot;{lastAdded}&quot;. Watch the feed for the triage call and the assignment.
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className={cn(card, 'overflow-hidden')}>
          <GitHubImport />
        </section>

        {recentAdHoc.length > 0 && (
          <section>
            <h2 className={cn(sectionTitle, 'mb-2')}>Recent requests</h2>
            <div className="flex flex-col gap-1.5">
              {recentAdHoc.map(task => (
                <div key={task.id} className={cn(card, 'flex items-center gap-3 px-3.5 py-2.5')}>
                  <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{task.title}</p>
                  {task.decision && (
                    <span className={cn(pill, 'shrink-0 font-semibold uppercase tracking-[0.08em] ring-1 ring-inset', DECISION_PILL[task.decision])}>{decisionLabel(task.decision)}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className={cn(sectionTitle, 'mb-2')}>Backlog <span className="font-normal text-mute">({backlogTasks.length})</span></h2>
          {backlogTasks.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-act-tint text-act-accent"><CheckCircle size={16} strokeWidth={1.75} /></span>
              <p className="text-[13px] font-medium text-mute">Backlog clear</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {backlogTasks.map(task => <TaskCard key={task.id} task={task} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
