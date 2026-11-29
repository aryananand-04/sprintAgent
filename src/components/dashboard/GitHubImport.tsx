// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GithubIcon } from '../ui/brand-icons'
import { Download, Sparkles, CheckCircle, AlertTriangle } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import type { Task, UrgencyLevel, TaskType } from '../../types'
import { cn } from '../../lib/utils'
import { TONE_PILL, field, fine, neutralPill, sectionTitle } from './styles'

interface GHIssue {
  number: number
  title: string
  body: string | null
  labels: { name: string }[]
  state: string
  html_url: string
}

function labelToType(labels: string[]): TaskType {
  if (labels.some(l => /bug|error|fix/i.test(l))) return 'bug'
  if (labels.some(l => /design|ui|ux/i.test(l))) return 'design'
  if (labels.some(l => /spike|research|explore/i.test(l))) return 'spike'
  if (labels.some(l => /chore|maintenance|refactor/i.test(l))) return 'chore'
  return 'feature'
}

function labelToUrgency(labels: string[]): UrgencyLevel {
  if (labels.some(l => /critical|P0|blocker|urgent/i.test(l))) return 'critical'
  if (labels.some(l => /high|P1|important/i.test(l))) return 'high'
  if (labels.some(l => /low|P3|nice-to-have/i.test(l))) return 'low'
  return 'medium'
}

export function GitHubImport() {
  const { importTasks, triageTaskById } = useSprintStore()
  const [repo, setRepo] = useState('')
  const [fetching, setFetching] = useState(false)
  const [issues, setIssues] = useState<GHIssue[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState(0)
  const [error, setError] = useState('')
  const [totalCount, setTotalCount] = useState<number | null>(null)

  const handleFetch = async () => {
    const clean = repo.trim().replace('https://github.com/', '').replace(/\/$/, '')
    if (!clean.includes('/')) { setError('Enter in format owner/repo'); return }
    setFetching(true)
    setIssues([])
    setError('')
    setSelected(new Set())
    setTotalCount(null)

    try {
      // Use the Search API with is:issue to get only real issues, never PRs.
      // The /repos/.../issues endpoint mixes PRs in, so even per_page=100 can yield far fewer real issues.
      const searchRes = await fetch(`https://api.github.com/search/issues?q=repo:${clean}+is:issue+is:open&per_page=100&sort=updated`)
      if (!searchRes.ok) throw new Error(`GitHub API: ${searchRes.status} — check repo name`)
      const searchData = await searchRes.json()
      const real: GHIssue[] = searchData.items ?? []
      setIssues(real)
      setSelected(new Set(real.map((i: GHIssue) => i.number)))
      // total_count from the search response = exact open issue count (PRs excluded)
      setTotalCount(searchData.total_count ?? null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fetch failed')
    } finally {
      setFetching(false)
    }
  }

  const handleImport = async () => {
    const toImport = issues.filter(i => selected.has(i.number))
    if (!toImport.length) return
    setImporting(true)

    const tasks: Task[] = toImport.map(issue => {
      const labels = issue.labels.map(l => l.name)
      return {
        id: crypto.randomUUID(),
        externalRef: issue.html_url,
        title: `#${issue.number}: ${issue.title}`,
        description: (issue.body ?? '').slice(0, 300) || 'No description provided.',
        type: labelToType(labels),
        status: 'backlog' as const,
        urgency: labelToUrgency(labels),
        impact: 3, effort: 3, risk: 2,
        clarity: issue.body && issue.body.length > 100 ? 3 : 1,
        storyPoints: 3,
        dependencies: [],
        externalBlockers: [],
        source: `GitHub / ${repo.replace('https://github.com/', '')}`,
        tags: labels.slice(0, 3),
        createdAt: new Date().toISOString(),
        isNew: true,
      }
    })

    importTasks(tasks)
    setDone(tasks.length)
    setImporting(false)

    // AI triage for the first 15 only, to stay well inside the provider's rate limit.
    // The remaining tasks get deterministic rule triage immediately (instant, no API).
    const AI_TRIAGE_LIMIT = 15
    tasks.forEach((t, i) => {
      if (i < AI_TRIAGE_LIMIT) {
        // Stagger AI calls at 2100ms → 28.6 RPM, just under the 30 RPM hard cap
        setTimeout(() => triageTaskById(t.id), i * 2100)
      } else {
        // Deterministic rule triage — instant, no API, still uses full ACT/ASK/ESCALATE logic
        setTimeout(() => triageTaskById(t.id), AI_TRIAGE_LIMIT * 2100 + (i - AI_TRIAGE_LIMIT) * 50)
      }
    })
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div>
        <h2 className={cn(sectionTitle, 'flex items-center gap-2')}><GithubIcon size={15} strokeWidth={1.75} /> Import from GitHub</h2>
        <p className={cn(fine, 'mt-0.5')}>Pulls open issues from any public repo. No sign-in needed.</p>
      </div>

      <div className="flex gap-2">
        <input
          value={repo}
          onChange={e => setRepo(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleFetch()}
          placeholder="owner/repo  or  github.com/owner/repo"
          aria-label="GitHub repository"
          className={cn(field, 'flex-1 bg-paper-2')}
        />
        <button onClick={handleFetch} disabled={fetching || !repo.trim()} className="btn btn-secondary shrink-0">
          {fetching ? (
            <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} className="inline-flex"><Download size={13} /></motion.span>
          ) : <Download size={13} strokeWidth={1.75} />}
          {fetching ? 'Fetching…' : 'Fetch'}
        </button>
      </div>

      {error && (
        <div className={cn('flex items-center gap-2 rounded-xl px-3 py-2', TONE_PILL.esc)}>
          <AlertTriangle size={14} className="shrink-0" strokeWidth={1.75} />
          <span className="text-[12.5px]">{error}</span>
        </div>
      )}

      <AnimatePresence>
        {issues.length > 0 && !done && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-[12.5px] text-mute">
                <span className="font-semibold text-ink">{issues.length} issues</span>
                {totalCount !== null && totalCount > issues.length && <> (repo has {totalCount} open, showing the first {issues.length})</>}
                {' '}· {selected.size} selected
              </div>
              <button onClick={() => setSelected(selected.size === issues.length ? new Set() : new Set(issues.map(i => i.number)))}
                className="text-[12.5px] font-medium text-agent-accent hover:underline">
                {selected.size === issues.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>

            <div className="mb-3 flex max-h-60 flex-col gap-1 overflow-y-auto">
              {issues.map(issue => {
                const isSelected = selected.has(issue.number)
                const labels = issue.labels.map(l => l.name)
                return (
                  <label key={issue.number}
                    className={cn('flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2 ring-1 ring-inset transition-colors',
                      isSelected ? 'bg-agent-tint ring-agent-accent/25' : 'bg-paper-2 ring-line-soft hover:bg-paper-3')}>
                    <input type="checkbox" checked={isSelected} className="mt-0.5 accent-[var(--agent-accent)]"
                      onChange={() => {
                        const next = new Set(selected)
                        if (isSelected) next.delete(issue.number)
                        else next.add(issue.number)
                        setSelected(next)
                      }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink">#{issue.number} {issue.title}</p>
                      {labels.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {labels.slice(0, 3).map(l => <span key={l} className={neutralPill}>{l}</span>)}
                        </div>
                      )}
                    </div>
                  </label>
                )
              })}
            </div>

            <button onClick={handleImport} disabled={!selected.size || importing} className="btn btn-primary w-full">
              <Sparkles size={13} />
              {importing ? 'Importing…' : `Import ${selected.size} issues + AI triage`}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {done > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn('flex items-center gap-2 rounded-xl px-3 py-2.5', TONE_PILL.act)}>
          <CheckCircle size={14} className="shrink-0" strokeWidth={1.75} />
          <span className="text-[12.5px] text-ink">
            <strong>{done} issues</strong> imported. The agent is triaging them now; check the Sprint Board.
          </span>
        </motion.div>
      )}
    </div>
  )
}
