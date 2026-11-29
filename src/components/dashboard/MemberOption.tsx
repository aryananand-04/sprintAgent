// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { Star } from 'lucide-react'
import type { TeamMember } from '../../types'
import { cn } from '../../lib/utils'
import { loadColor } from '../../lib/loadColor'
import { GaugeCircle } from '../ui/GaugeCircle'
import { Avatar } from './Avatar'
import { TONE_PILL, pill } from './styles'

/** One person in an assign-to list: avatar, name, role, load, and why they're suggested. */
export function MemberOption({ member: m, onPick, best, current, overloaded }: {
  member: TeamMember
  onPick: () => void
  best?: boolean
  current?: boolean
  /** The current assignee is over the load limit (shown instead of "best fit"). */
  overloaded?: boolean
}) {
  const lc = loadColor(m.currentLoad)
  return (
    <button onClick={onPick}
      className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-paper-2', current && 'bg-paper-2')}>
      <span className={cn('rounded-full', best && 'ring-2 ring-agent-accent ring-offset-2 ring-offset-paper')}><Avatar member={m} size={32} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13.5px] font-semibold tracking-tight text-ink">{m.name}</span>
          {current && best && !overloaded && <span className={cn(pill, 'font-semibold', TONE_PILL.agent)}><Star size={9} strokeWidth={2} /> Assigned · Best fit</span>}
          {current && overloaded && (
            <>
              <span className={cn(pill, 'font-semibold', TONE_PILL.neutral)}>Current</span>
              <span className={cn(pill, 'font-semibold', TONE_PILL.esc)}>High load</span>
            </>
          )}
          {current && !best && !overloaded && <span className={cn(pill, 'font-semibold', TONE_PILL.neutral)}>Assigned</span>}
          {best && !current && <span className={cn(pill, 'font-semibold', TONE_PILL.agent)}><Star size={9} strokeWidth={2} /> Best fit</span>}
        </div>
        <div className="text-[12px] text-mute">{m.role}</div>
      </div>
      <span className="flex shrink-0 items-center gap-1.5">
        <GaugeCircle value={m.currentLoad} size={22} strokeWidth={2.5} color={lc} trackColor="var(--line)" showValue={false} />
        <span className="text-[12px] font-semibold tabular-nums" style={{ color: lc }}>{m.currentLoad}%</span>
      </span>
    </button>
  )
}
