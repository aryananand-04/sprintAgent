// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useSprintStore } from '../../store/useSprintStore'
import { useCan } from '../auth/SessionProvider'
import { ReceiptCard } from '../receipt/ReceiptCard'
import { receiptText, type Receipt } from '../../logic/sprintReceipt'

/**
 * The Sprint Receipt for the current or a past sprint. Anyone can copy it as text; PMs can share it
 * as a link (a frozen copy with team-level numbers only) and stop sharing at any time.
 */
export function SprintReceiptDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { sprint, sprintHistory } = useSprintStore()
  const canShare = useCan('task:manage')
  const sprints = [{ id: sprint.id, name: `${sprint.name} (current)` }, ...sprintHistory.map((s) => ({ id: s.id, name: s.name }))]
  const [sprintId, setSprintId] = useState(sprint.id)
  const [data, setData] = useState<{ receipt: Receipt; token: string | null } | null | 'error'>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { ref.current?.showModal() }, [])
  useEffect(() => {
    let live = true
    fetch(`/api/receipt?sprint=${sprintId}`).then((r) => (r.ok ? r.json() : 'error')).then((d) => { if (live) setData(d) }).catch(() => live && setData('error'))
    return () => { live = false; setData(null); setStatus('') }
  }, [sprintId])

  const link = data && data !== 'error' && data.token ? `${window.location.origin}/r/${data.token}` : null
  const copy = async (text: string, done: string) => {
    await navigator.clipboard.writeText(text).then(() => setStatus(done), () => setStatus('Couldn’t copy. Select the text and copy it instead.'))
  }
  const share = async (on: boolean) => {
    setBusy(true); setStatus('')
    const res = on
      ? await fetch('/api/receipt/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sprintId }) })
      : await fetch(`/api/receipt/share?sprint=${sprintId}`, { method: 'DELETE' })
    const body = await res.json().catch(() => null) as { token?: string } | null
    if (!res.ok) setStatus('That didn’t work. Try again in a moment.')
    else if (data && data !== 'error') {
      setData({ ...data, token: on ? body?.token ?? null : null })
      setStatus(on ? 'Link created. Anyone with it can see this receipt, nothing else.' : 'Stopped sharing. The link no longer works.')
    }
    setBusy(false)
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="receipt-title"
      className="m-auto w-[min(480px,calc(100vw-24px))] rounded-[10px] border border-[var(--border)] bg-[var(--card)] p-0 text-[var(--foreground)] shadow-xl backdrop:bg-[#14131173] backdrop:backdrop-blur-[3px]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-[18px] py-3.5">
        <h2 id="receipt-title" className="text-[13px] font-bold tracking-tight">Sprint receipt</h2>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="rounded p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"><X size={14} /></button>
      </div>
      <div className="flex max-h-[calc(100vh-160px)] flex-col gap-4 overflow-y-auto bg-[var(--muted)] p-[18px]">
        {sprints.length > 1 && (
          <label className="flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
            Sprint
            <select value={sprintId} onChange={(e) => setSprintId(e.target.value)}
              className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[11px] text-[var(--foreground)]">
              {sprints.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {data === null ? <p className="py-10 text-center text-[11px] text-[var(--muted-foreground)]">Totting it up…</p>
          : data === 'error' ? <p className="py-10 text-center text-[11px] text-[var(--muted-foreground)]">Couldn’t load the receipt. Try again in a moment.</p>
          : <ReceiptCard r={data.receipt} />}
      </div>
      {data && data !== 'error' && (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] px-[18px] py-3">
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="btn btn-secondary" onClick={() => copy(receiptText(data.receipt), 'Copied as text.')}>Copy as text</button>
            {canShare && !link && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => share(true)}>Share a link</button>}
            {link && <button type="button" className="btn btn-primary" onClick={() => copy(link, 'Link copied.')}>Copy link</button>}
            {canShare && link && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => share(false)}>Stop sharing</button>}
          </div>
          <p className="text-[10px] leading-relaxed text-[var(--muted-foreground)]">
            Team totals only: no names, ticket titles or sprint goal. {link ? 'Sharing again refreshes the numbers and keeps the link.' : ''}
          </p>
          <p role="status" className="min-h-[1em] text-[11px] text-[var(--foreground)]">{status}</p>
        </div>
      )}
    </dialog>
  )
}
