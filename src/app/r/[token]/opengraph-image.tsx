// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { ImageResponse } from 'next/og'
import { createAdminClient } from '@/lib/supabase/admin'
import { receiptByToken } from '@/server/receipt'

export const alt = 'Sprint receipt'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The link preview: the receipt's headline lines on paper. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const r = await receiptByToken(createAdminClient(), (await params).token)
  const pick = ['Tickets shipped', 'Tickets triaged by the agent', 'Questions answered', 'Standups posted']
  const lines = r ? r.lines.filter((l) => pick.includes(l.label)) : []
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e9e6de', fontFamily: 'monospace' }}>
        <div style={{ width: 760, display: 'flex', flexDirection: 'column', background: '#fbfaf6', color: '#1b1b1b', padding: '44px 56px', fontSize: 28, boxShadow: '0 12px 40px rgba(0,0,0,0.18)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', fontSize: 30, fontWeight: 700, letterSpacing: 6 }}>SPRINT RECEIPT</div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8, color: '#5b5953' }}>{r ? `${r.subtitle} · ${r.period}` : 'Not found'}</div>
          <div style={{ display: 'flex', borderTop: '2px dashed #1b1b1b66', margin: '22px 0' }} />
          {lines.map((l) => (
            <div key={l.label} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{l.label}</span><span>{l.value}</span></div>
          ))}
          <div style={{ display: 'flex', borderTop: '2px dashed #1b1b1b66', margin: '22px 0' }} />
          {r && <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>{r.total.label}</span><span>{r.total.value}</span></div>}
        </div>
      </div>
    ),
    size,
  )
}
