// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
// Provenance: sprintagent-prov-7c1e94d2b85a
import { describe, it, expect } from 'vitest'
import { standupSince, taskKey, yesterdayFor, type ActivityItem } from './asyncStandup'
import { linkedIssueUrls } from './github'

describe('standupSince', () => {
  it('reaches back to Friday on a Monday, a day otherwise', () => {
    const mon = new Date('2026-11-30T09:00:00Z')
    expect(standupSince(mon, 'UTC').toISOString()).toBe('2026-11-27T09:00:00.000Z')
    expect(standupSince(new Date('2026-12-01T09:00:00Z'), 'UTC').toISOString()).toBe('2026-11-30T09:00:00.000Z')
    expect(standupSince(new Date('2026-11-29T09:00:00Z'), 'UTC').toISOString()).toBe('2026-11-27T09:00:00.000Z') // Sunday
    // 22:00 UTC Sunday is already Monday in Sydney
    expect(standupSince(new Date('2026-11-29T22:00:00Z'), 'Australia/Sydney').getTime()).toBe(new Date('2026-11-26T22:00:00Z').getTime())
    expect(standupSince(mon, 'Not/AZone').toISOString()).toBe('2026-11-27T09:00:00.000Z')
  })
})

describe('yesterdayFor', () => {
  const tasks = [{ id: 'a', title: 'API-2: Rate limit' }, { id: 'b', title: 'WEB-7: Safari' }, { id: 'c', title: 'Plain title' }]
  const since = new Date('2026-11-30T09:00:00Z')
  const act = (taskId: string, kind: ActivityItem['kind'], at: string, title: string | null = null, memberId = 'm'): ActivityItem => ({ taskId, memberId, kind, title, at })

  it('one line per ticket, the most telling event first', () => {
    const lines = yesterdayFor('m', [
      act('a', 'started', '2026-11-30T10:00:00Z'),
      act('a', 'pr_opened', '2026-11-30T12:00:00Z', '#41 Limiter'),
      act('a', 'pr_merged', '2026-11-30T16:00:00Z', '#41 Limiter'),
      act('b', 'blocked', '2026-11-30T11:00:00Z'),
      act('c', 'finished', '2026-11-30T17:00:00Z'),
    ], tasks, since)
    expect(lines).toEqual(['Merged #41 Limiter (API-2)', 'Finished Plain title', 'Got blocked on WEB-7'])
  })
  it('ignores other people, older events and unknown tasks gracefully', () => {
    expect(yesterdayFor('m', [act('a', 'finished', '2026-11-29T10:00:00Z'), act('a', 'finished', '2026-11-30T10:00:00Z', null, 'x')], tasks, since)).toEqual([])
    expect(yesterdayFor('m', [act('zzz', 'started', '2026-11-30T10:00:00Z'), act('b', 'pr_opened', '2026-11-30T10:00:00Z')], tasks, since))
      .toEqual(['Opened a PR (WEB-7)', 'Started a task'])
  })
  it('caps the list', () => {
    const many = Array.from({ length: 9 }, (_, i) => act(`t${i}`, 'started', '2026-11-30T10:00:00Z'))
    expect(yesterdayFor('m', many, [], since)).toHaveLength(5)
  })
  it('task keys come from the title prefix', () => expect(taskKey('PAY-1: Refund')).toBe('PAY-1'))
})

describe('linkedIssueUrls', () => {
  it('finds same-repo and cross-repo references, once each', () => {
    expect(linkedIssueUrls('Fixes #12, see #12 and acme/web#3. Not a#4 or #x', 'acme/api')).toEqual([
      'https://github.com/acme/api/issues/12', 'https://github.com/acme/web/issues/3',
    ])
    expect(linkedIssueUrls('#0007 at start', 'a/b')).toEqual(['https://github.com/a/b/issues/7'])
    expect(linkedIssueUrls('no refs here', 'a/b')).toEqual([])
  })
})
