// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { motion } from 'framer-motion'
import { X, Zap, AlertTriangle, Users, Shield, Flag, FileText, BarChart2, Monitor, BookOpen, Sparkles, ArrowRight } from 'lucide-react'
import { useSprintStore, type View } from '../../store/useSprintStore'
import { useTour } from '../../hooks/useTour'
import { useCategoryTour, type CategoryStep } from '../../hooks/useCategoryTour'
import { ghostButton } from './styles'

interface Category {
  id: string
  icon: React.ElementType
  color: string
  label: string
  steps: CategoryStep[]
}

const CATEGORIES: Category[] = [
  {
    id: 'core', icon: Zap, color: 'var(--act)', label: 'Core Agent Loop',
    steps: [
      { title: 'Intake',          liveIn: 'Intake page',   view: 'intake',  tourStep: 4,                    side: 'bottom', desc: 'Submit tasks via text form, GitHub import, or ad-hoc requests. No urgency picker, no assignee dropdown — just describe it. The agent handles the rest.' },
      { title: 'AI Triage',       liveIn: 'Triage Queue',  view: 'triage',  tourStep: 5,                    side: 'bottom', desc: 'The rule engine scores every task and returns ACT / ASK / ESCALATE with a reason. When AI is configured it can make a call more cautious, never bolder.' },
      { title: 'Auto-assignment', liveIn: 'Triage Queue',  view: 'triage',  tourStep: 5,                    side: 'bottom', desc: 'After ACT, the agent picks the best engineer by skill match + current load. Assignment confidence is shown as a percentage gauge on every card.' },
      { title: 'Bulk assign',     liveIn: 'Triage Queue',  view: 'triage',  featureId: 'bulk-assign-btn',   side: 'left',   desc: 'One click assigns every unassigned ACT task in a single pass — lowest load first, best skill match. Works across all 15 engineers simultaneously.' },
      { title: 'Status updates',  liveIn: 'Sprint Board',  view: 'sprint',  tourStep: 2,                    side: 'bottom', desc: 'Drag tasks across columns: backlog → triaged → assigned → in-progress → blocked → done. Loads, health, burndown, and feed all update on every move.' },
    ],
  },
  {
    id: 'autonomy', icon: Shield, color: 'var(--ask-t)', label: 'Agent Autonomy',
    steps: [
      { title: 'Continuous agent loop',   liveIn: 'Agent Feed Island',  tourStep: 3,                              side: 'top',    desc: 'Runs on the server every few minutes: rebalances load within its licence, chases blockers, watches pace, nudges stale escalations. Every action shows in the feed.' },
      { title: 'How its calls held up',   liveIn: 'Team Report',        view: 'utilization', featureId: 'calibration-section', side: 'top',    desc: 'Sprint by sprint: ACT calls that shipped without a later escalation, ASK questions that got an answer, and how fast escalations were resolved. Measured from what happened, not from the agent.' },
      { title: 'Configurable thresholds', liveIn: 'Autonomy page',      view: 'autonomy',    featureId: 'autonomy-header',     side: 'right',  desc: 'PM tunes: ACT clarity, ASK clarity, escalation timer, capacity breach %, blocked hours, nudge hours, velocity deficit. All wired into the AI prompt.' },
      { title: 'Never auto-assign types', liveIn: 'Autonomy page',      view: 'autonomy',    featureId: 'autonomy-header',     side: 'right',  desc: 'Block specific task types (spike, design, urgent) from autonomous assignment. Agent always asks first, even if clarity is high.' },
      { title: 'Manual rebalance',        liveIn: 'Agent Settings',     view: 'autonomy',    featureId: 'autonomy-header',     side: 'right',  desc: 'Force-trigger capacity rebalancing on demand. Engineers above the load threshold have their lowest-priority task moved to a teammate with headroom.' },
    ],
  },
  {
    id: 'escalation', icon: AlertTriangle, color: 'var(--crit)', label: 'Escalation System',
    steps: [
      { title: 'Escalation cards',       liveIn: 'Escalations page',  view: 'escalations', tourStep: 6, side: 'bottom', desc: 'Every ESCALATE decision creates a real card with reason + agent recommendation. Not just a feed event — it\'s a structured decision queue for the PM.' },
      { title: 'Mark resolved',          liveIn: 'Escalations page',  view: 'escalations', tourStep: 6, side: 'bottom', desc: 'Resolving moves the task out of the ESCALATE bucket in triage queue and flips decision to ACT. Agent can then assign it autonomously.' },
      { title: 'Escalation aging nudge', liveIn: 'Escalations page',  view: 'escalations', tourStep: 6, side: 'bottom', desc: 'Agent reminds PM of unresolved escalations after a configurable number of hours. Fires to the feed and to Slack if configured.' },
      { title: 'Slack webhook',          liveIn: 'Escalations page',  view: 'escalations', tourStep: 6, side: 'bottom', desc: 'Escalations fire to a Slack channel in real time. Configure the webhook URL in Agent Settings. Includes task title, reason, and recommendation.' },
    ],
  },
  {
    id: 'sprint', icon: Flag, color: 'var(--t2)', label: 'Sprint Management',
    steps: [
      { title: 'Sprint board',            liveIn: 'Sprint Board',   view: 'sprint',  tourStep: 1,                    side: 'bottom', desc: 'Full kanban with drag-and-drop, inline task creation, and assignee picker with live load gauges on every team member chip.' },
      { title: 'Sprint health',           liveIn: 'Sprint Board',   view: 'sprint',  featureId: 'sprint-health',     side: 'left',   desc: 'Live green / yellow / red badge computed from completion %, blocked task count, and open escalation count. Updates on every action.' },
      { title: 'Burndown chart',          liveIn: 'Sprint Review',  view: 'review',  featureId: 'burndown-section',  side: 'right',  desc: 'Real data from actual task completions — not static. Updates every time a task is marked done, regardless of which view is active.' },
      { title: 'Velocity chart',          liveIn: 'Sprint Review',  view: 'review',  featureId: 'velocity-section',  side: 'right',  desc: 'Rolling 3-sprint average, recomputed when a sprint is archived. Pre-seeded with Sprint 20–22 history so it\'s meaningful from the first session.' },
      { title: 'Archive sprint',          liveIn: 'Sprint Review',  view: 'review',  featureId: 'archive-btn',       side: 'top',    desc: 'Saves a full snapshot: all tasks, escalations, burndown data, and sprint metadata. Fully restorable at any point — nothing is lost.' },
      { title: 'New sprint modal',        liveIn: 'Sprint Review',  view: 'review',  featureId: 'archive-btn',       side: 'top',    desc: 'Start fresh with name, goal, dates, and committed points. Unfinished tasks carry to backlog. Agent re-bootstraps and triages automatically.' },
      { title: 'Restore archived sprint', liveIn: 'Sprint Review',  view: 'review',  featureId: 'sprint-history',    side: 'top',    desc: 'Open any previously archived sprint with full task list, escalations, and burndown intact — not just a summary. Works from Sprint 22 onwards.' },
      { title: 'Sprint history',          liveIn: 'Sprint Review',  view: 'review',  featureId: 'sprint-history',    side: 'top',    desc: 'All past sprints with delivery %, velocity, task counts, and escalations. Expandable cards — click to see full stats and restore if snapshot exists.' },
    ],
  },
  {
    id: 'task', icon: FileText, color: 'var(--act)', label: 'Task Detail',
    steps: [
      { title: 'Triage panel',                  liveIn: 'Triage Queue (click any task)', view: 'triage',  tourStep: 5, side: 'bottom', desc: 'Full scoring breakdown — urgency, impact, effort, risk, clarity — plus AI reasoning, best assignee with confidence %, and dependency risks.' },
      { title: 'Acceptance criteria generator', liveIn: 'Triage Panel (ASK tasks)',      view: 'triage',  tourStep: 5, side: 'bottom', desc: 'AI proposes 3–4 testable criteria for ASK tasks. PM approves and agent re-triages immediately with updated clarity.' },
      { title: 'Goal alignment score',          liveIn: 'Triage Queue',                  view: 'triage',  tourStep: 5, side: 'bottom', desc: 'AI rates 1–10 how well each task serves the sprint goal. Low scores (≤ 4) get flagged with an orange badge in the triage queue.' },
      { title: 'Assignment confidence gauge',   liveIn: 'Task cards + Triage Queue',     view: 'triage',  tourStep: 5, side: 'bottom', desc: 'Shows best-fit engineer with % confidence based on skill match, current load, and dependency ownership.' },
      { title: 'Comments',                      liveIn: 'Sprint Board (task cards)',      view: 'sprint',  tourStep: 1, side: 'bottom', desc: 'Add comments to any task directly from the sprint board card. Comments toggle in-card so context stays close to the work.' },
      { title: 'Undo last agent action',        liveIn: 'Agent Feed Island (header)',     tourStep: 3,     side: 'top',  desc: 'Revert any agent assignment or decision from the ↩ button in the feed island header. Restores previous task and team state instantly.' },
    ],
  },
  {
    id: 'team', icon: Users, color: 'var(--ok)', label: 'Team & Load',
    steps: [
      { title: '15 engineers',            liveIn: 'Sidebar + Team Report', view: 'utilization', featureId: 'team-report-header', side: 'bottom', desc: 'Each engineer has skills, capacity, and live load. The agent uses skill tags and load % for every single assignment decision.' },
      { title: 'Live load gauge',         liveIn: 'Sidebar, Board, Triage', view: 'utilization', featureId: 'team-report-header', side: 'bottom', desc: 'Consistent circular gauge across sidebar, kanban cards, triage queue, and assignee picker. Same data, same formula, everywhere.' },
      { title: 'Load color thresholds',   liveIn: 'Every load gauge',       view: 'utilization', featureId: 'team-report-header', side: 'bottom', desc: 'Single shared green / yellow / red thresholds across every panel in the app. One constant — no inconsistency.' },
      { title: 'Team utilization report', liveIn: 'Team Report page',       view: 'utilization', featureId: 'calibration-section', side: 'top',   desc: 'Per-engineer breakdown: tasks done, active, blocked, pts shipped, avg assignment confidence, and how the agent’s calls held up.' },
    ],
  },
  {
    id: 'briefings', icon: BarChart2, color: 'var(--act)', label: 'Briefings & Reporting',
    steps: [
      { title: 'Three briefings',      liveIn: 'Briefings page',      view: 'briefings', featureId: 'briefings-header',  side: 'bottom', desc: 'Team / PM / Manager — each AI-generated from live sprint data, framed differently for each audience. Click Generate to refresh.' },
      { title: 'Sprint narrative',     liveIn: 'Sprint Board header', view: 'sprint',    tourStep: 1,                    side: 'bottom', desc: 'One-sentence health summary below the sprint goal, written by the AI when it’s configured. Updates whenever you open the board.' },
      { title: 'Sprint retrospective', liveIn: 'Sprint Review',       view: 'review',    featureId: 'velocity-section',  side: 'right',  desc: 'Auto-generated what went well / didn\'t / try next — derived from real sprint data, not templates. Appears in Sprint Review.' },
      { title: 'Export to CSV',        liveIn: 'Sprint Review',       view: 'review',    featureId: 'archive-btn',       side: 'top',    desc: 'Download all sprint task data — every field, every status. From the Sprint Review page, bottom action bar.' },
    ],
  },
  {
    id: 'ux', icon: Monitor, color: 'var(--t2)', label: 'UX / Interface',
    steps: [
      { title: 'Agent Feed Island',      liveIn: 'Bottom of every page',   tourStep: 3, side: 'top',    desc: 'Live event stream — every autonomous decision logged in real time with first-person reasoning. Filterable by ACT / ASK / ESCALATE.' },
      { title: 'Triage queue',           liveIn: 'Triage Queue page',     view: 'triage',  tourStep: 5, side: 'bottom', desc: 'All tasks grouped by decision with mini load gauges and best-assignee suggestions. Bulk assign button for all unassigned ACT tasks.' },
      { title: 'Kanban assignee picker', liveIn: 'Sprint Board (+ button)',view: 'sprint',  tourStep: 1, side: 'bottom', desc: 'Click + in any kanban column. Team member chips show live load gauges and %, sorted by load ascending — lowest first as natural suggestion.' },
      { title: 'Dark / light mode',      liveIn: 'Header (right side)',   view: 'sprint',  tourStep: 1, side: 'bottom', desc: 'Full theme toggle. Persists across sessions via localStorage.' },
      { title: 'Demo scenarios',         liveIn: 'Sprint Board',          view: 'sprint',  tourStep: 2, side: 'bottom', desc: 'Trigger real agent behaviors: urgent bug, team overload, vague request, slow sprint. All produce real state changes and feed events.' },
      { title: 'Command palette',        liveIn: 'Header (⌘K)',           view: 'sprint',  tourStep: 1, side: 'bottom', desc: '⌘K search across views, tasks, and actions. Keyboard-first navigation for power users.' },
      { title: 'GitHub import',          liveIn: 'Intake page',           view: 'intake',  tourStep: 4, side: 'bottom', desc: 'Pull issues directly into backlog from any repo. Auto-triaged on import — agent scores and assigns without any extra steps.' },
    ],
  },
]

export function SmartHelp({ onClose }: { onClose: () => void }) {
  const { tasks, escalations, sprint } = useSprintStore()
  const setView = useSprintStore(s => s.setView)
  const { start: startTour } = useTour()
  const { start: startCategoryTour } = useCategoryTour()

  const nav = (v: string) => setView(v as View)

  function launchCategory(cat: Category) {
    onClose()
    setTimeout(() => startCategoryTour(cat.label, cat.color, cat.steps, nav), 80)
  }

  // Context-aware suggestions
  const openEsc = escalations.filter(e => !e.resolved).length
  const unassignedACT = tasks.filter(t => t.decision === 'ACT' && !t.assigneeId && t.status !== 'done').length
  const unprocessed = tasks.filter(t => !t.isAITriaged && (t.status === 'backlog' || t.status === 'triaged')).length

  const suggestions: { label: string; desc: string; cat: Category }[] = []
  if (openEsc > 0)       suggestions.push({ label: 'Escalation System', desc: `${openEsc} open escalation${openEsc > 1 ? 's' : ''} need your attention`, cat: CATEGORIES[2] })
  if (unassignedACT > 0) suggestions.push({ label: 'Core Agent Loop',   desc: `${unassignedACT} unassigned ACT task${unassignedACT > 1 ? 's' : ''} ready to assign`, cat: CATEGORIES[0] })
  if (unprocessed > 0)   suggestions.push({ label: 'Core Agent Loop',   desc: `${unprocessed} task${unprocessed > 1 ? 's' : ''} haven't been triaged yet`, cat: CATEGORIES[0] })
  if (sprint.health !== 'green') suggestions.push({ label: 'Agent Autonomy', desc: 'Sprint health is not green — tune agent thresholds', cat: CATEGORIES[1] })
  if (suggestions.length === 0)  suggestions.push({ label: 'Core Agent Loop', desc: 'Start with the full agent loop walkthrough', cat: CATEGORIES[0] })
  const topSuggestions = suggestions.slice(0, 2)

  const row = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-paper-2'

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[9997]" />
      <motion.div
        initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        style={{ width: Math.min(320, window.innerWidth - 16) }}
        role="dialog" aria-label="Help and features"
        className="fixed right-3 top-16 z-[9998] flex max-h-[calc(100vh-80px)] flex-col overflow-hidden rounded-2xl bg-paper shadow-lift ring-1 ring-line"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line-soft px-4 py-3">
          <span className="flex items-center gap-2 text-[14px] font-semibold tracking-tight text-ink"><BookOpen size={15} className="text-agent-accent" strokeWidth={1.75} /> Help &amp; Features</span>
          <button onClick={onClose} aria-label="Close help" className={ghostButton}><X size={15} strokeWidth={1.75} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 pb-3">
          <div className="mb-2">
            <div className="px-3 pb-1 pt-1.5 text-[12px] font-medium text-mute">Suggested for you</div>
            {topSuggestions.map((s, i) => (
              <button key={i} onClick={() => launchCategory(s.cat)} className="mb-1 flex w-full items-center gap-2.5 rounded-xl bg-agent-tint px-3 py-2.5 text-left transition-[filter] hover:brightness-[1.03]">
                <Sparkles size={14} className="shrink-0 text-agent-accent" strokeWidth={1.75} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-agent-ink">{s.label}</div>
                  <div className="text-[12px] text-ink-2">{s.desc}</div>
                </div>
                <ArrowRight size={13} className="shrink-0 text-agent-accent" />
              </button>
            ))}
          </div>

          <button onClick={() => { onClose(); setTimeout(() => startTour(nav), 80) }} className={row}>
            <Zap size={14} className="shrink-0 text-agent-accent" strokeWidth={1.75} />
            <div className="flex-1">
              <div className="text-[13px] font-semibold text-ink">Full guided tour</div>
              <div className="text-[12px] text-mute">A six-step walk through the agent loop</div>
            </div>
            <ArrowRight size={13} className="shrink-0 text-mute" />
          </button>

          <div className="mx-3 my-2 h-px bg-line-soft" />

          <div className="px-3 pb-1 text-[12px] font-medium text-mute">Browse by feature area</div>
          <div className="flex flex-col">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon
              return (
                <button key={cat.id} onClick={() => launchCategory(cat)} className={row}>
                  <Icon size={14} className="shrink-0" style={{ color: cat.color }} strokeWidth={1.75} />
                  <span className="min-w-0 flex-1 text-[13px] font-medium text-ink">{cat.label}</span>
                  <span className="text-[12px] tabular-nums text-mute">{cat.steps.length}</span>
                  <ArrowRight size={13} className="shrink-0 text-mute" />
                </button>
              )
            })}
          </div>
        </div>
      </motion.div>
    </>
  )
}
