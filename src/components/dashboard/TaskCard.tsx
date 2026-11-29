// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Zap, Beaker, Palette, Clock, Wrench, GitBranch, Plus, X } from 'lucide-react'
import type { Task } from '../../types'
import { useSprintStore } from '../../store/useSprintStore'
import { findBestAssignee } from '../../logic/assign'
import { SuggestionStrip } from './SuggestionStrip'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { MemberOption } from './MemberOption'
import { DECISION_BAND, DECISION_PILL, TONE_PILL, decisionLabel, ghostButton, neutralPill, pill } from './styles'

const TYPE_META: Record<string, { icon: React.ElementType; label: string }> = {
  bug:     { icon: AlertCircle, label: 'Bug' },
  feature: { icon: Zap,         label: 'Feature' },
  spike:   { icon: Beaker,      label: 'Spike' },
  design:  { icon: Palette,     label: 'Design' },
  urgent:  { icon: AlertCircle, label: 'Urgent' },
  'ad-hoc':{ icon: Clock,       label: 'Ad-hoc' },
  chore:   { icon: Wrench,      label: 'Chore' },
}

interface TaskCardProps { task: Task; compact?: boolean }

export function TaskCard({ task, compact = false }: TaskCardProps) {
  const { team, tasks, selectTask, setTriagePanelOpen, assignTaskById } = useSprintStore()
  const assignee = team.find(m => m.id === task.assigneeId)
  const meta = TYPE_META[task.type] ?? TYPE_META.chore
  const Icon = meta.icon
  const isBlocked = task.status === 'blocked'

  const [assignOpen, setAssignOpen] = useState(false)
  const [cardRect, setCardRect] = useState<DOMRect | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const best = findBestAssignee(task, team, tasks)
  // Sort: best fit first, then by load ascending
  const sorted = [...team].sort((a, b) => {
    if (a.id === best?.memberId) return -1
    if (b.id === best?.memberId) return 1
    return a.currentLoad - b.currentLoad
  })

  function openAssign(e: React.MouseEvent) {
    e.stopPropagation()
    if (cardRef.current) setCardRect(cardRef.current.getBoundingClientRect())
    setAssignOpen(true)
  }

  function handleAssign(memberId: string) {
    assignTaskById(task.id, memberId)
    setAssignOpen(false)
  }

  // Position the member panel: prefer below card, flip above if near bottom
  function getPanelStyle(): React.CSSProperties {
    if (!cardRect) return { display: 'none' }
    const panelW = 280
    const panelH = Math.min(sorted.length * 52 + 48, 460)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const gap = 8

    let top = cardRect.bottom + gap
    let left = cardRect.left

    if (top + panelH > vh - 16) top = cardRect.top - panelH - gap
    if (left + panelW > vw - 12) left = vw - panelW - 12
    if (left < 232) left = 232

    return { position: 'fixed', top, left, width: panelW, maxHeight: 460, zIndex: 9993 }
  }

  const urgent = task.urgency === 'critical' || task.urgency === 'high'
  const urgencyPill = urgent && <span className={cn(pill, 'font-semibold capitalize', task.urgency === 'critical' ? TONE_PILL.esc : TONE_PILL.ask)}>{task.urgency}</span>
  const decisionPill = task.decision && (
    <span className={cn(pill, 'shrink-0 font-semibold uppercase tracking-[0.08em] ring-1 ring-inset', DECISION_PILL[task.decision])}>{decisionLabel(task.decision)}</span>
  )

  return (
    <>
      <motion.div
        ref={cardRef}
        layout
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.12 }}
        onClick={() => { if (!assignOpen) { selectTask(task.id); setTriagePanelOpen(true) } }}
        className={cn('card-interactive relative overflow-hidden', assignOpen && 'z-[9992]')}
      >
        {task.decision && <div aria-hidden className={cn('absolute inset-y-2.5 left-0 w-[3px] rounded-r-full', DECISION_BAND[task.decision])} />}

        <div className={compact ? 'px-3 py-2.5' : 'px-3.5 py-3'}>
          {compact ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className={cn('line-clamp-2 min-w-0 flex-1 text-[13px] font-medium leading-snug tracking-[-0.008em]', isBlocked ? 'text-esc-accent' : 'text-ink')}>
                  {task.title}
                </p>
                {task.goalAlignment !== undefined && task.goalAlignment <= 3 && (
                  <span className={cn(pill, 'mt-px shrink-0 font-semibold', TONE_PILL.esc)}>Off goal</span>
                )}
                {decisionPill}
              </div>
              {task.storyPoints && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  {urgencyPill}
                  <span className="ml-auto text-[12px] tabular-nums text-mute">{task.storyPoints} pt</span>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className={cn(neutralPill, 'gap-1')}><Icon size={11} strokeWidth={1.75} />{meta.label}</span>
                  {urgencyPill}
                </div>
                {decisionPill}
              </div>

              <p className="mb-2 line-clamp-2 text-[13.5px] font-medium leading-snug tracking-[-0.008em] text-ink">{task.title}</p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {assignee ? (
                    <>
                      <Avatar member={assignee} size={20} />
                      <span className="text-[12px] text-ink-2">{assignee.name.split(' ')[0]}</span>
                    </>
                  ) : (
                    <span className="text-[12px] text-mute">Unassigned</span>
                  )}
                  <button onClick={openAssign} title="Assign member" aria-label="Assign a team member"
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-line bg-paper-2 text-mute transition-colors hover:border-agent-accent hover:text-agent-accent">
                    <Plus size={10} strokeWidth={2.25} />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[12px] tabular-nums">
                  {task.storyPoints && <span className="text-mute">{task.storyPoints} pt</span>}
                  {task.confidence !== undefined && (
                    <span className={cn('font-semibold', task.confidence >= 75 ? 'text-act-accent' : task.confidence >= 55 ? 'text-ask-accent' : 'text-esc-accent')}>{task.confidence}%</span>
                  )}
                  {task.dependencies.length + task.externalBlockers.length > 0 && <GitBranch size={12} className="text-mute" aria-label="Has dependencies" />}
                </div>
              </div>

              <SuggestionStrip task={task} />

              {task.isAdHoc && task.adHocResolution && (
                <div className="mt-2 border-t border-line-soft pt-2">
                  <span className={cn(pill, 'font-semibold', task.adHocResolution === 'absorb' ? TONE_PILL.act : task.adHocResolution === 'swap' ? TONE_PILL.ask : TONE_PILL.esc)}>
                    {task.adHocResolution === 'absorb' ? 'Absorbed' : task.adHocResolution === 'swap' ? 'Swapped' : 'Escalated'}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>

      {/* Assignment portal */}
      {assignOpen && createPortal(
        <AnimatePresence>
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setAssignOpen(false)}
              className="fixed inset-0 z-[9990] bg-ink/20 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
              style={getPanelStyle()}
              className="flex flex-col overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-line-soft px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold tracking-tight text-ink">Assign to</div>
                  <div className="truncate text-[12px] text-mute">{task.title}</div>
                </div>
                <button onClick={() => setAssignOpen(false)} aria-label="Close assignee picker" className={ghostButton}>
                  <X size={14} strokeWidth={1.75} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-1.5">
                {sorted.map(m => (
                  <MemberOption key={m.id} member={m} onPick={() => handleAssign(m.id)} best={m.id === best?.memberId} current={m.id === task.assigneeId} />
                ))}
              </div>
            </motion.div>
          </>
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}
