// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { AutonomyLicenses } from './AutonomyLicenses'
import { motion } from 'framer-motion'
import { Zap, HelpCircle, AlertTriangle, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { AUTONOMY_RULES } from '../../logic/autonomy'
import type { AutonomyRule } from '../../types'
import { cn } from '../../lib/utils'
import { TONE_SOLID, TONE_SURFACE, TONE_TEXT, card, fine, viewBody, viewHeader, viewTitle } from './styles'

const CAT_CONFIG = {
  ACT:      { icon: Zap,           tone: 'act' as const, label: 'The agent acts on its own', subtitle: 'No human input needed. It assigns, schedules and reports.' },
  ASK:      { icon: HelpCircle,    tone: 'ask' as const, label: 'The agent asks first', subtitle: 'Something’s ambiguous. It pauses and asks one question.' },
  ESCALATE: { icon: AlertTriangle, tone: 'esc' as const, label: 'A person decides', subtitle: 'The risk is past what the agent may decide alone.' },
}

const RULE_COUNTS = { ACT: 4, ASK: 3, ESCALATE: 5 }

function RuleRow({ rule, index }: { rule: AutonomyRule; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const cfg = CAT_CONFIG[rule.category]

  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}
      className={cn('overflow-hidden rounded-xl transition-colors', expanded ? TONE_SURFACE[cfg.tone] : card)}>
      <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium leading-snug text-ink">{rule.condition}</p>
          {!expanded && <p className="mt-0.5 truncate text-[12px] text-mute">{rule.rationale}</p>}
        </div>
        <ChevronRight size={15} className={cn('mt-0.5 shrink-0 text-mute transition-transform', expanded && 'rotate-90')} />
      </button>
      {expanded && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-4 pb-4">
          <p className="mb-2 text-[13px] leading-relaxed text-ink-2">{rule.rationale}</p>
          <div className="mb-1 text-[12px] font-semibold text-mute">Examples</div>
          <ul className="flex flex-col gap-1">
            {rule.examples.map((ex, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] text-ink-2">
                <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', TONE_SOLID[cfg.tone])} />{ex}
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </motion.div>
  )
}

export function PolicyPanel() {
  const actRules      = AUTONOMY_RULES.filter(r => r.category === 'ACT')
  const askRules      = AUTONOMY_RULES.filter(r => r.category === 'ASK')
  const escalateRules = AUTONOMY_RULES.filter(r => r.category === 'ESCALATE')

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={viewHeader}>
        <h1 data-feature-id="autonomy-header" className={cn(viewTitle, 'mb-1')}>Autonomy</h1>
        <p className={cn(fine, 'mb-3')}>What the agent may do on its own, what it earned to get there, and the rules it follows.</p>
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          <div className="rounded-full bg-act-accent" style={{ flex: RULE_COUNTS.ACT }} />
          <div className="rounded-full bg-ask-accent" style={{ flex: RULE_COUNTS.ASK }} />
          <div className="rounded-full bg-esc-accent" style={{ flex: RULE_COUNTS.ESCALATE }} />
        </div>
        <div className="mt-1.5 flex gap-0.5 text-[12px] text-mute">
          <span style={{ flex: RULE_COUNTS.ACT }}>Act ({RULE_COUNTS.ACT} rules)</span>
          <span style={{ flex: RULE_COUNTS.ASK }}>Ask ({RULE_COUNTS.ASK})</span>
          <span style={{ flex: RULE_COUNTS.ESCALATE }}>Escalate ({RULE_COUNTS.ESCALATE})</span>
        </div>
      </div>

      <div className={cn(viewBody, 'flex flex-col gap-7')}>
        <AutonomyLicenses />

        <blockquote className="rounded-2xl bg-agent-tint px-5 py-4 text-[14px] leading-relaxed text-agent-ink">
          The agent optimizes for <strong className="font-semibold">velocity without overreach</strong>. It acts when confidence is high and a mistake is cheap, and pauses when ambiguity or risk makes a person’s judgment cheaper. Trust is earned one kind of work at a time.
        </blockquote>

        {([['ACT', actRules], ['ASK', askRules], ['ESCALATE', escalateRules]] as const).map(([cat, rules]) => {
          const cfg = CAT_CONFIG[cat]
          const Icon = cfg.icon
          return (
            <section key={cat}>
              <h2 className={cn('mb-0.5 flex items-center gap-2 text-[14px] font-semibold tracking-tight', TONE_TEXT[cfg.tone])}>
                <Icon size={15} className="shrink-0" /> {cfg.label}
              </h2>
              <p className={cn(fine, 'mb-2')}>{cfg.subtitle}</p>
              <div className="flex flex-col gap-1.5">
                {rules.map((rule, i) => <RuleRow key={rule.id} rule={rule} index={i} />)}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
