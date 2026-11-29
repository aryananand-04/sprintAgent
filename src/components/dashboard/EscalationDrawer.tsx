// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, CheckCircle, Clock, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useSprintStore } from '../../store/useSprintStore'
import { useCan } from '../auth/SessionProvider'
import type { EscalationItem } from '../../types'
import { cn } from '../../lib/utils'
import { TONE_PILL, TONE_SURFACE, TONE_TEXT, card, fine, pill, sectionTitle, viewBody, viewHeader, viewTitle, type Tone } from './styles'

const CAT_LABEL: Record<EscalationItem['category'], string> = {
  'missing-criteria': 'Missing criteria',
  'scope-conflict':   'Scope conflict',
  'blocker':          'Blocker',
  'capacity':         'Capacity',
  'ambiguous':        'Ambiguous',
  'stakeholder':      'Stakeholder',
}

const URG: Record<EscalationItem['urgency'], { tone: Tone; label: string }> = {
  critical: { tone: 'esc',     label: 'Critical' },
  high:     { tone: 'ask',     label: 'High' },
  medium:   { tone: 'neutral', label: 'Medium' },
  low:      { tone: 'neutral', label: 'Low' },
}

function formatTime(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  return m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`
}

function EscCard({ esc, onResolve }: { esc: EscalationItem; onResolve: (id: string) => void }) {
  const canResolve = useCan('escalation:resolve')
  const [open, setOpen] = useState(!esc.resolved)
  const u = URG[esc.urgency]
  const tinted = !esc.resolved && u.tone !== 'neutral'

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: esc.resolved ? 0.6 : 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.15 }}
      className={cn('w-full overflow-hidden rounded-2xl', tinted ? TONE_SURFACE[u.tone] : card)}
    >
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left">
        <AlertTriangle size={16} strokeWidth={2} className={cn('mt-0.5 shrink-0', esc.resolved ? 'text-mute' : TONE_TEXT[u.tone])} />
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {esc.resolved
              ? <span className={cn(pill, 'font-semibold', TONE_PILL.act)}>Resolved</span>
              : <span className={cn(pill, 'font-semibold', tinted ? 'bg-paper/70 ' + TONE_TEXT[u.tone] : TONE_PILL.neutral)}>{u.label}</span>}
            <span className="text-[12px] font-medium text-mute">{CAT_LABEL[esc.category]}</span>
          </div>
          <p className={cn('mb-1 text-[14px] font-semibold leading-snug tracking-[-0.01em]', esc.resolved ? 'text-mute' : 'text-ink')}>{esc.taskTitle}</p>
          <div className="flex items-center gap-1 text-[12px] text-mute">
            <Clock size={12} /> {formatTime(esc.createdAt)}
          </div>
        </div>
        <ChevronDown size={16} className={cn('mt-0.5 shrink-0 text-mute transition-transform', open && 'rotate-180')} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body"
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3 px-4 pb-4 pl-11">
              <div>
                <p className="mb-1 text-[12px] font-semibold text-mute">Why it was escalated</p>
                <p className="text-[13px] leading-relaxed text-ink-2">{esc.reason}</p>
              </div>
              <div className="rounded-xl bg-paper px-3.5 py-3 shadow-soft ring-1 ring-line-soft">
                <p className="mb-1 text-[12px] font-semibold text-agent-accent">Agent recommendation</p>
                <p className="text-[13px] font-medium leading-relaxed text-ink">{esc.recommendation}</p>
              </div>
              {!esc.resolved && canResolve && (
                <button onClick={e => { e.stopPropagation(); onResolve(esc.id) }} className="btn btn-primary w-full">
                  <CheckCircle size={14} /> Mark Resolved
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export function EscalationPanel() {
  const { escalations, resolveEscalation } = useSprintStore()
  const open = escalations.filter(e => !e.resolved)
  const resolved = escalations.filter(e => e.resolved)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <div className="mb-1 flex items-center gap-2.5">
          <h1 data-tour-step="6" className={viewTitle}>Escalations</h1>
          {open.length > 0 && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className={cn(pill, 'font-semibold tabular-nums', TONE_PILL.esc)}>{open.length} open</motion.span>
          )}
        </div>
        <p className={fine}>The calls the agent won’t make on its own: each one needs a person.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-3')}>
        {open.length === 0 && resolved.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-2 pb-3 pt-5 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-act-tint text-act-accent"><CheckCircle size={18} /></span>
            <p className="text-[14px] font-semibold text-act-accent">All {resolved.length} resolved</p>
            <p className={fine}>No decisions waiting on anyone.</p>
          </motion.div>
        )}

        {open.length === 0 && resolved.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center">
            <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-act-tint text-act-accent"><CheckCircle size={18} /></motion.span>
            <div>
              <p className="text-[14px] font-semibold text-ink">Nothing needs a human</p>
              <p className={cn(fine, 'mt-1')}>No escalations open. Enjoy it while it lasts.</p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <AnimatePresence>
            {open.map(esc => <EscCard key={esc.id} esc={esc} onResolve={resolveEscalation} />)}
          </AnimatePresence>
        </div>

        {resolved.length > 0 && (
          <section className="mt-4">
            <h2 className={cn(sectionTitle, 'mb-2 px-1')}>Resolved <span className="font-normal text-mute">({resolved.length})</span></h2>
            <div className="flex flex-col gap-2">
              {resolved.map(esc => <EscCard key={esc.id} esc={esc} onResolve={resolveEscalation} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
