// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Zap, HelpCircle, AlertTriangle, ArrowRight, Cpu, Target, Layers, CheckCircle } from 'lucide-react'
import { cn } from '../../lib/utils'
import { TONE_SURFACE, TONE_TEXT, body, card, fine, pill, viewBody, viewHeader, viewTitle, type Tone } from './styles'

const H = (text: string) => <strong className="font-semibold text-ink">{text}</strong>
const N = (text: string) => <strong className="font-semibold tabular-nums text-ink">{text}</strong>
const E = (text: string) => <strong className="font-semibold text-esc-accent">{text}</strong>

const WRITEUP_PARAGRAPHS: { heading?: string; jsx: React.ReactNode }[] = [
  {
    jsx: <>Sprint management fails at the same point every time: a PM who becomes the bottleneck for work that doesn&apos;t need human judgment. A task with clear requirements, manageable risk, and a skill-matched engineer at {N('40% load')} doesn&apos;t need a PM to assign it. The agent should.</>,
  },
  {
    heading: 'ACT / ASK / ESCALATE — computed on every task',
    jsx: <>{H('ACT')} fires when clarity meets the configured threshold (default {N('3/5')}), risk is below the ceiling, no unresolvable external dependencies exist, and a skill-matched engineer has load below {N('80%')}. The agent assigns, logs its reasoning in first-person to the live feed, and moves on. No confirmation, no notification unless someone checks.</>,
  },
  {
    jsx: <>{H('ASK')} fires when the agent has enough context to know exactly what it&apos;s missing. It generates {H('one specific blocking question')} the PM can answer in a single sentence — not a vague clarification request. <em className="text-ink-2">&quot;The PRD says no discount stacking. The VP Growth Slack thread implies unlimited stacking. Which is authoritative?&quot;</em> Once answered, the agent re-triages and resumes. This tier exists because some tasks look clean on every measurable dimension but carry one ambiguity that makes autonomous action genuinely risky.</>,
  },
  {
    jsx: <>{H('ESCALATE')} fires on hard authority boundaries: clarity of {E('1/5')}, risk {E('≥ 5')} combined with effort {E('≥ 4')}, unresolvable external dependencies, or scope-breaking requests. The agent posts a specific reason, a recommended action, and stops. It doesn&apos;t attempt a partial solution. Human judgment required means exactly that.</>,
  },
  {
    jsx: <>The agent doesn&apos;t grade itself. Each call is checked against what happened next: an {H('ACT')} holds if the work shipped without being escalated later, an {H('ASK')} holds if someone answered rather than going ahead without it. The Team Report shows this sprint by sprint. Thresholds stay where the admin set them; what the agent may do on its own is earned separately, per kind of work, in its licences.</>,
  },
  {
    heading: 'Ad-hoc mid-sprint requests',
    jsx: <>Ad-hoc requests follow the same triage with one prior check: sprint buffer. If uncommitted capacity exists and the task is under {N('50%')} of that buffer, it {H('absorbs')}. If there&apos;s no room, it finds the lowest-scored backlog item, executes a {H('swap')}, and notifies the PM. If the request is scope-breaking, it {H('escalates')} immediately. The agent always returns a resolution path — it never silently refuses.</>,
  },
  {
    heading: 'Communication',
    jsx: <>The feed logs every decision with full reasoning — {H('pull, not push')}. Escalations break this rule intentionally: they fire to Slack immediately because they represent a blocked decision that needs a human to unblock the sprint. {H('Three AI-generated briefings')} (Team, PM, Manager) surface the same live sprint data framed differently for each audience.</>,
  },
  {
    jsx: <>The hardest trade-off was autonomy versus reliability. A higher ACT threshold means more PM involvement but fewer errors. A lower threshold means more throughput but more corrections. The right answer depends on team maturity and sprint risk tolerance — so the thresholds are {H('configurable')}, and how much the agent may do on its own is {H('earned from evidence')}, one kind of work at a time.</>,
  },
]

const SECTIONS = [
  {
    id: 'writeup', icon: BookOpen, title: 'How the agent decides',
    content: (
      <div className="flex flex-col gap-4">
        {WRITEUP_PARAGRAPHS.map((p, i) => (
          <div key={i}>
            {p.heading && <h4 className="mb-1 text-[14px] font-semibold tracking-tight text-ink">{p.heading}</h4>}
            <p className={body}>{p.jsx}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'thesis', icon: Target, title: 'Product thesis',
    content: (
      <div className="flex flex-col gap-3">
        <p className={body}>
          Most PM tooling optimizes for {H('visibility')} (dashboards) or {H('flexibility')} (endless configuration). Neither solves the actual bottleneck in sprint execution: the daily judgment tax.
        </p>
        <p className={body}>
          Sprint execution is 20% strategy and {H('80% operational grind')}: who owns what, is this blocked, what does this vague request mean, who&apos;s overloaded. That 80% is repetitive and systematizable, yet it falls on PMs and tech leads who have better things to do.
        </p>
        <p className={body}>
          Sprint Agent flips the default: <strong className="font-semibold text-agent-accent">the agent owns the operational middle</strong>, and escalates only when ambiguity or risk makes human judgment genuinely cheaper than autonomous action.
        </p>
        <blockquote className="rounded-2xl bg-agent-tint px-5 py-4 text-[14px] leading-relaxed text-agent-ink">
          The agent is a coworker with a defined charter, not a feature bolted onto a task manager. And like a new coworker, it earns trust before it gets autonomy.
        </blockquote>
      </div>
    ),
  },
  {
    id: 'framework', icon: Layers, title: 'Autonomy vs. escalation',
    content: (
      <div className="flex flex-col gap-3">
        <p className={fine}>Every task gets exactly one verdict. The threshold between them is the core product decision.</p>
        <div className="grid gap-2 lg:grid-cols-3">
          {[
            {
              d: 'Act', icon: Zap, tone: 'act' as Tone,
              when: 'Clarity ≥ 4, risk ≤ 3, known skill domain, reversible outcome',
              why: 'A wrong assignment for a clear task is cheap to undo. Waiting for approval costs more than the occasional reassignment.',
              examples: ['Bug with a stack trace', 'Feature with an approved spec', 'Standard QA task'],
            },
            {
              d: 'Ask', icon: HelpCircle, tone: 'ask' as Tone,
              when: 'Clarity ≤ 2, high effort with incomplete requirements, or load would pass 90%',
              why: 'A one-line answer is cheaper than three days of misaligned work. The agent asks before acting, not after.',
              examples: ['Feature with no definition of done', 'High effort, vague scope', 'Capacity conflict'],
            },
            {
              d: 'Escalate', icon: AlertTriangle, tone: 'esc' as Tone,
              when: 'Clarity = 1, risk × effort past the limit, external dependency, scope-breaking mid-sprint',
              why: 'Some decisions are irreversible or need authority the agent doesn\'t have. It is opinionated about what it cannot safely own.',
              examples: ['Auth compliance redesign', 'New scope mid-sprint', 'Legal sign-off'],
            },
          ].map(({ d, icon: Icon, tone, when, why, examples }) => (
            <div key={d} className={cn('rounded-2xl p-4', TONE_SURFACE[tone])}>
              <div className={cn('mb-2 flex items-center gap-2 font-display text-[18px] font-medium tracking-tight', TONE_TEXT[tone])}>
                <Icon size={16} /> {d}
              </div>
              <dl className="flex flex-col gap-2 text-[13px] leading-relaxed">
                <div><dt className="font-semibold text-ink">When</dt><dd className="text-ink-2">{when}</dd></div>
                <div><dt className="font-semibold text-ink">Why</dt><dd className="text-ink-2">{why}</dd></div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-1">
                {examples.map(ex => <span key={ex} className={cn(pill, 'bg-paper/70 text-ink-2')}>{ex}</span>)}
              </div>
            </div>
          ))}
        </div>
        <p className={cn(fine, 'italic')}>
          An agent that escalates too often is useless. One that never escalates is dangerous. The boundary: would a reasonable senior engineer proceed confidently, or ask someone first?
        </p>
      </div>
    ),
  },
  {
    id: 'tradeoffs', icon: ArrowRight, title: 'Key trade-offs',
    content: (
      <div className="grid gap-2 md:grid-cols-2">
        {[
          { title: 'Rules first, AI second', body: 'Every decision is computed by a readable rule engine. AI, when configured, can make a call more cautious but never bolder, and the rules win any disagreement. That keeps the system testable, predictable and explainable, which is what trust is built on.' },
          { title: 'Earned autonomy vs. a settings toggle', body: 'The agent starts by suggesting. It acts on its own only for kinds of work where its suggestions have agreed with your team often enough, at 95% confidence, and loses that when recent calls stop agreeing. Every decision is in a hash-chained log you can verify.' },
          { title: 'Sprint-goal awareness vs. task-level optimization', body: 'Most task managers optimize per task. Sprint Agent frames every call in terms of velocity, capacity and goal risk. A low-urgency task that blocks the sprint goal escalates; a high-urgency one that doesn\'t affect the goal is absorbed quietly.' },
          { title: 'Opinionated agent vs. flexible configuration', body: 'The agent is deliberately opinionated: a named framework, visible rules and a reason for every decision. Teams don\'t want a neutral tool; they want a trusted operator whose values are written down.' },
        ].map(({ title, body: text }, i) => (
          <motion.div key={title} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={cn(card, 'p-4')}>
            <h4 className="mb-1 text-[14px] font-semibold tracking-tight text-ink">{title}</h4>
            <p className={body}>{text}</p>
          </motion.div>
        ))}
      </div>
    ),
  },
  {
    id: 'agent-led', icon: Cpu, title: 'Why the agent leads',
    content: (
      <ol className="flex flex-col gap-3">
        {[
          { n: '1', title: 'The agent is the primary actor', body: 'People set goals and resolve escalations. The agent handles everything in between, within the licence it has earned.' },
          { n: '2', title: 'Reasoning is the product', body: 'Every decision comes with an explanation: scoring, the ACT/ASK/ESCALATE rationale, assignment confidence and dependency risk. That is how trust is built and how people learn when to override.' },
          { n: '3', title: 'Built for working alongside it', body: 'The board, the feed and the triage panel show what the agent is doing as it happens. Escalations are a decision queue, not a notification list, and the policy is a legible contract.' },
        ].map(({ n, title, body: text }) => (
          <li key={n} className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-agent-tint text-[12px] font-semibold text-agent-accent">{n}</span>
            <div>
              <h4 className="mb-0.5 text-[14px] font-semibold tracking-tight text-ink">{title}</h4>
              <p className={body}>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    ),
  },
  {
    id: 'built', icon: CheckCircle, title: 'Where it works today',
    content: (
      <ul className="grid gap-2 md:grid-cols-2">
        {[
          ['GitHub, Linear and Jira', 'Issues import and stay in sync; new ones are triaged; answers to ASK questions come back from comments.'],
          ['Slack', 'File work with /sprint, answer ASK questions, resolve escalations with a button, get a morning DM.'],
          ['Standups', 'Written every morning from what actually happened, per person: yesterday, today, blocked.'],
          ['Sprint Receipt', 'The sprint’s admin, itemised, shareable as a link with team totals only.'],
        ].map(([title, text]) => (
          <li key={title} className={cn(card, 'p-4')}>
            <h4 className="mb-0.5 text-[14px] font-semibold tracking-tight text-ink">{title}</h4>
            <p className={body}>{text}</p>
          </li>
        ))}
      </ul>
    ),
  },
]

export function RationalePanel() {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <h1 className={cn(viewTitle, 'mb-1')}>Product Rationale</h1>
        <p className={fine}>The thesis, the decision framework, the trade-offs, and why the agent has to earn its autonomy.</p>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-8')} tabIndex={0} role="region" aria-label="Product rationale">
        {SECTIONS.map((s, i) => {
          const Icon = s.icon
          return (
            <motion.section key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="max-w-4xl">
              <h3 className="mb-3 flex items-center gap-2 font-display text-[18px] font-medium tracking-tight text-ink">
                <Icon size={16} className="shrink-0 text-agent-accent" /> {s.title}
              </h3>
              {s.content}
            </motion.section>
          )
        })}
      </div>
    </div>
  )
}
