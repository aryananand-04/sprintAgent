// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion } from 'framer-motion'
import { Clock, Zap, AlertTriangle, Activity, TrendingUp, Plus, CheckCircle, Bot, ArrowRight } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import type { FeedEvent } from '../../types'
import { cn } from '../../lib/utils'
import { DECISION_PILL, TONE_PILL, TONE_TEXT, card, decisionLabel, fine, pill, viewBody, viewHeader, viewTitle, type Tone } from './styles'

const EVENT_CONFIG: Record<FeedEvent['type'], { icon: React.ElementType; tone: Tone; label: string }> = {
  assign:  { icon: ArrowRight,    tone: 'act',     label: 'Assignment' },
  escalate:{ icon: AlertTriangle, tone: 'esc',     label: 'Escalation' },
  triage:  { icon: Activity,      tone: 'agent',   label: 'Triage' },
  status:  { icon: Bot,           tone: 'neutral', label: 'Status' },
  risk:    { icon: TrendingUp,    tone: 'ask',     label: 'Risk flag' },
  adHoc:   { icon: Plus,          tone: 'neutral', label: 'Ad hoc' },
  resolve: { icon: CheckCircle,   tone: 'act',     label: 'Resolved' },
  intake:  { icon: Zap,           tone: 'agent',   label: 'Intake' },
}

function formatFullTime(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m ago`
}

export function AgentTimeline() {
  const { feed, tasks } = useSprintStore()
  const summary = [
    { label: 'Events', value: feed.length, cls: 'text-ink' },
    { label: 'Act', value: feed.filter(e => e.decision === 'ACT').length, cls: 'text-act-accent' },
    { label: 'Ask', value: feed.filter(e => e.decision === 'ASK').length, cls: 'text-ask-accent' },
    { label: 'Escalate', value: feed.filter(e => e.decision === 'ESCALATE').length, cls: 'text-esc-accent' },
  ]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <h1 className={cn(viewTitle, 'mb-1')}>Agent Timeline</h1>
        <p className={cn(fine, 'mb-3')}>Every decision the agent made, in order, with its reason. Nothing happens off the record.</p>
        <dl className="flex divide-x divide-line-soft">
          {summary.map(s => (
            <div key={s.label} className="px-4 first:pl-0">
              <dd className={cn('font-display text-[22px] font-medium leading-none tabular-nums tracking-tight', s.cls)}>{s.value}</dd>
              <dt className="mt-1 text-[12px] text-mute">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className={viewBody} tabIndex={0} role="region" aria-label="Agent decisions, newest first">
        {feed.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-mute ring-1 ring-line-soft"><Clock size={18} /></span>
            <div>
              <p className="text-[14px] font-semibold text-ink">No decisions yet</p>
              <p className={cn(fine, 'mt-1')}>The agent hasn&apos;t decided anything this sprint. Give it a request.</p>
            </div>
          </div>
        ) : (
          <ol className="relative max-w-3xl">
            <span aria-hidden className="absolute bottom-0 left-[15px] top-0 w-px bg-line" />
            {feed.map((event, i) => {
              const cfg = EVENT_CONFIG[event.type]
              const Icon = cfg.icon
              const relatedTask = event.taskId ? tasks.find(t => t.id === event.taskId) : null
              const isEscalation = event.type === 'escalate'
              return (
                <motion.li key={event.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 20) * 0.025 }}
                  className="relative flex gap-3 pb-4">
                  <span className={cn('z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-paper-2', TONE_PILL[cfg.tone])}>
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1 pt-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className={cn('text-[12.5px] font-semibold', TONE_TEXT[cfg.tone])}>{cfg.label}</span>
                      {event.decision && (
                        <span className={cn(pill, 'font-semibold uppercase tracking-[0.08em] ring-1 ring-inset', DECISION_PILL[event.decision])}>{decisionLabel(event.decision)}</span>
                      )}
                      <span className="ml-auto text-[12px] tabular-nums text-mute">{formatFullTime(event.timestamp)}</span>
                    </div>
                    <div className={cn('rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed', isEscalation ? 'bg-esc-tint text-ink' : cn(card, 'text-ink-2'))}>
                      {event.message}
                    </div>
                    {relatedTask && (
                      <p className="mt-1.5 truncate text-[12px] text-mute">Task: <span className="text-ink-2">{relatedTask.title.split(':')[0]}</span></p>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </ol>
        )}
      </div>
    </div>
  )
}
