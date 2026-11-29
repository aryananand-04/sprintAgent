// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { SuggestionStrip } from './SuggestionStrip'
import { Avatar } from './Avatar'
import { MemberOption } from './MemberOption'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, AlertTriangle, CheckCircle, Users, Plus, MessageCircle, GripVertical, X, Send, GitBranch, ChevronDown, Sparkles } from 'lucide-react'
import { useNow } from '../../hooks/useNow'
import { cn } from '../../lib/utils'
import { useSprintStore } from '../../store/useSprintStore'
import { GaugeCircle } from '../ui/GaugeCircle'
import { loadColor } from '../../lib/loadColor'
import { findBestAssignee } from '../../logic/assign'
import { LOAD_ELIGIBILITY_THRESHOLD } from '../../logic/constants'
import type { TaskStatus, Task } from '../../types'
import { DECISION_BAND, DECISION_PILL, neutralPill, pill } from './styles'

/* ── Columns: neutral paper, with Blocked and Done tinted like the site's decision panels ── */
const COLUMNS: { id: TaskStatus; label: string; dot: string; surface: string; title: string }[] = [
  { id: 'backlog',     label: 'Backlog',     dot: 'bg-mute',         surface: 'bg-paper-3/60', title: 'text-ink' },
  { id: 'triaged',     label: 'Triaged',     dot: 'bg-agent-accent', surface: 'bg-paper-3/60', title: 'text-ink' },
  { id: 'assigned',    label: 'Assigned',    dot: 'bg-act-accent',   surface: 'bg-paper-3/60', title: 'text-ink' },
  { id: 'in-progress', label: 'In Progress', dot: 'bg-agent-accent', surface: 'bg-paper-3/60', title: 'text-ink' },
  { id: 'blocked',     label: 'Blocked',     dot: 'bg-esc-accent',   surface: 'bg-esc-tint',   title: 'text-esc-accent' },
  { id: 'done',        label: 'Done',        dot: 'bg-act-accent',   surface: 'bg-act-tint',   title: 'text-act-accent' },
]


/* ── Header stat ── */
const TONE_TEXT = { esc: 'text-esc-accent', ask: 'text-ask-accent', act: 'text-act-accent' } as const
function StatItem({ icon: Icon, label, value, tone }: { icon: React.ElementType; label: string; value: string; tone?: keyof typeof TONE_TEXT }) {
  return (
    <div className="flex items-center gap-1.5 px-3 first:pl-0">
      <Icon size={13} className={tone ? TONE_TEXT[tone] : 'text-mute'} strokeWidth={1.75} aria-hidden />
      <span className="text-[13px] text-mute">{label}</span>
      <span className={cn('text-[14px] font-semibold tabular-nums tracking-tight', tone ? TONE_TEXT[tone] : 'text-ink')}>{value}</span>
    </div>
  )
}

/* ── Kanban card with inline comments ── */
function KanbanCard({ task, columnId }: { task: Task; columnId: string }) {
  const now = useNow()
  const { team, tasks, selectTask, setTriagePanelOpen, addComment, assignTaskById } = useSprintStore()
  const [showComments, setShowComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [assignOpen, setAssignOpen] = useState(false)

  const assignee = team.find(m => m.id === task.assigneeId)
  const isBlocked = task.status === 'blocked'

  // If current assignee's load is fine, they ARE the best fit — don't suggest someone else.
  // Only surface a different best fit if the current assignee is overloaded (≥ threshold).
  const currentAssigneeOverloaded = assignee && assignee.currentLoad >= LOAD_ELIGIBILITY_THRESHOLD
  const best = (!task.assigneeId || currentAssigneeOverloaded) ? findBestAssignee(task, team, tasks) : null
  const effectiveBestId = task.assigneeId && !currentAssigneeOverloaded ? task.assigneeId : best?.memberId

  const sortedTeam = [...team].sort((a, b) => {
    if (a.id === effectiveBestId) return -1
    if (b.id === effectiveBestId) return 1
    if (a.id === task.assigneeId) return -1
    if (b.id === task.assigneeId) return 1
    return a.currentLoad - b.currentLoad
  })

  function openAssign(e: React.MouseEvent) {
    e.stopPropagation()
    setAssignOpen(true)
  }

  function handleAssign(memberId: string) {
    assignTaskById(task.id, memberId)
    setAssignOpen(false)
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ taskId: task.id, sourceColumnId: columnId }))
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleCardClick = () => {
    if (showComments) { setShowComments(false); return }
    selectTask(task.id)
    setTriagePanelOpen(true)
  }

  const handleSubmitComment = (e: { stopPropagation(): void }) => {
    e.stopPropagation()
    const text = commentText.trim()
    if (!text) return
    addComment(task.id, text, 'PM')
    setCommentText('')
  }

  function formatTime(iso: string) {
    const m = Math.floor((now - new Date(iso).getTime()) / 60000)
    if (m < 1) return 'now'
    if (m < 60) return `${m}m`
    return `${Math.floor(m / 60)}h`
  }

  const blockedFor = isBlocked && task.createdAt ? (() => {
    const h = Math.round((now - new Date(task.createdAt).getTime()) / 3_600_000)
    return h < 1 ? '<1h blocked' : h < 24 ? `${h}h blocked` : `${Math.floor(h / 24)}d blocked`
  })() : null

  return (
    <>
    <motion.div layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.12 }}
    >
      <div
        className="group relative cursor-pointer overflow-hidden rounded-xl bg-paper shadow-soft ring-1 ring-line-soft transition-[box-shadow,transform] duration-150 hover:-translate-y-px hover:shadow-lift"
        draggable
        onDragStart={handleDragStart}
        onClick={handleCardClick}
      >
        {task.decision && <div aria-hidden className={cn('absolute inset-y-3 left-0 w-[3px] rounded-r-full', DECISION_BAND[task.decision])} />}

        <div className="px-3.5 pb-3 pt-3">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <h4 className={cn('min-w-0 flex-1 text-[13.5px] font-semibold leading-snug tracking-[-0.01em]', isBlocked ? 'text-esc-accent' : 'text-ink')}>
              {task.title}
            </h4>
            <GripVertical size={14} className="shrink-0 cursor-grab text-mute opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
          </div>

          {task.description && (
            <p className="mb-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-mute">{task.description}</p>
          )}

          <div className="mb-2.5 flex flex-wrap gap-1">
            {task.decision && (
              <span className={cn(pill, 'font-semibold uppercase tracking-[0.08em] ring-1 ring-inset', DECISION_PILL[task.decision])}>
                {task.decision === 'ESCALATE' ? 'Escalate' : task.decision}
              </span>
            )}
            {(task.urgency === 'critical' || task.urgency === 'high') && (
              <span className={cn(pill, 'font-semibold capitalize', task.urgency === 'critical' ? 'bg-esc-tint text-esc-accent' : 'bg-ask-tint text-ask-accent')}>{task.urgency}</span>
            )}
            <span className={cn(neutralPill, 'capitalize')}>{task.type}</span>
            {task.tags?.slice(0, 2).map(tag => <span key={tag} className={neutralPill}>{tag}</span>)}
            {blockedFor && <span className={cn(pill, 'bg-esc-tint font-semibold text-esc-accent')}>{blockedFor}</span>}
          </div>

          <SuggestionStrip task={task} aboveFooter />

          <div className="flex items-center justify-between border-t border-line-soft pt-2.5">
            <div className="flex items-center gap-2.5 text-mute">
              {task.storyPoints && <span className="text-[12px] font-medium tabular-nums">{task.storyPoints} pt</span>}
              {/* Assignee load — same data source as sidebar gauge → updates simultaneously */}
              {assignee && (
                <span className="flex items-center gap-1">
                  <GaugeCircle value={assignee.currentLoad} size={16} strokeWidth={2} color={loadColor(assignee.currentLoad)} trackColor="var(--line)" showValue={false} />
                  <span className="text-[12px] font-medium tabular-nums" style={{ color: loadColor(assignee.currentLoad) }}>{assignee.currentLoad}%</span>
                </span>
              )}
              <button
                onClick={e => { e.stopPropagation(); setShowComments(s => !s) }}
                aria-label={showComments ? 'Hide comments' : 'Show comments'} aria-expanded={showComments}
                className={cn('flex items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors hover:bg-paper-2 hover:text-ink', showComments && 'bg-paper-2 text-ink')}
              >
                <MessageCircle size={13} strokeWidth={1.75} />
                {(task.comments?.length ?? 0) > 0 && <span className="text-[11px] font-semibold tabular-nums">{task.comments!.length}</span>}
                <ChevronDown size={11} strokeWidth={2} className={cn('opacity-60 transition-transform', showComments && 'rotate-180')} />
              </button>
            </div>

            {assignee ? (
              <button onClick={openAssign} title="Reassign" aria-label="Reassign task" className="rounded-full transition-opacity hover:opacity-75">
                <Avatar member={assignee} size={24} />
              </button>
            ) : (
              <button onClick={openAssign} title="Assign member" aria-label="Assign a team member"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-line bg-paper-2 text-mute transition-colors hover:border-agent-accent hover:text-agent-accent">
                <Plus size={11} />
              </button>
            )}
          </div>
        </div>

        {/* ── Inline comment section ── */}
        <AnimatePresence initial={false}>
          {showComments && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="space-y-2 border-t border-line-soft bg-paper-2 px-3.5 pb-3 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-mute">
                    Comments {(task.comments?.length ?? 0) > 0 && `(${task.comments!.length})`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={e => { e.stopPropagation(); setShowComments(false); selectTask(task.id); setTriagePanelOpen(true) }}
                      className="text-[12px] font-medium text-agent-accent hover:underline"
                    >
                      Full analysis
                    </button>
                    <button onClick={e => { e.stopPropagation(); setShowComments(false) }} aria-label="Close comments"
                      className="rounded p-0.5 text-mute hover:text-ink">
                      <X size={13} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {task.description && (
                  <p className="rounded-lg bg-paper px-2.5 py-2 text-[12.5px] leading-relaxed text-mute ring-1 ring-line-soft">{task.description}</p>
                )}

                {task.decisionReason && task.decision && (
                  <div className={cn('rounded-lg px-2.5 py-2 ring-1 ring-inset', DECISION_PILL[task.decision])}>
                    <div className="mb-0.5 text-[11px] font-semibold">Agent</div>
                    <p className="text-[12.5px] leading-relaxed text-ink">{task.decisionReason}</p>
                  </div>
                )}

                {task.dependencies.length + task.externalBlockers.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] font-semibold text-mute">Dependencies</div>
                    <div className="flex flex-col gap-1">
                      {[...task.dependencies, ...task.externalBlockers].slice(0, 3).map(dep => (
                        <div key={dep} className="flex items-center gap-1.5 text-[12px] text-mute">
                          <GitBranch size={11} strokeWidth={1.75} className="shrink-0" />
                          <span className="truncate">{tasks.find(t => t.id === dep)?.title ?? dep}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(task.comments?.length ?? 0) > 0 && (
                  <div className="flex flex-col gap-1.5">
                    {task.comments!.map(c => (
                      <div key={c.id} className="rounded-lg bg-paper px-2.5 py-2 ring-1 ring-line-soft">
                        <div className="mb-0.5 flex items-center gap-1.5">
                          <span className="text-[12px] font-semibold text-ink">{c.author}</span>
                          <span className="text-[11px] tabular-nums text-mute">{formatTime(c.timestamp)}</span>
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-ink">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-1.5">
                  <textarea
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.stopPropagation(); handleSubmitComment(e) } }}
                    placeholder="Add a comment… (⌘+Enter)"
                    rows={2}
                    onClick={e => e.stopPropagation()}
                    className="flex-1 resize-none rounded-lg bg-paper px-2.5 py-2 text-[12.5px] leading-relaxed text-ink outline-none ring-1 ring-line transition-shadow placeholder:text-mute focus:ring-2 focus:ring-agent-accent"
                  />
                  <button onClick={handleSubmitComment} disabled={!commentText.trim()} aria-label="Send comment"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-paper transition-colors hover:bg-ink-2 disabled:cursor-not-allowed disabled:bg-paper-3 disabled:text-mute">
                    <Send size={13} strokeWidth={2} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>

    {/* Assignment portal */}
    {assignOpen && createPortal(
      <>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }} onClick={e => { e.stopPropagation(); setAssignOpen(false) }}
          className="fixed inset-0 z-[9990] bg-ink/20 backdrop-blur-[3px]"
        />
        {/* Member list panel — onClick stopPropagation on the panel itself prevents bubbling to card */}
        <motion.div
          onClick={e => e.stopPropagation()}
          initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6 }} transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          style={{ x: '-50%', width: Math.min(340, window.innerWidth - 24) }}
          className="fixed left-1/2 top-12 z-[9991] flex max-h-[calc(100vh-80px)] flex-col overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-line-soft px-4 py-3">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold tracking-tight text-ink">Assign to member</div>
              <div className="truncate text-[12px] text-mute">{task.title}</div>
            </div>
            <button onClick={() => setAssignOpen(false)} aria-label="Close assignee picker" className="rounded-md p-1 text-mute hover:text-ink">
              <X size={14} strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-1.5">
            {sortedTeam.map((m) => (
              <MemberOption key={m.id} member={m} onPick={() => handleAssign(m.id)}
                best={m.id === effectiveBestId} current={m.id === task.assigneeId} overloaded={m.id === task.assigneeId && !!currentAssigneeOverloaded} />
            ))}
          </div>
        </motion.div>
      </>,
      document.body
    )}
    </>
  )
}

/* ── Main SprintBoard ── */
export function SprintBoard() {
  const { tasks, sprint, team, updateTaskStatus, addTaskToColumn, sprintNarrative } = useSprintStore()
  const [dragOver, setDragOver]       = useState<string | null>(null)
  const [addingToCol, setAddingToCol] = useState<string | null>(null)
  const [newTitle, setNewTitle]       = useState('')
  const [newAssignee, setNewAssignee] = useState('')

  const pct          = sprint.committedPoints > 0 ? Math.round((sprint.completedPoints / sprint.committedPoints) * 100) : 0
  const daysRemaining = sprint.daysRemaining // kept fresh by the store on load and health refresh
  const teamAvgLoad  = team.length ? Math.round(team.reduce((s, m) => s + m.currentLoad, 0) / team.length) : 0
  const blockedCount = tasks.filter(t => t.status === 'blocked').length
  const doneCount    = tasks.filter(t => t.status === 'done').length
  const health = sprint.health === 'green'
    ? { label: 'On Track', cls: 'bg-act-tint text-act-accent', bar: 'bg-act-accent' }
    : sprint.health === 'yellow'
      ? { label: 'At Risk', cls: 'bg-ask-tint text-ask-accent', bar: 'bg-ask-accent' }
      : { label: 'In Jeopardy', cls: 'bg-esc-tint text-esc-accent', bar: 'bg-esc-accent' }

  const handleDrop = (e: React.DragEvent, targetColId: TaskStatus) => {
    e.preventDefault()
    setDragOver(null)
    try {
      const { taskId, sourceColumnId } = JSON.parse(e.dataTransfer.getData('text/plain'))
      if (sourceColumnId !== targetColId) updateTaskStatus(taskId, targetColId)
    } catch {}
  }

  const handleAddTask = (colId: string) => {
    if (!newTitle.trim()) return
    addTaskToColumn(newTitle.trim(), colId as TaskStatus, newAssignee || undefined)
    setNewTitle('')
    setNewAssignee('')
    setAddingToCol(null)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="shrink-0 border-b border-line-soft bg-paper px-6 pb-4 pt-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[13px] font-medium text-mute">Sprint goal</p>
            <p data-tour-step="1" className="font-display text-[22px] font-medium leading-tight tracking-[-0.025em] text-ink">
              {sprint.goal}
            </p>
            {sprintNarrative && (
              <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-relaxed text-ink-2">
                <Sparkles size={13} className="mt-0.5 shrink-0 text-agent-accent" strokeWidth={1.75} aria-hidden />
                {sprintNarrative}
              </p>
            )}
          </div>
          <div data-feature-id="sprint-health" className={cn('flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold', health.cls)}>
            <span className={cn('h-1.5 w-1.5 rounded-full bg-current', sprint.health !== 'green' && 'animate-pulse-dot')} />
            {health.label}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-y-2 divide-x divide-line">
          <div className="flex items-center gap-2.5 pr-3">
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-paper-3">
              <motion.div className={cn('h-full rounded-full', health.bar)}
                initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <span className="text-[13px] font-semibold tabular-nums text-ink">{sprint.completedPoints}/{sprint.committedPoints}<span className="font-normal text-mute"> pts</span></span>
          </div>
          <StatItem icon={TrendingUp}    label="Velocity" value={`${sprint.velocity} pt`} />
          <StatItem icon={AlertTriangle} label="Blocked"  value={String(blockedCount)} tone={blockedCount > 0 ? 'esc' : undefined} />
          <StatItem icon={Users}         label="Avg load" value={`${teamAvgLoad}%`}    tone={teamAvgLoad > 80 ? 'ask' : undefined} />
          <StatItem icon={CheckCircle}   label="Done"     value={String(doneCount)}    tone={doneCount > 0 ? 'act' : undefined} />
          <span className="ml-auto !border-0 pl-3 text-[13px] tabular-nums text-mute">{daysRemaining} days left</span>
        </div>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden bg-paper-2">
        <div className="flex h-full min-w-max gap-3 px-5 py-4">
          {COLUMNS.map((col, i) => {
            const colTasks = tasks.filter(t => t.status === col.id)
            const isOver   = dragOver === col.id
            return (
              <motion.div key={col.id}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: i * 0.04 }}
                onDragOver={e => { e.preventDefault(); setDragOver(col.id) }}
                onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null) }}
                onDrop={e => handleDrop(e, col.id as TaskStatus)}
                className={cn('flex w-[272px] shrink-0 flex-col overflow-hidden rounded-2xl transition-shadow', col.surface, isOver && 'ring-2 ring-agent-accent/50')}
              >
                {/* Column header */}
                <div className="flex shrink-0 items-center justify-between px-3.5 pb-2 pt-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', col.dot)} />
                    <span {...(col.id === 'blocked' ? { 'data-tour-step': '2' } : {})}
                      className={cn('text-[13.5px] font-semibold tracking-tight', col.title)}>{col.label}</span>
                    {colTasks.length > 0 && (
                      <span className="rounded-full bg-paper/70 px-1.5 text-[11.5px] font-semibold tabular-nums leading-5 text-ink-2">{colTasks.length}</span>
                    )}
                  </div>
                  <button
                    onClick={() => { setAddingToCol(addingToCol === col.id ? null : col.id); setNewTitle(''); setNewAssignee('') }}
                    aria-label={`Add task to ${col.label}`} aria-expanded={addingToCol === col.id}
                    className={cn('rounded-lg p-1 text-mute transition-colors hover:bg-paper hover:text-ink', addingToCol === col.id && 'bg-paper text-ink')}
                  >
                    <Plus size={15} strokeWidth={1.75} />
                  </button>
                </div>

                {/* Add task form */}
                <AnimatePresence initial={false}>
                  {addingToCol === col.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="shrink-0 overflow-hidden"
                    >
                      <div className="mx-2 mb-2 flex flex-col gap-2 rounded-xl bg-paper p-2.5 shadow-soft ring-1 ring-line-soft">
                        <input
                          autoFocus
                          value={newTitle}
                          onChange={e => setNewTitle(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleAddTask(col.id)
                            if (e.key === 'Escape') { setAddingToCol(null); setNewTitle('') }
                          }}
                          placeholder="Task title… (Enter to add)"
                          className="w-full rounded-lg bg-paper-2 px-2.5 py-2 text-[13px] font-medium text-ink outline-none ring-1 ring-line-soft placeholder:text-mute focus:ring-2 focus:ring-agent-accent"
                        />
                        <div>
                          <div className="mb-1.5 text-[12px] font-medium text-mute">
                            Assign to {newAssignee ? '— ' + team.find(m => m.id === newAssignee)?.name.split(' ')[0] : '(optional)'}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {[...team].sort((a, b) => a.currentLoad - b.currentLoad).map(m => {
                              const lc = loadColor(m.currentLoad)
                              const selected = newAssignee === m.id
                              return (
                                <button key={m.id} onClick={() => setNewAssignee(selected ? '' : m.id)}
                                  className={cn('flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 ring-1 transition-colors',
                                    selected ? 'bg-agent-tint text-agent-ink ring-agent-accent/40' : 'bg-paper text-ink ring-line-soft hover:bg-paper-2')}>
                                  <Avatar member={m} size={18} />
                                  <span className={cn('whitespace-nowrap text-[12px]', selected ? 'font-semibold' : 'font-medium')}>{m.name.split(' ')[0]}</span>
                                  <span className="text-[11px] font-semibold tabular-nums" style={{ color: lc }}>{m.currentLoad}%</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => handleAddTask(col.id)} disabled={!newTitle.trim()} className="btn btn-primary flex-1 !h-8 !text-[12.5px]">
                            Add — agent triages
                          </button>
                          <button onClick={() => { setAddingToCol(null); setNewTitle(''); setNewAssignee('') }} className="btn btn-secondary !h-8 !text-[12.5px]">Cancel</button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Tasks */}
                <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  <AnimatePresence mode="popLayout">
                    {colTasks.length === 0 && addingToCol !== col.id ? (
                      <motion.div key="empty"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line py-8 text-[12.5px] text-mute">
                        Drop here
                      </motion.div>
                    ) : colTasks.map(task => (
                      <KanbanCard key={task.id} task={task} columnId={col.id} />
                    ))}
                  </AnimatePresence>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
