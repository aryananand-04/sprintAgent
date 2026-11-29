// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import type { AgentDecision } from '../../types'

/**
 * The dashboard's shared class names, so every view looks like the same product as the site.
 * Colours come from the brand tokens (src/styles/brand.css); never hard-code a hex in a view.
 */

/** Small rounded label. Add a tone (DECISION_PILL, TONE_PILL) or `neutralPill`. */
export const pill = 'inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[10.5px] font-medium leading-none'
export const neutralPill = `${pill} bg-paper-2 text-ink-2 ring-1 ring-inset ring-line-soft`

export const DECISION_PILL: Record<AgentDecision, string> = {
  ACT: 'bg-act-tint text-act-accent ring-act-accent/20',
  ASK: 'bg-ask-tint text-ask-accent ring-ask-accent/20',
  ESCALATE: 'bg-esc-tint text-esc-accent ring-esc-accent/20',
}
export const DECISION_BAND: Record<AgentDecision, string> = { ACT: 'bg-act-accent', ASK: 'bg-ask-accent', ESCALATE: 'bg-esc-accent' }
export const decisionLabel = (d: AgentDecision) => (d === 'ESCALATE' ? 'Escalate' : d)

export type Tone = 'act' | 'ask' | 'esc' | 'agent' | 'neutral'
export const TONE_PILL: Record<Tone, string> = {
  act: 'bg-act-tint text-act-accent',
  ask: 'bg-ask-tint text-ask-accent',
  esc: 'bg-esc-tint text-esc-accent',
  agent: 'bg-agent-tint text-agent-accent',
  neutral: 'bg-paper-2 text-ink-2',
}
export const TONE_TEXT: Record<Tone, string> = {
  act: 'text-act-accent', ask: 'text-ask-accent', esc: 'text-esc-accent', agent: 'text-agent-accent', neutral: 'text-mute',
}
export const TONE_SURFACE: Record<Tone, string> = {
  act: 'bg-act-tint', ask: 'bg-ask-tint', esc: 'bg-esc-tint', agent: 'bg-agent-tint', neutral: 'bg-paper-2',
}
export const TONE_SOLID: Record<Tone, string> = {
  act: 'bg-act-accent', ask: 'bg-ask-accent', esc: 'bg-esc-accent', agent: 'bg-agent-accent', neutral: 'bg-mute',
}
export const healthTone = (h: 'green' | 'yellow' | 'red'): Tone => (h === 'green' ? 'act' : h === 'yellow' ? 'ask' : 'esc')
export const healthLabel = (h: 'green' | 'yellow' | 'red') => (h === 'green' ? 'On Track' : h === 'yellow' ? 'At Risk' : 'In Jeopardy')

/** Surfaces. */
export const card = 'rounded-xl bg-paper shadow-soft ring-1 ring-line-soft'
export const panel = 'rounded-2xl bg-paper-2'
export const inset = 'rounded-lg bg-paper-2 ring-1 ring-inset ring-line-soft'

/** Round icon button (header, panels). */
export const iconButton = 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-mute ring-1 ring-inset ring-line-soft bg-paper transition-colors hover:bg-paper-2 hover:text-ink'
/** Bare close/dismiss button. */
export const ghostButton = 'inline-flex items-center justify-center rounded-md p-1 text-mute transition-colors hover:bg-paper-2 hover:text-ink'

/** Type. */
export const viewTitle = 'font-display text-[22px] font-medium leading-tight tracking-[-0.025em] text-ink'
export const sectionTitle = 'text-[14px] font-semibold tracking-tight text-ink'
export const eyebrow = 'text-[13px] font-medium text-mute'
export const body = 'text-[13px] leading-relaxed text-ink-2'
export const fine = 'text-[12px] leading-relaxed text-mute'

/** Form fields. */
export const field = 'w-full rounded-lg bg-paper px-3 py-2 text-[13px] text-ink outline-none ring-1 ring-inset ring-line placeholder:text-mute focus:ring-2 focus:ring-agent-accent'

/** View chrome: the top band every view starts with, and its scrolling body. */
export const viewHeader = 'shrink-0 border-b border-line-soft bg-paper px-6 pb-4 pt-5'
export const viewBody = 'flex-1 overflow-y-auto bg-paper-2 px-6 py-5'
