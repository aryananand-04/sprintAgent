// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Zap, ArrowRight, ArrowLeft,
  ShieldAlert, Inbox, Activity,
  BarChart2, GitBranch,
  Brain, Target, Users, MessageCircle,
  TrendingUp, CheckCircle, Wand2,
} from 'lucide-react'
import { SlackIcon } from '../ui/brand-icons'
import { cn } from '../../lib/utils'
import { Logo } from '../marketing/primitives'
import { TONE_PILL, TONE_SOLID, TONE_SURFACE, TONE_TEXT, ghostButton, pill, type Tone } from './styles'
import { useSprintStore, type View } from '../../store/useSprintStore'
import { useTour } from '../../hooks/useTour'

const SESSION_KEY = 'libra-guide-v2'

/* ── Slide definitions (every claim here must be true of the product) ─────── */
type Slide = {
  id: string
  tag: string | null
  headline: string
  sub: string | null
  features: { icon: React.ElementType; text: string }[] | null
  steps?: { num: string; icon: React.ElementType; tone: Tone; title: string; desc: string }[]
  stat: { value: string; label: string } | null
  cta: { label: string; view: string } | null
  tone: Tone
}

const SLIDES: Slide[] = [
  {
    id: 'intro', tag: null, tone: 'agent',
    headline: 'Your sprint, run by an agent you can audit.',
    sub: 'Sprint Agent triages work the moment it arrives, assigns what’s clear, asks one good question when a ticket is vague, and hands anything risky to a person, with its reasoning written down every time.',
    features: null, stat: null, cta: null,
  },
  {
    id: 'autonomous', tag: 'Core loop', tone: 'act',
    headline: 'Intake, triage, assign. Without a meeting.',
    sub: 'Describe a request in plain English, or let it arrive from GitHub, Linear, Jira or Slack. The agent scores it, decides Act, Ask or Escalate, and picks the best-fit person by skills and current load.',
    features: [
      { icon: Zap,   text: 'Triaged on arrival, no button to press' },
      { icon: Brain, text: 'Readable rules first; AI can only make a call more cautious' },
      { icon: Users, text: 'Assignment weighs skills, load and the sprint goal' },
    ],
    stat: null, cta: { label: 'Try it in Intake', view: 'intake' },
  },
  {
    id: 'decisions', tag: 'Decisions', tone: 'ask',
    headline: 'Act. Ask. Escalate.',
    sub: 'Every task gets exactly one verdict. Act when the agent can safely proceed. Ask when it needs one specific answer. Escalate when the decision carries risk or authority the agent doesn\'t have.',
    features: [
      { icon: CheckCircle,   text: 'Act: clear, manageable risk, reversible' },
      { icon: MessageCircle, text: 'Ask: one specific question the requester can answer in a line' },
      { icon: ShieldAlert,   text: 'Escalate: scope conflicts, compliance, anything irreversible' },
    ],
    stat: { value: '3', label: 'possible verdicts, always explained' }, cta: { label: 'See the Triage Queue', view: 'triage' },
  },
  {
    id: 'earned', tag: 'Earned autonomy', tone: 'agent',
    headline: 'It starts by suggesting. It earns the right to act.',
    sub: 'For each kind of work, the agent first only suggests who should take it. Every suggestion you accept or override is evidence. It acts on its own only when the evidence clears a published bar, and loses that when recent calls stop agreeing.',
    features: [
      { icon: Target,     text: 'Licences per kind of work: Suggest, Act with undo, Act' },
      { icon: TrendingUp, text: 'Promoted on 95% confidence, demoted on recent drift' },
      { icon: Activity,   text: 'Every decision in a hash-chained log you can verify' },
    ],
    stat: null, cta: { label: 'See the licences', view: 'autonomy' },
  },
  {
    id: 'loop', tag: 'Always on', tone: 'act',
    headline: 'The agent keeps watch, so you don’t have to.',
    sub: 'Every few minutes, on the server, the agent checks load, blocked work, pace and open escalations. When someone is overloaded it moves their smallest task to someone with room, if its licence allows; otherwise it suggests the move.',
    features: [
      { icon: Users,      text: 'Rebalances load within its licence' },
      { icon: GitBranch,  text: 'Chases blocked work and nudges stale escalations' },
      { icon: TrendingUp, text: 'Warns when the sprint falls behind pace' },
    ],
    stat: null, cta: { label: 'Watch the agent feed', view: 'sprint' },
  },
  {
    id: 'intelligence', tag: 'Planning', tone: 'agent',
    headline: 'A backlog from a brief. Real issues from GitHub.',
    sub: 'Describe what you want to ship and the agent drafts a prioritized backlog for you to review. Or connect a repo and its open issues are imported, triaged and kept in sync.',
    features: [
      { icon: Wand2,     text: 'Sprint Planner: a paragraph in, a reviewed backlog out' },
      { icon: GitBranch, text: 'GitHub, Linear and Jira: imported, triaged, kept in sync' },
      { icon: Target,    text: 'Goal fit: flags work that doesn’t serve the sprint goal' },
    ],
    stat: null, cta: { label: 'Open the Sprint Planner', view: 'planner' },
  },
  {
    id: 'comms', tag: 'Communication', tone: 'ask',
    headline: 'Nobody writes a status update.',
    sub: 'At 9am the agent posts a standup written from what actually happened: each person’s yesterday, today and blockers. Escalations reach Slack with a Resolve button, and briefings are written for each role.',
    features: [
      { icon: SlackIcon, text: 'Escalations and ASK questions answered right in Slack' },
      { icon: BarChart2, text: 'Briefings for the team, the PM and the manager' },
      { icon: Zap,       text: 'A daily standup, written for you' },
    ],
    stat: null, cta: { label: 'See the briefings', view: 'briefings' },
  },
  {
    id: 'analytics', tag: 'Accountability', tone: 'esc',
    headline: 'Every decision is on the record.',
    sub: 'The feed narrates each action with its reason. Sprint Review shows burndown, velocity and a retrospective, and the Team Report shows how the agent’s calls held up, measured from what happened next rather than from the agent’s own opinion.',
    features: [
      { icon: Activity,   text: 'A live, reasoned log of every agent action' },
      { icon: TrendingUp, text: 'Burndown, velocity and a written retrospective' },
      { icon: Users,      text: 'Calibration: how often its calls held up, sprint by sprint' },
    ],
    stat: null, cta: { label: 'Open Sprint Review', view: 'review' },
  },
  {
    id: 'start', tag: 'Get started', tone: 'agent',
    headline: 'Three things to try in the next five minutes.',
    sub: null, features: null,
    steps: [
      { num: '01', icon: Inbox,       tone: 'act',   title: 'File a request in Intake', desc: 'Try: “Salesforce connector returning stale data on pipeline records.” Watch the agent triage and assign it.' },
      { num: '02', icon: ShieldAlert, tone: 'esc',   title: 'Resolve an escalation', desc: 'Two items need your call. Resolve one and the agent picks the work back up.' },
      { num: '03', icon: Wand2,       tone: 'agent', title: 'Draft a backlog', desc: 'Open the Sprint Planner, paste a product brief and review what comes back.' },
    ],
    stat: null, cta: { label: 'Open Intake and start', view: 'intake' },
  },
]

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir < 0 ? 40 : -40, opacity: 0 }),
}

export function GuidedOverlay() {
  const { setView } = useSprintStore()
  const { start: startTour } = useTour()
  // Client-only component: decide visibility from storage on first render (no effect-driven flash).
  const [visible, setVisible]   = useState(() => {
    try {
      const forced = new URLSearchParams(window.location.search).get('guide') === 'true'
      return forced || !localStorage.getItem(SESSION_KEY)
    } catch { return false }
  })
  const [page, setPage]         = useState(0)
  const [direction, setDirection] = useState(1)

  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get('guide') === 'true'
    if (forced) {
      // ?guide=true resets and shows — but strip the param from URL immediately
      // so a plain refresh doesn't re-trigger it
      localStorage.removeItem(SESSION_KEY)
      const clean = window.location.pathname + window.location.hash
      window.history.replaceState(null, '', clean)
    }
  }, [])

  const dismiss = useCallback((goTo?: string) => {
    localStorage.setItem(SESSION_KEY, '1')
    setVisible(false)
    if (goTo) setTimeout(() => setView(goTo as View), 300)
  }, [setView])

  const goNext = useCallback(() => {
    if (page < SLIDES.length - 1) { setDirection(1); setPage(p => p + 1) }
  }, [page])
  const goPrev = useCallback(() => {
    if (page > 0) { setDirection(-1); setPage(p => p - 1) }
  }, [page])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!visible) return
      if (e.key === 'Escape') dismiss()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft')  goPrev()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, dismiss, goNext, goPrev])

  const slide = SLIDES[page]

  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => dismiss()} className="fixed inset-0 z-[10000] bg-ink/40 backdrop-blur-[3px]" />

          {/* Outer div owns position/size; motion.div owns animation only */}
          <div className="fixed left-1/2 top-1/2 z-[10001] flex max-h-[calc(100vh-40px)] w-[min(600px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col">
          <motion.div
            initial={{ opacity: 0, scale: 0.93 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            role="dialog" aria-modal="true" aria-label="Welcome to Sprint Agent"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.75rem] bg-paper shadow-lift ring-1 ring-line"
          >
            <div className="h-1 bg-paper-3">
              <motion.div className={cn('h-full', TONE_SOLID[slide.tone])}
                animate={{ width: `${((page + 1) / SLIDES.length) * 100}%` }} transition={{ duration: 0.4, ease: 'easeOut' }} />
            </div>

            <div className="flex items-center justify-between px-6 pb-2 pt-5">
              <div className="flex items-center gap-2.5">
                <Logo className="text-[15px]" />
                {slide.tag && <span className={cn(pill, 'font-semibold', TONE_PILL[slide.tone])}>{slide.tag}</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] tabular-nums text-mute">{page + 1} / {SLIDES.length}</span>
                <button onClick={() => dismiss()} aria-label="Close welcome" className={ghostButton}><X size={15} strokeWidth={1.75} /></button>
              </div>
            </div>

            <div className="relative min-h-0 flex-1 overflow-y-auto">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div key={page} custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit"
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="px-6 pb-5 pt-3">
                  <h2 className="mb-3 font-display text-[30px] font-medium leading-[1.08] tracking-[-0.03em] text-ink">{slide.headline}</h2>
                  {slide.sub && <p className="mb-5 max-w-[500px] text-[14px] leading-relaxed text-ink-2">{slide.sub}</p>}

                  {slide.features && (
                    <div className="mb-5 flex flex-col gap-2">
                      {slide.features.map((f, i) => {
                        const Icon = f.icon
                        return (
                          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                            className="flex items-center gap-3 rounded-xl bg-paper-2 px-3.5 py-2.5">
                            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONE_PILL[slide.tone])}><Icon size={15} strokeWidth={1.75} /></span>
                            <span className="text-[13.5px] font-medium text-ink">{f.text}</span>
                          </motion.div>
                        )
                      })}
                    </div>
                  )}

                  {slide.steps && (
                    <div className="mb-2 flex flex-col gap-2">
                      {slide.steps.map((st, i) => {
                        const Icon = st.icon
                        return (
                          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                            className={cn('flex gap-3 rounded-2xl px-4 py-3.5', TONE_SURFACE[st.tone])}>
                            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper/70', TONE_TEXT[st.tone])}><Icon size={15} strokeWidth={1.75} /></span>
                            <div>
                              <div className="mb-0.5 text-[14px] font-semibold tracking-tight text-ink"><span className={cn('mr-1.5 tabular-nums', TONE_TEXT[st.tone])}>{st.num}</span>{st.title}</div>
                              <p className="text-[13px] leading-relaxed text-ink-2">{st.desc}</p>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  )}

                  {slide.stat && (
                    <div className={cn('inline-flex items-baseline gap-2 rounded-xl px-4 py-2.5', TONE_SURFACE[slide.tone])}>
                      <span className={cn('font-display text-[26px] font-medium leading-none tracking-tight', TONE_TEXT[slide.tone])}>{slide.stat.value}</span>
                      <span className="text-[13px] text-ink-2">{slide.stat.label}</span>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between border-t border-line-soft px-6 py-4">
              <div className="flex gap-1.5" role="tablist" aria-label="Slides">
                {SLIDES.map((sl, i) => (
                  <button key={sl.id} role="tab" aria-selected={i === page} aria-label={`Slide ${i + 1}`}
                    onClick={() => { setDirection(i > page ? 1 : -1); setPage(i) }}
                    className={cn('h-1.5 rounded-full transition-[width,background-color] duration-200', i === page ? cn('w-5', TONE_SOLID[slide.tone]) : 'w-1.5 bg-line')} />
                ))}
              </div>
              <div className="flex gap-2">
                {page > 0 && (
                  <button onClick={goPrev} className="btn btn-secondary"><ArrowLeft size={14} strokeWidth={1.75} /> Prev</button>
                )}
                {page < SLIDES.length - 1 ? (
                  <button onClick={goNext} className="btn btn-primary">Next <ArrowRight size={14} strokeWidth={2} /></button>
                ) : (
                  <>
                    <button onClick={() => { dismiss(); setTimeout(() => startTour((v) => setView(v as View)), 200) }} className="btn btn-secondary">
                      Contextual tour
                    </button>
                    <button onClick={() => dismiss(slide.cta?.view)} className="btn btn-primary">
                      {slide.cta?.label} <ArrowRight size={14} strokeWidth={2} />
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="pb-3 text-center text-[11.5px] text-mute">← → to move · Esc to close</div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
