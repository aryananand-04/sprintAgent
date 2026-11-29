// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Target, Briefcase, AlertCircle, CheckCircle, Coffee, Copy, Check } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import { generateBriefings } from '../../logic/briefing'
import { generateBriefingSummary } from '../../services/briefingAI'
import { cn } from '../../lib/utils'
import { TONE_PILL, TONE_SURFACE, TONE_TEXT, card, fine, pill, sectionTitle, viewBody, viewHeader, viewTitle } from './styles'

const TAB_CONFIG = {
  team:    { icon: Users,     label: 'Team',    fullLabel: 'Team Brief',    description: 'Operational status for the engineering team' },
  pm:      { icon: Target,    label: 'PM',      fullLabel: 'PM Brief',      description: 'Risks, trade-offs, and escalations for the PM' },
  manager: { icon: Briefcase, label: 'Manager', fullLabel: 'Manager Brief', description: 'Delivery confidence and milestone risk' },
  standup: { icon: Coffee,    label: 'Standup', fullLabel: 'Standup',       description: 'Daily standup digest — ready to paste into Slack' },
}

const SEV_CONFIG = {
  ok:       { icon: CheckCircle, tone: 'act' as const },
  warn:     { icon: AlertCircle, tone: 'ask' as const },
  critical: { icon: AlertCircle, tone: 'esc' as const },
}

/** Renders the Slack-flavoured standup text (*bold*, _italic_) as readable lines. */
function StandupLine({ line }: { line: string }) {
  const plain = line.replace(/\*/g, '')
  if (line === '') return <div className="h-2" />
  if (line.includes('_Generated')) return <div className="mt-2 text-[12px] italic text-mute">{line.replace(/_/g, '')}</div>
  if (line.startsWith('*') && line.endsWith(')')) return <div className="mt-3 text-[13.5px] font-semibold text-ink">{plain}</div>
  if (line.startsWith('*')) return <div className="mt-1 text-[13.5px] font-semibold text-ink">{plain}</div>
  const t = line.trim()
  const tone = t.startsWith('Blocked:') || t.includes('blocked') ? 'text-esc-accent'
    : t.startsWith('Yesterday:') ? 'text-act-accent'
    : t.startsWith('Today:') ? 'text-agent-accent'
    : t.startsWith('→') ? 'text-ask-accent' : null
  if (tone) {
    const [head, ...rest] = t.split(':')
    return <div className="pl-3 text-[13px] leading-relaxed text-ink-2">{rest.length && !t.startsWith('→') ? <><span className={cn('font-semibold', tone)}>{head}:</span>{rest.join(':')}</> : <span className={tone}>{t}</span>}</div>
  }
  return <div className="text-[13px] leading-relaxed text-ink-2">{line}</div>
}

function StandupTab() {
  // Read from the server: the same text the agent posts, with "Yesterday" written from activity.
  const tasks = useSprintStore((s) => s.tasks)
  const [copied, setCopied] = useState(false)
  const [standupText, setStandupText] = useState('Writing today’s standup…')
  useEffect(() => {
    let live = true
    fetch('/api/standup').then((r) => (r.ok ? r.json() : null))
      .then((d: { text?: string } | null) => { if (live) setStandupText(d?.text ?? 'Couldn’t load the standup just now.') })
      .catch(() => live && setStandupText('Couldn’t load the standup just now.'))
    return () => { live = false }
  }, [tasks])
  const lines = standupText.split('\n')

  const handleCopy = () => {
    navigator.clipboard.writeText(standupText).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className={sectionTitle}>Daily standup</h2>
          <p className={fine}>Written by the agent from what happened. Paste it into Slack, or let the agent post it at 9.</p>
        </div>
        <button onClick={handleCopy} className={cn('btn btn-secondary shrink-0', copied && '!text-act-accent')}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <div className={cn(card, 'px-5 py-4')}>
        {lines.map((line, i) => <StandupLine key={i} line={line} />)}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[12px] text-mute">
        <span className="live-dot" /> Refreshes as the sprint changes
      </div>
    </div>
  )
}

export function BriefingPanel() {
  const { tasks, team, sprint, escalations } = useSprintStore()
  const [activeTab, setActiveTab] = useState<'team' | 'pm' | 'manager' | 'standup'>('pm')
  const briefings = generateBriefings(tasks, team, sprint, escalations)
  const activeBrief = activeTab !== 'standup' ? briefings.find((b) => b.type === activeTab)! : null
  // AI summaries cached per tab for this visit; loading is derived, not stored.
  const [summaries, setSummaries] = useState<Partial<Record<string, string>>>({})
  const aiSummary = summaries[activeTab] ?? ''
  const aiLoading = activeTab !== 'standup' && summaries[activeTab] === undefined
  const [copied, setCopied] = useState(false)

  // Fix #6: build copy text from active brief content
  const handleCopyBrief = () => {
    if (!activeBrief) return
    const summary = aiSummary || activeBrief.summary
    const items = activeBrief.items.map(item => `${item.label}: ${item.value}`).join('\n')
    const text = `${TAB_CONFIG[activeTab].fullLabel}\n\n${summary}\n\n${items}`
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  useEffect(() => {
    if (activeTab === 'standup' || summaries[activeTab] !== undefined) return
    let cancelled = false
    const st = useSprintStore.getState()
    generateBriefingSummary(activeTab as 'team' | 'pm' | 'manager', st.tasks, st.team, st.sprint, st.escalations)
      .then(s => { if (!cancelled) setSummaries(m => ({ ...m, [activeTab]: s })) })
      .catch(() => { if (!cancelled) setSummaries(m => ({ ...m, [activeTab]: '' })) })
    return () => { cancelled = true }
  }, [activeTab, summaries])

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={cn(viewHeader, 'pb-0')}>
        <h1 data-feature-id="briefings-header" className={cn(viewTitle, 'mb-1')}>Briefings</h1>
        <p className={fine}>The same sprint, told the way each person needs it.</p>
        <div className="tab-bar mt-3 !border-0" role="tablist">
          {(Object.entries(TAB_CONFIG) as [keyof typeof TAB_CONFIG, typeof TAB_CONFIG[keyof typeof TAB_CONFIG]][]).map(([key, cfg]) => {
            const Icon = cfg.icon
            const isActive = activeTab === key
            return (
              <button key={key} role="tab" aria-selected={isActive} onClick={() => setActiveTab(key)} className={cn('tab-item !text-[13px]', isActive && 'tab-item-active')}>
                <Icon size={14} />
                {cfg.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={viewBody}>
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }} className="max-w-3xl">
            {activeTab === 'standup' ? (
              <StandupTab />
            ) : activeBrief ? (
              <>
                <div className={cn(card, 'mb-4 p-5')}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className={sectionTitle}>{TAB_CONFIG[activeTab].description}</h2>
                      {(aiSummary || aiLoading) && <span className={cn(pill, 'font-semibold', TONE_PILL.agent)}>AI</span>}
                    </div>
                    {!aiLoading && (
                      <button onClick={handleCopyBrief} className={cn('btn btn-secondary !h-8 shrink-0 !text-[12.5px]', copied && '!text-act-accent')}>
                        {copied ? <Check size={13} /> : <Copy size={13} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    )}
                  </div>
                  {aiLoading ? (
                    <div className="flex flex-col gap-1.5">
                      {[80, 65, 45].map((w, i) => <div key={i} className="skeleton h-2.5" style={{ width: `${w}%` }} />)}
                    </div>
                  ) : (
                    <p className="text-[14px] leading-relaxed text-ink">{aiSummary || activeBrief.summary}</p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {activeBrief.items.map((item, i) => {
                    const sev = SEV_CONFIG[item.severity ?? 'ok']
                    const SevIcon = sev.icon
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                        className={cn('flex items-start gap-3 rounded-xl px-4 py-3', TONE_SURFACE[sev.tone])}>
                        <SevIcon size={15} className={cn('mt-0.5 shrink-0', TONE_TEXT[sev.tone])} strokeWidth={2} />
                        <div className="min-w-0 flex-1">
                          <div className={cn('mb-0.5 text-[13px] font-semibold', TONE_TEXT[sev.tone])}>{item.label}</div>
                          <p className="text-[13px] leading-relaxed text-ink-2">{item.value}</p>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>

                <div className="mt-4 flex items-center gap-2 text-[12px] text-mute">
                  <span className="live-dot" /> Updated as things change
                </div>
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
