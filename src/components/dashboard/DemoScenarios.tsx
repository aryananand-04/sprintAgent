// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, X, AlertCircle, PaintbrushIcon, Users, MessageCircle, Package, Check } from 'lucide-react'
import { useState } from 'react'
import { useSprintStore } from '../../store/useSprintStore'
import { useCan } from '../auth/SessionProvider'
import { cn } from '../../lib/utils'
import { ghostButton } from './styles'

const SCENARIOS: { id: string; icon: React.ElementType; label: string; description: string; isUrgent?: boolean }[] = [
  { id: 'urgent-bug',    icon: AlertCircle,    label: 'Urgent Bug',        description: 'CRITICAL: Checkout 500 errors in production', isUrgent: true },
  { id: 'blocked-design',icon: PaintbrushIcon, label: 'Design Blocked',     description: 'Checkout UI waiting on sign-off' },
  { id: 'overloaded',    icon: Users,          label: 'Engineer Overloaded',description: 'Dev Mehta hits 98% capacity' },
  { id: 'vague-request', icon: MessageCircle,  label: 'Vague Request',      description: '"Make checkout feel more premium"' },
  { id: 'scope-creep',   icon: Package,        label: 'Scope Creep',        description: '"Quick" loyalty points: 8+ days' },
]

export function DemoScenarios() {
  const { isDemoOpen, setDemoOpen, triggerScenario, setView } = useSprintStore()
  const [firing, setFiring] = useState<string | null>(null)
  // Track scenarios fired this session — cooldown prevents re-trigger
  const [fired, setFired] = useState<Set<string>>(new Set())

  const canRun = useCan('scenario:run')

  const handle = (id: string) => {
    if (!canRun || firing || fired.has(id)) return
    setFiring(id)
    triggerScenario(id)
    if (['urgent-bug', 'vague-request', 'scope-creep'].includes(id)) setView('intake')
    else if (id === 'overloaded') setView('escalations')
    else setView('sprint')
    setTimeout(() => {
      setFired(prev => new Set([...prev, id]))
      setFiring(null)
      setDemoOpen(false)
    }, 1000)
  }

  return (
    <>
      <button
        onClick={() => setDemoOpen(true)}
        // Phones: sit above the agent feed pill, which is centred at the bottom.
        className="fixed bottom-[84px] right-5 z-30 flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-paper shadow-lift transition-colors hover:bg-ink-2 sm:bottom-6"
      >
        <Zap size={14} /> Simulate
        {fired.size > 0 && <span className="ml-0.5 rounded-full bg-paper/20 px-1.5 text-[11px] tabular-nums">{fired.size}/{SCENARIOS.length}</span>}
      </button>

      <AnimatePresence>
        {isDemoOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDemoOpen(false)} className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-[2px]" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ type: 'spring', damping: 26, stiffness: 340 }}
              role="dialog" aria-label="Simulate an event"
              className="fixed bottom-[132px] right-5 z-50 w-[min(320px,calc(100vw-40px))] overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line sm:bottom-[76px]"
            >
              <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[14px] font-semibold tracking-tight text-ink"><Zap size={14} className="text-agent-accent" /> Simulate Event</div>
                  <p className="text-[12px] text-mute">Drop a real-world sprint event in and watch the agent respond.</p>
                </div>
                <button onClick={() => setDemoOpen(false)} aria-label="Close" className={ghostButton}><X size={15} /></button>
              </div>

              <div className="flex flex-col gap-0.5 p-1.5">
                {SCENARIOS.map(sc => {
                  const Icon = sc.icon
                  const isFiring = firing === sc.id
                  const isDone = fired.has(sc.id)
                  return (
                    <motion.button key={sc.id} onClick={() => handle(sc.id)} disabled={!!firing || isDone}
                      whileHover={!firing && !isDone ? { x: 2 } : {}}
                      className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors',
                        isFiring ? 'bg-paper-2' : isDone ? 'bg-act-tint' : 'hover:bg-paper-2',
                        isDone ? 'cursor-default' : firing ? 'cursor-not-allowed' : 'cursor-pointer',
                        firing && !isFiring && 'opacity-30')}>
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', isDone ? 'bg-paper/70 text-act-accent' : 'bg-paper-2 text-ink-2 ring-1 ring-inset ring-line-soft')}>
                        {isFiring ? (
                          <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} className="inline-flex text-agent-accent"><Zap size={14} /></motion.span>
                        ) : isDone ? <Check size={14} /> : <Icon size={14} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className={cn('flex items-center gap-1.5 text-[13.5px] font-semibold tracking-tight', isDone ? 'text-mute' : 'text-ink')}>
                          {sc.label}
                          {sc.isUrgent && !isFiring && !isDone && <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-esc-accent" />}
                        </div>
                        <div className={cn('truncate text-[12px]', isDone ? 'text-act-accent' : 'text-mute')}>
                          {isDone ? 'Triggered — check the board and the feed' : sc.description}
                        </div>
                      </div>
                      {isFiring && <span className="shrink-0 text-[12px] font-medium text-agent-accent">Running…</span>}
                    </motion.button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between border-t border-line-soft px-4 py-2.5">
                <p className="text-[12px] text-mute">The agent responds to each event on its own.</p>
                {fired.size > 0 && <span className="text-[12px] font-semibold tabular-nums text-act-accent">{fired.size}/{SCENARIOS.length} run</span>}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
