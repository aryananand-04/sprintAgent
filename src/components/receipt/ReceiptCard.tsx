// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import type { Receipt } from '@/logic/sprintReceipt'

/**
 * A paper receipt, light in both themes (it's an object, not a panel). Shared by the app's preview
 * and the public page. Colours are fixed and contrast-checked against the paper (≥ 4.5:1).
 */
export function ReceiptCard({ r }: { r: Receipt }) {
  const rule = <div aria-hidden className="my-3 border-t border-dashed border-[#1b1b1b]/40" />
  return (
    <article aria-label={`${r.title}: ${r.subtitle}`}
      className="mx-auto w-full max-w-[400px] bg-[#fbfaf6] px-6 py-7 font-mono text-[12px] leading-relaxed text-[#1b1b1b] shadow-[0_1px_0_#0001,0_12px_32px_-12px_#0004]"
      style={{ clipPath: 'polygon(0 0,100% 0,100% calc(100% - 6px),95% 100%,90% calc(100% - 6px),85% 100%,80% calc(100% - 6px),75% 100%,70% calc(100% - 6px),65% 100%,60% calc(100% - 6px),55% 100%,50% calc(100% - 6px),45% 100%,40% calc(100% - 6px),35% 100%,30% calc(100% - 6px),25% 100%,20% calc(100% - 6px),15% 100%,10% calc(100% - 6px),5% 100%,0 calc(100% - 6px))' }}>
      <header className="text-center">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.2em]">{r.title}</h2>
        <p className="mt-1">{r.subtitle}</p>
        <p className="text-[#5b5953]">{r.period}</p>
      </header>
      {rule}
      <dl>
        {r.lines.map((l) => (
          <div key={l.label} className={`flex justify-between gap-3 ${l.indent ? 'pl-3 text-[#5b5953]' : ''}`}>
            <dt>{l.label}</dt>
            <dd className="tabular-nums">{l.value}</dd>
          </div>
        ))}
      </dl>
      {r.earned.length > 0 && (
        <>
          {rule}
          <p className="font-bold">Autonomy earned</p>
          <ul>{r.earned.map((e) => <li key={e} className="pl-3 text-[#0b6e64]">{e}</li>)}</ul>
        </>
      )}
      {rule}
      <div className="flex justify-between gap-3 font-bold">
        <span>{r.total.label}</span>
        <span className="tabular-nums">{r.total.value}</span>
      </div>
      <p className="mt-4 text-center text-[#5b5953]">{r.note}</p>
      <p className="mt-4 text-center text-[10px] uppercase tracking-[0.25em] text-[#5b5953]">Sprint Agent</p>
    </article>
  )
}
