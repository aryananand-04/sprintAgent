// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { avatarColor } from '../../lib/avatarColors'
import { cn } from '../../lib/utils'

/** A team member's initials on their colour. The one avatar used across the dashboard. */
export function Avatar({ member, size = 24, className }: { member: { initials: string; color: string }; size?: number; className?: string }) {
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white', className)}
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.36)), background: avatarColor(member.color) }}>
      {member.initials}
    </span>
  )
}
