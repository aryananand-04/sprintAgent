// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Settings, RefreshCw } from 'lucide-react'
import { IntegrationsSettings } from './IntegrationsSettings'
import { GitHubSettings } from './GitHubSettings'
import { SlackSettings } from './SlackSettings'
import { TrackerSettings } from './TrackerSettings'
import { BillingSettings } from './BillingSettings'
import { useSprintStore } from '../../store/useSprintStore'
import type { TaskType } from '../../types'
import { useCan } from '../auth/SessionProvider'
import { cn } from '../../lib/utils'
import { ghostButton, sectionTitle } from './styles'

export function AgentSettings({ onClose }: { onClose: () => void }) {
  const { autonomyConfig, setAutonomyConfig } = useSprintStore()
  const canEditPolicy = useCan('policy:edit')
  const canManageTasks = useCan('task:manage')
  const [rebalancing, setRebalancing] = useState(false)
  const [rebalanceResult, setRebalanceResult] = useState('')

  // Fix #11: manual capacity rebalance trigger
  const handleRebalance = () => {
    const { tasks, team, assignTaskById, addFeedEvent } = useSprintStore.getState()
    setRebalancing(true)
    let moved = 0
    for (const member of team.filter(m => m.currentLoad > 80)) {
      const memberTasks = tasks.filter(t => t.assigneeId === member.id && ['in-progress', 'assigned'].includes(t.status))
      const lowest = memberTasks.sort((a, b) => (a.storyPoints ?? 2) - (b.storyPoints ?? 2))[0]
      if (!lowest) continue
      const candidate = team.filter(m2 => m2.id !== member.id && m2.currentLoad < 70).sort((a, b) => a.currentLoad - b.currentLoad)[0]
      if (candidate) { assignTaskById(lowest.id, candidate.id); moved++ }
    }
    const msg = moved === 0
      ? 'Team load is already balanced — no reassignments needed.'
      : `Rebalanced: moved ${moved} task${moved > 1 ? 's' : ''} from overloaded engineers.`
    addFeedEvent({ type: 'status', message: `Manual rebalance: ${msg}` })
    setRebalanceResult(msg)
    setTimeout(() => { setRebalancing(false); setRebalanceResult('') }, 3000)
  }

  const slider = (label: string, value: string, help: string, input: React.ReactNode) => (
    <div>
      <div className="mb-1.5 flex justify-between text-[13px]">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-semibold tabular-nums text-ink">{value}</span>
      </div>
      {input}
      <p className="mt-1 text-[12px] leading-relaxed text-mute">{help}</p>
    </div>
  )
  const range = 'w-full accent-[var(--ink)]'

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
        className="fixed inset-0 z-[9998] bg-ink/30 backdrop-blur-[3px]" />
      <div className="pointer-events-none fixed inset-0 z-[9999] flex items-start justify-center px-4 pb-4 pt-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -4 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        role="dialog" aria-labelledby="agent-settings-title"
        className="pointer-events-auto flex max-h-[calc(100vh-80px)] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line-soft px-5 py-4">
          <h2 id="agent-settings-title" className="flex items-center gap-2 font-display text-[18px] font-medium tracking-tight text-ink">
            <Settings size={16} className="text-agent-accent" strokeWidth={1.75} /> Agent Settings
          </h2>
          <button onClick={onClose} aria-label="Close settings" className={ghostButton}><X size={15} strokeWidth={1.75} /></button>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
          {!canEditPolicy && (
            <p role="note" className="rounded-xl bg-paper-2 px-3.5 py-2.5 text-[12.5px] text-mute">
              Read-only — only workspace admins can change autonomy policy and integrations.
            </p>
          )}
          <fieldset disabled={!canEditPolicy} className="contents">
          <BillingSettings isAdmin={canEditPolicy} />
          <SlackSettings isAdmin={canEditPolicy} />
          <IntegrationsSettings canEdit={canEditPolicy} />
          <GitHubSettings isAdmin={canEditPolicy} />
          <TrackerSettings kind="linear" isAdmin={canEditPolicy} />
          <TrackerSettings kind="jira" isAdmin={canEditPolicy} />

          <section className="border-t border-line-soft pt-6">
            <h3 className={cn(sectionTitle, 'mb-3')}>Autonomy thresholds</h3>
            <div className="flex flex-col gap-4">
              {slider('ACT minimum clarity', `${autonomyConfig.actMinClarity}/5`, 'Tasks need at least this clarity for the agent to act on its own.',
                <input type="range" min={1} max={5} value={autonomyConfig.actMinClarity} aria-label="ACT minimum clarity"
                  onChange={e => setAutonomyConfig({ actMinClarity: Number(e.target.value) })} className={range} />)}
              {slider('ASK maximum clarity', `${autonomyConfig.askMaxClarity}/5`, 'At or below this clarity the agent pauses and asks one question.',
                <input type="range" min={1} max={4} value={autonomyConfig.askMaxClarity} aria-label="ASK maximum clarity"
                  onChange={e => setAutonomyConfig({ askMaxClarity: Number(e.target.value) })} className={range} />)}
              {slider('Escalate critical after', `${autonomyConfig.escalateIfCriticalUnassignedHours}h`, 'A critical task left unassigned this long is escalated.',
                <input type="range" min={1} max={8} value={autonomyConfig.escalateIfCriticalUnassignedHours} aria-label="Escalate critical after"
                  onChange={e => setAutonomyConfig({ escalateIfCriticalUnassignedHours: Number(e.target.value) })} className={range} />)}
            </div>
          </section>

          <section>
            <h3 className={cn(sectionTitle, 'mb-3')}>Agent loop</h3>
            <div className="flex flex-col gap-4">
              {[
                { key: 'capacityBreachThreshold' as const, label: 'Rebalance above load', suffix: '%', min: 70, max: 99, description: 'The agent rebalances when anyone passes this load.' },
                { key: 'blockedHoursThreshold' as const, label: 'Act on blocked after', suffix: 'h', min: 1, max: 12, description: 'Hours a task stays blocked before the agent tries to unblock it.' },
                { key: 'escNudgeHours' as const, label: 'Nudge unresolved escalation after', suffix: 'h', min: 1, max: 24, description: 'Hours before the agent reminds the PM about an open escalation.' },
                { key: 'velocityDeficitPts' as const, label: 'Velocity alert deficit', suffix: 'pt', min: 2, max: 20, description: 'Points behind pace before the agent posts a velocity warning.' },
              ].map(({ key, label, suffix, min, max, description }) => (
                <div key={key}>
                  {slider(label, `${autonomyConfig[key]}${suffix}`, description,
                    <input type="range" min={min} max={max} value={autonomyConfig[key]} aria-label={label}
                      onChange={e => setAutonomyConfig({ [key]: Number(e.target.value) })} className={range} />)}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className={cn(sectionTitle, 'mb-1')}>Never auto-assign</h3>
            <p className="mb-3 text-[12.5px] leading-relaxed text-mute">Kinds of work the agent always asks about before assigning, however clear they are.</p>
            <div className="flex flex-wrap gap-1.5">
              {(['bug', 'feature', 'spike', 'design', 'urgent', 'chore'] as TaskType[]).map(type => {
                const active = autonomyConfig.neverAutoAssignTypes.includes(type)
                return (
                  <button key={type} aria-pressed={active}
                    onClick={() => {
                      const next = active
                        ? autonomyConfig.neverAutoAssignTypes.filter(t => t !== type)
                        : [...autonomyConfig.neverAutoAssignTypes, type]
                      setAutonomyConfig({ neverAutoAssignTypes: next })
                    }}
                    className={cn('rounded-full px-3 py-1.5 text-[12.5px] font-medium capitalize transition-colors',
                      active ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-2 ring-1 ring-inset ring-line-soft hover:bg-paper-3')}>
                    {type}
                  </button>
                )
              })}
            </div>
          </section>
          </fieldset>

          <fieldset disabled={!canManageTasks} className="contents">
          <section className="border-t border-line-soft pt-6">
            <h3 className={cn(sectionTitle, 'mb-1 flex items-center gap-2')}><RefreshCw size={15} className="text-agent-accent" strokeWidth={1.75} /> Manual rebalance</h3>
            <p className="mb-3 text-[12.5px] leading-relaxed text-mute">
              Run the capacity check now. Anyone above 80% load has their smallest task moved to someone with room.
            </p>
            <button onClick={handleRebalance} disabled={rebalancing} className="btn btn-primary w-full">
              <RefreshCw size={14} className={rebalancing ? 'animate-spin' : ''} />
              {rebalancing ? 'Rebalancing…' : 'Rebalance team now'}
            </button>
            {rebalanceResult && <p className="mt-2 text-[12.5px] font-medium text-act-accent">{rebalanceResult}</p>}
          </section>
          </fieldset>
        </div>
      </motion.div>
      </div>
    </>
  )
}
