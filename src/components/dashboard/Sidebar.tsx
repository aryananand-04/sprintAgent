// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Zap, Inbox, AlertTriangle, BarChart2, Shield, Clock, Activity, Flag, BookOpen, Wand2, BarChart3 } from 'lucide-react'
import { Logo } from '../marketing/primitives'
import { useSprintStore, type View } from '../../store/useSprintStore'
import { GaugeCircle } from '../ui/GaugeCircle'
import { loadColor } from '../../lib/loadColor'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { TONE_PILL, TONE_SOLID, healthLabel, healthTone, pill } from './styles'

const NAV = [
  { id: 'sprint',      icon: Zap,           label: 'Sprint Board' },
  { id: 'intake',      icon: Inbox,         label: 'Intake' },
  { id: 'triage',      icon: Activity,      label: 'Triage Queue' },
  { id: 'escalations', icon: AlertTriangle, label: 'Escalations' },
  { id: 'briefings',   icon: BarChart2,     label: 'Briefings' },
  { id: 'review',      icon: Flag,          label: 'Sprint Review' },
  { id: 'autonomy',    icon: Shield,        label: 'Autonomy' },
  { id: 'timeline',    icon: Clock,         label: 'Timeline' },
  { id: 'rationale',   icon: BookOpen,      label: 'Rationale' },
  { id: 'planner',     icon: Wand2,         label: 'Sprint Planner' },
  { id: 'utilization', icon: BarChart3,     label: 'Team Report' },
] as const

const BADGE_TONE = { escalations: 'esc', triage: 'ask', intake: 'agent' } as const

export function Sidebar({ open = true, onClose }: { open?: boolean; onClose?: () => void }) {
  const { activeView, setView, escalations, tasks, sprint, team } = useSprintStore()
  const openEsc    = escalations.filter(e => !e.resolved).length
  const inboxCount = tasks.filter(t => t.status === 'backlog').length
  // Tasks with agent decisions that need attention (ESCALATE or ASK, not yet done/blocked)
  const triageNeedsAttention = tasks.filter(t =>
    t.status !== 'done' && t.status !== 'blocked' &&
    (t.decision === 'ESCALATE' || t.decision === 'ASK')
  ).length
  const pct  = sprint.committedPoints > 0 ? Math.round((sprint.completedPoints / sprint.committedPoints) * 100) : 0
  const tone = healthTone(sprint.health)

  return (
    <aside className={cn('sidebar-drawer flex h-full w-[232px] shrink-0 flex-col overflow-hidden border-r border-line-soft bg-paper-2', open && 'open')}>
      {/* Wordmark */}
      <div className="flex h-14 shrink-0 items-center px-4">
        <Link href="/" aria-label="Sprint Agent home" className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agent-accent">
          <Logo className="text-[15px]" />
        </Link>
      </div>

      {/* Sprint card */}
      <div className="shrink-0 px-3 pb-3">
        <div className="rounded-xl bg-paper p-3 shadow-soft ring-1 ring-line-soft">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-medium text-mute">Active sprint</span>
            <span className={cn(pill, 'font-semibold', TONE_PILL[tone])}>{healthLabel(sprint.health)}</span>
          </div>
          <div className="mb-2.5 font-display text-[16px] font-medium leading-tight tracking-tight text-ink">{sprint.name}</div>
          <div className="mb-1.5 h-1.5 overflow-hidden rounded-full bg-paper-3">
            <motion.div className={cn('h-full rounded-full', TONE_SOLID[tone])}
              initial={{ width: 0 }} animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
          <div className="flex justify-between text-[12px] tabular-nums text-mute">
            <span><span className="font-semibold text-ink">{sprint.completedPoints}</span>/{sprint.committedPoints} pts</span>
            <span><span className="font-semibold text-ink">{sprint.daysRemaining}</span> days left</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3" aria-label="Views">
        {NAV.map(item => {
          const Icon = item.icon
          const isActive = activeView === item.id
          const badge = item.id === 'escalations' ? openEsc : item.id === 'intake' ? inboxCount : item.id === 'triage' ? triageNeedsAttention : 0
          const badgeTone = BADGE_TONE[item.id as keyof typeof BADGE_TONE]
          return (
            <button key={item.id} onClick={() => { setView(item.id as View); onClose?.() }}
              className={cn('nav-item', isActive && 'nav-item-active')} aria-current={isActive ? 'page' : undefined}>
              <Icon size={15} className="shrink-0" strokeWidth={1.75} />
              <span className="flex-1 text-left">{item.label}</span>
              {badge > 0 && badgeTone && (
                <span className={cn(pill, 'min-w-5 justify-center font-semibold tabular-nums', TONE_PILL[badgeTone])}>{badge}</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Team load */}
      <div className="shrink-0 border-t border-line-soft px-4 py-3">
        <div className="mb-2 text-[12px] font-medium text-mute">Team</div>
        <div role="region" aria-label="Team load" tabIndex={0} className="flex max-h-[272px] flex-col gap-2 overflow-y-auto">
          {team.map((m, i) => {
            const lc = loadColor(m.currentLoad)
            return (
              <div key={m.id} className="flex items-center gap-2.5">
                <Avatar member={m} size={22} />
                <span className="flex-1 truncate text-[13px] font-medium text-ink">{m.name.split(' ')[0]}</span>
                <GaugeCircle value={m.currentLoad} size={28} strokeWidth={2.5} color={lc} trackColor="var(--line)"
                  showValue delay={i * 0.08} valueStyle={{ fontSize: 8, fontWeight: 700, color: lc }} />
              </div>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
