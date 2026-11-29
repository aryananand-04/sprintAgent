// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useEffect, useRef, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Zap, Inbox, AlertTriangle, BarChart2, Shield, Clock, Flag, BookOpen, Activity, AlertCircle, PaintbrushIcon, Users, MessageCircle, Package, CornerDownLeft } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCommandPaletteStore } from '../../store/commandPaletteStore'
import { useSprintStore } from '../../store/useSprintStore'
import { useCan } from '../auth/SessionProvider'
import { cn } from '../../lib/utils'

interface Command {
  id: string; label: string; subtitle?: string
  group: 'navigate' | 'scenario' | 'triage' | 'assign'
  icon: LucideIcon; keywords: string[]; action: () => void
}

const GROUP_LABELS: Record<Command['group'], string> = {
  navigate: 'Go to', scenario: 'Trigger', triage: 'Triage', assign: 'Assign',
}

const NAV = [
  { id: 'n-sprint',  label: 'Sprint Board',      icon: Zap,           view: 'sprint'      as const, kw: ['board', 'kanban'] },
  { id: 'n-intake',  label: 'Intake',             icon: Inbox,         view: 'intake'      as const, kw: ['inbox', 'requests'] },
  { id: 'n-triage',  label: 'Triage Queue',       icon: Activity,      view: 'triage'      as const, kw: ['queue', 'act'] },
  { id: 'n-esc',     label: 'Escalations',        icon: AlertTriangle, view: 'escalations' as const, kw: ['blocked', 'human'] },
  { id: 'n-brief',   label: 'Briefings',          icon: BarChart2,     view: 'briefings'   as const, kw: ['standup', 'pm', 'manager'] },
  { id: 'n-review',  label: 'Sprint Review',      icon: Flag,          view: 'review'      as const, kw: ['retro', 'velocity'] },
  { id: 'n-auto',    label: 'Autonomy Framework', icon: Shield,        view: 'autonomy'    as const, kw: ['policy', 'rules'] },
  { id: 'n-time',    label: 'Agent Timeline',     icon: Clock,         view: 'timeline'    as const, kw: ['history', 'audit'] },
  { id: 'n-rat',     label: 'Product Rationale',  icon: BookOpen,      view: 'rationale'   as const, kw: ['thesis', 'why'] },
]

const SCENARIOS = [
  { id: 's-bug',    label: 'Trigger: Urgent Bug',          icon: AlertCircle,    sId: 'urgent-bug',    sub: 'CRITICAL: Checkout 500s' },
  { id: 's-design', label: 'Trigger: Design Blocked',      icon: PaintbrushIcon, sId: 'blocked-design', sub: 'Waiting on sign-off' },
  { id: 's-load',   label: 'Trigger: Engineer Overloaded', icon: Users,          sId: 'overloaded',    sub: 'Dev at 98% capacity' },
  { id: 's-vague',  label: 'Trigger: Vague Request',       icon: MessageCircle,  sId: 'vague-request', sub: '"Make it feel premium"' },
  { id: 's-scope',  label: 'Trigger: Scope Creep',         icon: Package,        sId: 'scope-creep',   sub: '"Quick" loyalty = 8+ days' },
]

export function CommandPalette() {
  const { isOpen, setIsOpen } = useCommandPaletteStore()
  const { tasks, setView, triageTaskById, assignTaskById, triggerScenario } = useSprintStore()
  const canRunScenarios = useCan('scenario:run')
  const canManage = useCan('task:manage')
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const allCmds = useMemo<Command[]>(() => [
    ...NAV.map(n => ({ id: n.id, label: n.label, group: 'navigate' as const, icon: n.icon, keywords: n.kw, action: () => setView(n.view) })),
    ...(canRunScenarios ? SCENARIOS : []).map(s => ({ id: s.id, label: s.label, subtitle: s.sub, group: 'scenario' as const, icon: s.icon, keywords: [s.label, s.sId], action: () => { triggerScenario(s.sId); setView('sprint') } })),
    ...tasks.filter(t => t.status === 'backlog' || t.status === 'triaged').slice(0, 6).map(t => ({
      id: `t-${t.id}`, label: `Triage: ${t.title.slice(0, 44)}${t.title.length > 44 ? '…' : ''}`,
      subtitle: `${t.urgency} · ${t.type}`, group: 'triage' as const, icon: Activity,
      keywords: ['triage', t.type, t.urgency], action: () => void triageTaskById(t.id),
    })),
    ...(canManage ? tasks : []).filter(t => t.decision === 'ACT' && !t.assigneeId && t.status !== 'done').slice(0, 5).map(t => ({
      id: `a-${t.id}`, label: `Assign: ${t.title.slice(0, 44)}${t.title.length > 44 ? '…' : ''}`,
      subtitle: 'Auto-assign best fit', group: 'assign' as const, icon: Zap,
      keywords: ['assign', t.type], action: () => assignTaskById(t.id),
    })),
  ], [tasks, canRunScenarios, canManage, setView, triageTaskById, assignTaskById, triggerScenario])

  const filtered = useMemo(() => {
    if (!query.trim()) return allCmds
    const q = query.toLowerCase()
    return allCmds.filter(c => c.label.toLowerCase().includes(q) || c.subtitle?.toLowerCase().includes(q) || c.keywords.some(k => k.toLowerCase().includes(q)))
  }, [query, allCmds])

  const grouped = useMemo(() => {
    const order: Command['group'][] = ['navigate', 'scenario', 'triage', 'assign']
    return order.flatMap(g => { const c = filtered.filter(x => x.group === g); return c.length ? [[g, c] as [Command['group'], Command[]]] : [] })
  }, [filtered])

  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsOpen(!isOpen) } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [isOpen, setIsOpen])
  // Reset the search each time the palette opens (React's "adjust state on prop change" pattern, no effect).
  const [wasOpen, setWasOpen] = useState(isOpen)
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen)
    if (isOpen) { setQuery(''); setSel(0) }
  }
  useEffect(() => { if (isOpen) setTimeout(() => inputRef.current?.focus(), 50) }, [isOpen])
  useEffect(() => { listRef.current?.querySelector('[data-sel="true"]')?.scrollIntoView({ block: 'nearest' }) }, [sel])

  const exec = (c: Command) => { c.action(); setIsOpen(false); setQuery('') }

  const kbd = 'rounded-md bg-paper-2 px-1.5 py-0.5 font-sans text-[11px] text-mute ring-1 ring-inset ring-line-soft'

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)} className="fixed inset-0 z-[60] bg-ink/30 backdrop-blur-[3px]" />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ type: 'spring', damping: 30, stiffness: 380 }}
            style={{ x: '-50%' }}
            role="dialog" aria-label="Command palette"
            className="fixed left-1/2 top-[18%] z-[61] w-[560px] max-w-[92vw] overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line"
          >
            <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
              <Search size={16} className="shrink-0 text-mute" strokeWidth={1.75} />
              <input ref={inputRef} value={query} onChange={e => { setQuery(e.target.value); setSel(0) }}
                onKeyDown={e => {
                  if (e.key === 'Escape') { setIsOpen(false); return }
                  if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(i + 1, filtered.length - 1)) }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(i - 1, 0)) }
                  if (e.key === 'Enter' && filtered[sel]) { e.preventDefault(); exec(filtered[sel]) }
                }}
                placeholder="Search views, actions, tasks…"
                aria-label="Search commands"
                className="flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-mute"
              />
              <kbd className={kbd}>esc</kbd>
            </div>

            <div ref={listRef} className="max-h-[360px] overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-mute">
                  No results for &quot;<span className="text-ink-2">{query}</span>&quot;
                </div>
              ) : grouped.map(([g, cmds]) => (
                <div key={g}>
                  <div className="px-3 pb-1 pt-2.5 text-[12px] font-medium text-mute">{GROUP_LABELS[g]}</div>
                  {cmds.map(cmd => {
                    const Icon = cmd.icon
                    const idx = filtered.indexOf(cmd)
                    const isSel = idx === sel
                    return (
                      <button key={cmd.id} data-sel={isSel} onClick={() => exec(cmd)} onMouseEnter={() => setSel(idx)}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors', isSel && 'bg-paper-2')}>
                        <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', isSel ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-2 ring-1 ring-inset ring-line-soft')}>
                          <Icon size={14} strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className={cn('truncate text-[13.5px] tracking-[-0.008em]', isSel ? 'font-semibold text-ink' : 'font-medium text-ink-2')}>{cmd.label}</div>
                          {cmd.subtitle && <div className="text-[12px] text-mute">{cmd.subtitle}</div>}
                        </div>
                        {isSel && <CornerDownLeft size={14} className="shrink-0 text-mute" strokeWidth={1.75} />}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 border-t border-line-soft px-4 py-2.5">
              {[['↑↓', 'navigate'], ['↵', 'select'], ['esc', 'close']].map(([k, l]) => (
                <span key={k} className="flex items-center gap-1.5 text-[12px] text-mute"><kbd className={kbd}>{k}</kbd> {l}</span>
              ))}
              <span className="ml-auto text-[12px] tabular-nums text-mute">{filtered.length}</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
