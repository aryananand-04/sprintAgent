// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState, useRef, useLayoutEffect } from 'react'
import { motion, AnimatePresence, type Transition } from 'framer-motion'
import { X, Bot, Zap, AlertTriangle, Activity, TrendingUp, Plus, CheckCircle, ArrowRight } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import type { FeedEvent } from '../../types'
import { cn } from '../../lib/utils'
import { TONE_PILL, ghostButton, pill, type Tone } from './styles'

/* ── Shared animation config (matches DynamicIslandTOC) ── */
const islandTransition: Transition = {
  type: 'tween',
  ease: [0.22, 1, 0.36, 1],
  duration: 0.5,
}

/* ── Sprint progress ring ── */
function SprintRing({ pct }: { pct: number }) {
  const size = 24
  const sw = 2.5
  const r = (size - sw) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90" aria-label={`Sprint ${pct}% done`} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={sw} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="var(--agent-accent)" strokeWidth={sw}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />
    </svg>
  )
}

/* ── Event types, in the same tones as everywhere else ── */
const EVENT_META: Record<FeedEvent['type'], { tag: string; tone: Tone; icon: React.ElementType }> = {
  assign:  { tag: 'Assigned',  tone: 'act',     icon: ArrowRight    },
  escalate:{ tag: 'Escalated', tone: 'esc',     icon: AlertTriangle },
  triage:  { tag: 'Triage',    tone: 'neutral', icon: Activity      },
  status:  { tag: 'Status',    tone: 'neutral', icon: Bot           },
  risk:    { tag: 'Risk',      tone: 'ask',     icon: TrendingUp    },
  adHoc:   { tag: 'Ad hoc',    tone: 'neutral', icon: Plus          },
  resolve: { tag: 'Resolved',  tone: 'act',     icon: CheckCircle   },
  intake:  { tag: 'Intake',    tone: 'agent',   icon: Zap           },
}

function formatTime(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h`
}

/* ── Feed item row (expanded state) ── */
function FeedRow({ event, isLatest }: { event: FeedEvent; isLatest: boolean }) {
  const meta = EVENT_META[event.type]
  const isEsc = event.type === 'escalate'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: isLatest ? 0 : 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: isLatest ? 0.06 : 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={cn('flex items-start gap-2.5 rounded-xl px-3 py-2', isEsc ? 'bg-esc-tint' : isLatest && 'bg-paper-2')}
    >
      <span className={cn(pill, 'mt-px w-[68px] shrink-0 justify-center font-semibold', TONE_PILL[meta.tone])}>{meta.tag}</span>
      <p className={cn('line-clamp-2 min-w-0 flex-1 text-[12.5px] leading-relaxed', isEsc ? 'font-medium text-ink' : 'text-ink-2')}>{event.message}</p>
      <span className="shrink-0 pt-0.5 text-[11px] tabular-nums text-mute">{formatTime(event.timestamp)}</span>
    </motion.div>
  )
}

const FILTER_LABEL = { all: 'All', ACT: 'Act', ASK: 'Ask', ESCALATE: 'Escalate' } as const
const FILTER_ACTIVE = { all: 'bg-ink text-paper', ACT: 'bg-act-accent text-paper', ASK: 'bg-ask-accent text-paper', ESCALATE: 'bg-esc-accent text-paper' } as const

/* ── Main floating island ── */
export function AgentFeedIsland({ hideIsland = false }: { hideIsland?: boolean }) {
  const { feed, sprint, escalations, actionHistory, undoLastAgentAction } = useSprintStore()
  const [isExpanded, setIsExpanded] = useState(false)
  const [feedFilter, setFeedFilter] = useState<'all' | 'ACT' | 'ASK' | 'ESCALATE'>('all')
  const feedListRef = useRef<HTMLDivElement>(null)

  const filteredFeed = feedFilter === 'all' ? feed : feed.filter(e => e.decision === feedFilter)
  const latestId = feed[0]?.id

  // Scroll to top synchronously (before paint) when expanding or new event arrives
  useLayoutEffect(() => {
    if (isExpanded && feedListRef.current) {
      feedListRef.current.scrollTop = 0
    }
  }, [isExpanded, latestId])

  const pct = sprint.committedPoints > 0 ? Math.round((sprint.completedPoints / sprint.committedPoints) * 100) : 0
  const latest = feed[0]
  // Count UNRESOLVED escalations — goes up when new ones appear, down when resolved
  const escCount = escalations.filter(e => !e.resolved).length
  const escPill = escCount > 0 && <span className={cn(pill, 'shrink-0 font-semibold', TONE_PILL.esc)}>{escCount} to decide</span>

  return (
    <>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={islandTransition}
            className="fixed inset-0 z-[9998] bg-ink/20 backdrop-blur-[3px]"
            onClick={() => { setIsExpanded(false); setFeedFilter('all') }}
          />
        )}
      </AnimatePresence>

      {/* Island — hidden smoothly when Agent Settings is open */}
      <AnimatePresence>
      {!hideIsland && (
      <motion.div
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26, delay: hideIsland ? 0 : 0.2 }}
        data-agent-island
        style={{ x: '-50%' }}
        className="fixed bottom-6 left-1/2 z-[9999]"
      >
        <motion.div
          onClick={() => { if (!isExpanded) { setIsExpanded(true); setFeedFilter('all') } }}
          initial={false}
          animate={{
            width: isExpanded ? Math.min(380, window.innerWidth - 16) : Math.min(320, window.innerWidth - 16),
            height: isExpanded ? 440 : 52,
            borderRadius: isExpanded ? 24 : 26,
          }}
          transition={islandTransition}
          className={cn('relative overflow-hidden bg-paper shadow-lift ring-1 ring-line', !isExpanded && 'cursor-pointer')}
        >
          {/* ── PILL STATE ── */}
          <motion.div
            initial={false}
            animate={{ opacity: isExpanded ? 0 : 1, scale: isExpanded ? 0.95 : 1, filter: isExpanded ? 'blur(4px)' : 'blur(0px)' }}
            transition={{ ...islandTransition, delay: isExpanded ? 0 : 0.1 }}
            className={cn('absolute inset-0 flex items-center gap-2.5 px-4', isExpanded ? 'pointer-events-none' : 'pointer-events-auto')}
          >
            <span data-tour-step="3" className="live-dot" />
            <div className="relative flex h-full flex-1 items-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={latest?.id || 'empty'}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="block w-full truncate text-[13px] font-medium tracking-tight text-ink"
                >
                  {latest ? latest.message : 'Agent standing by'}
                </motion.span>
              </AnimatePresence>
            </div>
            {escPill}
            <SprintRing pct={pct} />
          </motion.div>

          {/* ── EXPANDED STATE ── */}
          <motion.div
            initial={false}
            animate={{ opacity: isExpanded ? 1 : 0, scale: isExpanded ? 1 : 1.04 }}
            transition={{ ...islandTransition, delay: isExpanded ? 0.1 : 0 }}
            className={cn('absolute inset-0 flex flex-col', isExpanded ? 'pointer-events-auto' : 'pointer-events-none')}
          >
            <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
              <div className="flex items-center gap-2">
                <span className="live-dot" />
                <span className="text-[14px] font-semibold tracking-tight text-ink">Agent feed</span>
                {feed.length > 0 && <span className="text-[12px] tabular-nums text-mute">{feed.length}</span>}
              </div>
              <div className="flex items-center gap-1.5">
                {escPill}
                {actionHistory.length > 0 && (
                  <button onClick={e => { e.stopPropagation(); undoLastAgentAction() }} title="Undo last agent action"
                    className="btn btn-secondary !h-7 !px-2.5 !text-[12px]">
                    ↩ Undo
                  </button>
                )}
                <button onClick={e => { e.stopPropagation(); setIsExpanded(false); setFeedFilter('all') }} aria-label="Collapse agent feed" className={ghostButton}>
                  <X size={15} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="shrink-0 px-4">
              <div className="mb-1.5 flex justify-between text-[12px]">
                <span className="font-medium text-ink-2">{sprint.name}</span>
                <span className="tabular-nums text-mute">{sprint.completedPoints}/{sprint.committedPoints} pts · {pct}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-paper-3">
                <motion.div className="h-full rounded-full bg-agent-accent"
                  initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>

            <div className="flex shrink-0 gap-1.5 px-4 pt-3" role="group" aria-label="Filter the feed">
              {(['all', 'ACT', 'ASK', 'ESCALATE'] as const).map(f => {
                const active = feedFilter === f
                const count = f === 'all' ? feed.length : feed.filter(e => e.decision === f).length
                return (
                  <button key={f} onClick={e => { e.stopPropagation(); setFeedFilter(f) }} aria-pressed={active}
                    className={cn('rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors',
                      active ? FILTER_ACTIVE[f] : 'bg-paper-2 text-ink-2 ring-1 ring-inset ring-line-soft hover:bg-paper-3')}>
                    {FILTER_LABEL[f]} <span className="tabular-nums opacity-70">{count}</span>
                  </button>
                )
              })}
            </div>

            {/* Feed log — keyed by filter so list remounts cleanly on filter change */}
            <div ref={feedListRef} key={feedFilter} role="region" aria-label="Agent feed" tabIndex={0} className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
              {feed.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-8">
                  <Bot size={20} className="text-mute" strokeWidth={1.5} />
                  <p className="text-center text-[12.5px] text-mute">No events yet. Trigger a scenario to start.</p>
                </div>
              ) : filteredFeed.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 px-4 py-7">
                  <p className="text-center text-[12.5px] text-mute">
                    No <strong className="text-ink">{FILTER_LABEL[feedFilter]}</strong> decisions in the feed yet.
                  </p>
                  <button onClick={e => { e.stopPropagation(); setFeedFilter('all') }} className="text-[12px] font-medium text-agent-accent underline">
                    Show all
                  </button>
                </div>
              ) : (
                filteredFeed.map((event) => <FeedRow key={event.id} event={event} isLatest={event.id === latestId} />)
              )}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
      )}
      </AnimatePresence>
    </>
  )
}
