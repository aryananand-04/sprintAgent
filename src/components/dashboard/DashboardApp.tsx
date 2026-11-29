// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { Sidebar } from './Sidebar'
import { GuidedOverlay } from './GuidedOverlay'
import { TourGuide } from './TourGuide'
import { CategoryTour } from './CategoryTour'
import { AgentFeedIsland } from './AgentFeedIsland'
import { TriagePanel } from './TriagePanel'
import { DemoScenarios } from './DemoScenarios'
import { CommandPalette } from './CommandPalette'
import { Dashboard } from './Dashboard'
import { useSprintStore } from '../../store/useSprintStore'
import { useCommandPaletteStore } from '../../store/commandPaletteStore'
import { Search, AlertTriangle, Zap, Settings2, HelpCircle, Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ThemeToggle } from '../ui/theme-toggle'
import { UserMenu } from '../auth/UserMenu'
import { useSession, useCan } from '../auth/SessionProvider'
import { ROLE_LABEL } from '../../lib/permissions'
import { AgentSettings } from './AgentSettings'
import { SmartHelp } from './SmartHelp'
import { useAgentBootstrap } from '../../hooks/useAgentBootstrap'
import { cn } from '../../lib/utils'
import { TONE_PILL, TONE_SOLID, healthTone, iconButton, neutralPill, pill } from './styles'

const VIEW_LABELS: Record<string, string> = {
  sprint:      'Sprint Board',
  intake:      'Intake',
  triage:      'Triage Queue',
  escalations: 'Escalations',
  briefings:   'Briefings',
  review:      'Sprint Review',
  autonomy:    'Autonomy',
  timeline:    'Timeline',
  rationale:   'Rationale',
  planner:     'Sprint Planner',
  utilization: 'Team Report',
}

function Header({ settingsOpen, setSettingsOpen, onSidebarToggle }: { settingsOpen: boolean; setSettingsOpen: (v: boolean) => void; onSidebarToggle: () => void }) {
  const { sprint, escalations, activeView } = useSprintStore()
  const { setIsOpen } = useCommandPaletteStore()
  const { current } = useSession()
  const workspaceName = current.workspace.name
  const roleLabel = ROLE_LABEL[current.role]
  const [helpOpen, setHelpOpen] = useState(false)
  const openEsc = escalations.filter(e => !e.resolved).length
  const pct = sprint.committedPoints > 0 ? Math.round((sprint.completedPoints / sprint.committedPoints) * 100) : 0

  const tone = healthTone(sprint.health)

  return (
    <header className="relative flex h-14 shrink-0 items-center gap-3 border-b border-line-soft bg-paper px-4">
      {/* Hamburger — visible on compact only */}
      <button className={cn('sidebar-toggle-btn', iconButton)} onClick={onSidebarToggle} aria-label="Open navigation">
        <Menu size={15} strokeWidth={1.75} />
      </button>

      {/* Left — breadcrumb */}
      <div className="header-view-label flex shrink-0 items-center gap-2 text-[13px]">
        <span className="font-medium text-mute">{workspaceName}</span>
        <span className={cn(neutralPill, 'hidden sm:inline-flex')}>{roleLabel}</span>
        <span className="text-line" aria-hidden>/</span>
        <span className="text-[14px] font-semibold tracking-tight text-ink">{VIEW_LABELS[activeView]}</span>
      </div>

      {/* Center — hidden on mobile */}
      <div className="header-stats absolute left-1/2 hidden -translate-x-1/2 items-center gap-3 divide-x divide-line-soft xl:flex">
        <span className="whitespace-nowrap text-[14px] font-semibold tracking-tight text-ink">{sprint.name}</span>
        <div className="flex items-center gap-2 pl-3">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-paper-3">
            <motion.div className={cn('h-full rounded-full', TONE_SOLID[tone])}
              initial={{ width: 0 }} animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <span className="text-[12.5px] font-semibold tabular-nums text-ink-2">{pct}%</span>
        </div>
      </div>

      {/* Right */}
      <div className="ml-auto flex items-center gap-2">
        <AnimatePresence>
          {openEsc > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 8, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 8, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className={cn(pill, 'px-2.5 py-1 text-[12px] font-semibold', TONE_PILL.esc)}
              title={`${openEsc} open escalation${openEsc === 1 ? '' : 's'}`}
            >
              <AlertTriangle size={12} strokeWidth={1.75} />
              <span className="tabular-nums">{openEsc}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="hidden items-center gap-1.5 text-[12.5px] font-medium text-mute md:flex">
          <span className="live-dot" />
          <Zap size={12} className="text-agent-accent" strokeWidth={2} />
          <span>Agent active</span>
        </div>

        {/* Help */}
        <div className="relative">
          <button onClick={() => setHelpOpen(v => !v)} title="Help & Tutorials" aria-label="Help and tutorials" aria-expanded={helpOpen}
            className={cn(iconButton, helpOpen && 'bg-agent-tint text-agent-accent ring-agent-accent/30')}>
            <HelpCircle size={15} strokeWidth={1.75} />
          </button>
          <AnimatePresence>
            {helpOpen && <SmartHelp onClose={() => setHelpOpen(false)} />}
          </AnimatePresence>
        </div>

        {/* Settings */}
        <button onClick={() => setSettingsOpen(true)} aria-label="Agent settings" title="Agent settings" className={iconButton}>
          <Settings2 size={15} strokeWidth={1.75} />
        </button>

        {/* Theme toggle — curtain sweep animation */}
        <ThemeToggle variant="icon" buttonSize={32} duration={480} />

        <AnimatePresence>
          {settingsOpen && <AgentSettings onClose={() => setSettingsOpen(false)} />}
        </AnimatePresence>

        <button className="header-search-btn flex h-8 items-center gap-2 rounded-full bg-paper-2 pl-3 pr-1.5 text-[12.5px] text-mute ring-1 ring-inset ring-line-soft transition-colors hover:text-ink"
          onClick={() => setIsOpen(true)}>
          <Search size={13} strokeWidth={1.75} />
          <span>Search</span>
          <kbd className="rounded-full bg-paper px-1.5 py-0.5 font-sans text-[11px] text-mute ring-1 ring-inset ring-line-soft">⌘K</kbd>
        </button>

        <UserMenu />
      </div>
    </header>
  )
}

function SyncBanner() {
  const { syncError, setSyncError } = useSprintStore()
  if (!syncError) return null
  return (
    <div role="status" className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-1.5 text-xs text-foreground">
      <span>{syncError}</span>
      <button type="button" onClick={() => setSyncError(null)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss">✕</button>
    </div>
  )
}

const RETURN_MESSAGES: Record<string, Record<string, string>> = {
  github: {
    connected: 'GitHub connected. Importing open issues now; new ones will be triaged as they arrive.',
    taken: 'That GitHub installation is already linked to another workspace.',
    denied: 'GitHub connection wasn’t completed. Only workspace admins can connect GitHub.',
  },
  billing: {
    success: 'Subscription started. The new plan applies as soon as Stripe confirms it, usually within a minute.',
    updated: 'Billing updated.',
    cancelled: 'Checkout cancelled. Nothing was charged.',
  },
}
const PLAN_LIMIT = 'Free includes one connected tool. Upgrade to Team in Settings → Plan to connect more.'

/** Back from a connect flow or Stripe: say what happened once, then tidy the URL. */
function ReturnNotice() {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const key = ['github', 'slack', 'linear', 'jira', 'billing'].find((k) => q.has(k))
    if (!key) return
    const result = q.get(key)!
    const name = key[0].toUpperCase() + key.slice(1)
    const generic: Record<string, string> = {
      'plan-limit': PLAN_LIMIT,
      connected: `${name} connected.`,
      taken: `That ${name} account is already linked to another workspace.`,
      denied: `${name} connection wasn’t completed. Only workspace admins can connect tools.`,
      cancelled: `${name} connection cancelled.`,
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL on mount
    setText(RETURN_MESSAGES[key]?.[result] ?? generic[result] ?? `${name}: that didn’t go through. Try again from Settings.`)
    window.history.replaceState(null, '', window.location.pathname)
  }, [])
  if (!text) return null
  return (
    <div role="status" className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-1.5 text-xs text-foreground">
      <span>{text}</span>
      <button type="button" onClick={() => setText(null)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss">✕</button>
    </div>
  )
}

function ArchiveBanner() {
  const viewingArchive = useSprintStore(s => s.viewingArchive)
  if (!viewingArchive) return null
  return (
    <div role="status" className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-1.5 text-xs text-foreground">
      <span>Viewing an archived sprint (read-only). Changes here are not saved.</span>
      <button type="button" onClick={() => window.location.reload()} className="font-medium underline underline-offset-2">Back to current sprint</button>
    </div>
  )
}

export default function App() {
  const agentEnabled = useCan('task:manage')
  useAgentBootstrap(agentEnabled)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-paper-2 text-ink">
      {/* Backdrop for sidebar drawer on compact screens */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          settingsOpen={settingsOpen}
          setSettingsOpen={setSettingsOpen}
          onSidebarToggle={() => setSidebarOpen(v => !v)}
        />
        <SyncBanner />
        <ReturnNotice />
        <ArchiveBanner />
        <div className="flex flex-1 overflow-hidden">
          <Dashboard />
        </div>
      </div>
      <TriagePanel />
      <DemoScenarios />
      <AgentFeedIsland hideIsland={settingsOpen} />
      <CommandPalette />
      <GuidedOverlay />
      <TourGuide />
      <CategoryTour />
    </div>
  )
}
