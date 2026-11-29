// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, CheckCircle, Plus, RotateCcw } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import type { Task, UrgencyLevel, TaskType } from '../../types'
import { prompt as ask } from '../../lib/llm'
import { cn } from '../../lib/utils'
import { Avatar } from './Avatar'
import { TONE_PILL, card, field, fine, neutralPill, pill, sectionTitle, viewBody, viewHeader, viewTitle } from './styles'

const PLANNER_PROMPT = (brief: string, team: string, sprint: string) => `
You are a senior PM generating a sprint backlog. Think carefully before generating tasks.

STEP 1 — Count deliverables: Read the brief and count the distinct things being asked.
STEP 2 — Decide spike vs implementation: If something is technically risky or unknown, generate ONLY a spike task for it — NOT both spike AND implementation. The spike discovers how to do it; implementation comes after.
STEP 3 — Scope carefully: "Consolidate A, B, and C" is ONE task, not three. Combine logically related work.
STEP 4 — Assign using load + skills: Pick the team member with matching skills AND lowest current load. Do not assign overloaded engineers.
STEP 5 — Write real rationale: Explain the business or technical reasoning. NOT "X is the Y engineer who has skills Z" — that is lazy. Instead: why this priority? what's the risk if deferred? what does done look like?

ANTI-PATTERNS — never do these:
- Splitting one logical deliverable into multiple tasks (e.g., 3 tasks for "consolidate A, B, C" → make it 1)
- Adding both Spike + Implementation for the same feature (pick one)
- Writing rationale as job description ("X is the backend engineer with payment skills")
- Adding QA tasks unless the brief explicitly mentions testing or regression
- Inventing tasks not mentioned in the brief

Product brief: "${brief}"
Sprint context: ${sprint}
Team: ${team}

Return ONLY a valid JSON array, no markdown:
[{
  "title": "string (concise, action-oriented)",
  "description": "string (what exactly will be built/done, 1-2 sentences)",
  "type": "bug" | "feature" | "spike" | "design" | "chore",
  "urgency": "critical" | "high" | "medium" | "low",
  "impact": 1-5,
  "effort": 1-5,
  "risk": 1-5,
  "clarity": 1-5,
  "storyPoints": 1-8,
  "suggestedAssigneeName": "team member first name or null",
  "rationale": "WHY this priority and this assignee — business/technical reasoning, NOT job description. E.g. 'Wallet integration blocks the payment milestone and has highest user impact. Ananya owns the payment domain with 12pt capacity headroom.'"
}]
`

interface GeneratedTask {
  title: string
  description: string
  type: TaskType
  urgency: UrgencyLevel
  impact: number
  effort: number
  risk: number
  clarity: number
  storyPoints: number
  suggestedAssigneeName: string | null
  rationale: string
}


export function SprintPlanner() {
  const { sprint, team, importTasks, addFeedEvent } = useSprintStore()
  const [brief, setBrief] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<GeneratedTask[]>([])
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    if (!brief.trim()) return
    setGenerating(true)
    setGenerated([])
    setError('')
    setDone(false)

    const teamContext = team.map(m =>
      `${m.name} (${m.role}, skills: ${m.skills.join(', ')}, load: ${m.currentLoad}%)`
    ).join('\n')

    const sprintContext = `Goal: ${sprint.goal}. ${sprint.daysRemaining} days left. ${sprint.committedPoints - sprint.completedPoints} pts capacity remaining.`

    try {
      const text = await ask(PLANNER_PROMPT(brief, teamContext, sprintContext), {
        tier: 'smart',   // better reasoning for planning tasks
        temperature: 0.4,
        maxTokens: 2000,
      })
      const match = text.match(/\[[\s\S]*\]/)
      if (!match) throw new Error('No JSON array in response')
      const tasks: GeneratedTask[] = JSON.parse(match[0])
      setGenerated(tasks)
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      setError(msg === 'AI_DISABLED' ? 'AI isn’t available on this workspace right now, so this plan uses the rule engine.' : 'Generation failed. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  const handleImport = async () => {
    if (!generated.length) return
    setImporting(true)

    const tasks: Task[] = generated.map((g) => {
      const member = g.suggestedAssigneeName
        ? team.find(m => m.name.toLowerCase().startsWith(g.suggestedAssigneeName!.toLowerCase()))
        : undefined

      return {
        id: crypto.randomUUID(),
        title: g.title,
        description: g.description,
        type: g.type,
        status: 'backlog',
        urgency: g.urgency,
        impact: g.impact,
        effort: g.effort,
        risk: g.risk,
        clarity: g.clarity,
        storyPoints: g.storyPoints,
        assigneeId: member?.id,
        dependencies: [],
        externalBlockers: [],
        source: 'Sprint Planner / AI',
        createdAt: new Date().toISOString(),
        decisionReason: g.rationale,
        isNew: true,
      }
    })

    importTasks(tasks)
    addFeedEvent({
      type: 'intake',
      message: `Sprint Planner imported ${tasks.length} AI-generated tasks from brief: "${brief.slice(0, 60)}…". Agent will triage and assign.`,
      decision: 'ACT',
    })

    setImporting(false)
    setDone(true)
    setTimeout(() => { setBrief(''); setGenerated([]); setDone(false) }, 3000)
  }

  const totalPts = generated.reduce((s, t) => s + t.storyPoints, 0)
  const remaining = sprint.committedPoints - sprint.completedPoints

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <h1 className={cn(viewTitle, 'mb-1')}>Sprint Planner</h1>
        <p className={fine}>Describe what you want to ship. The agent drafts a prioritized backlog you can review before anything is created.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-5')}>
        <section className={cn(card, 'max-w-3xl p-4')}>
          <label className="mb-2 block text-[14px] font-semibold tracking-tight text-ink" htmlFor="planner-brief">Product brief</label>
          <textarea
            id="planner-brief"
            value={brief}
            onChange={e => setBrief(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleGenerate() }}
            placeholder={'e.g. "Ship redesigned checkout with promo codes, Apple Pay, and mobile-optimized flow by end of sprint"'}
            rows={4}
            className={cn(field, 'resize-none bg-paper-2 px-3.5 py-3 text-[14px] leading-relaxed')}
          />
          <button onClick={handleGenerate} disabled={!brief.trim() || generating} className="btn btn-primary mt-3 w-full">
            {generating ? (
              <>
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }} className="inline-flex"><Sparkles size={14} /></motion.span>
                Generating backlog…
              </>
            ) : (
              <><Sparkles size={14} /> Generate Backlog <span className="text-[11px] opacity-60">⌘↵</span></>
            )}
          </button>
          {error && <p className="mt-2 text-[12.5px] text-esc-accent">{error}</p>}
        </section>

        <AnimatePresence>
          {generated.length > 0 && !done && (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-3xl">
              <div className="mb-2 flex items-center justify-between">
                <h2 className={sectionTitle}>{generated.length} tasks <span className="font-normal text-mute">· {totalPts} pt total</span></h2>
                <span className={cn(pill, 'font-semibold tabular-nums', totalPts > remaining ? TONE_PILL.esc : TONE_PILL.act)}>{remaining} pt capacity left</span>
              </div>

              <div className="mb-3 flex flex-col gap-1.5">
                {generated.map((task, i) => {
                  const member = task.suggestedAssigneeName
                    ? team.find(m => m.name.toLowerCase().startsWith(task.suggestedAssigneeName!.toLowerCase()))
                    : null
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className={cn(card, 'flex items-start gap-3 px-4 py-3')}>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center gap-1">
                          <span className={cn(neutralPill, 'capitalize')}>{task.type}</span>
                          <span className={cn(pill, 'font-semibold capitalize', task.urgency === 'critical' ? TONE_PILL.esc : task.urgency === 'high' ? TONE_PILL.ask : TONE_PILL.neutral)}>{task.urgency}</span>
                        </div>
                        <p className="mb-0.5 text-[13.5px] font-semibold tracking-tight text-ink">{task.title}</p>
                        <p className="text-[12.5px] leading-relaxed text-mute">{task.rationale}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-[15px] font-semibold tabular-nums text-ink">{task.storyPoints} pt</div>
                        {member && <div className="mt-1 flex items-center justify-end gap-1 text-[12px] text-ink-2">→ <Avatar member={member} size={18} /> {member.name.split(' ')[0]}</div>}
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              <div className="flex gap-2">
                <button onClick={handleImport} disabled={importing} className="btn btn-primary flex-1">
                  <Plus size={14} strokeWidth={2} />
                  {importing ? 'Importing…' : `Import ${generated.length} tasks to backlog`}
                </button>
                <button onClick={() => { setGenerated([]); setBrief('') }} className="btn btn-secondary">
                  <RotateCcw size={14} strokeWidth={1.75} /> Reset
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {done && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="flex max-w-3xl flex-col items-center gap-3 py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-act-tint text-act-accent"><CheckCircle size={22} strokeWidth={1.75} /></span>
              <div>
                <p className="text-[14px] font-semibold text-ink">Backlog imported</p>
                <p className={cn(fine, 'mt-1')}>The agent is triaging the tasks now; check the Sprint Board.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
