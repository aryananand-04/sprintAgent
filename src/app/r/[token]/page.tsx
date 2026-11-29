// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { receiptByToken } from '@/server/receipt'
import { ReceiptCard } from '@/components/receipt/ReceiptCard'

type Props = { params: Promise<{ token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await receiptByToken(createAdminClient(), (await params).token)
  if (!r) return { title: 'Receipt not found · Sprint Agent', robots: { index: false } }
  const description = `${r.period}. ${r.total.value} of sprint admin, itemised.`
  return {
    title: `${r.subtitle} · Sprint receipt`,
    description,
    robots: { index: false, follow: false },
    openGraph: { title: `${r.subtitle} · Sprint receipt`, description, type: 'article' },
    twitter: { card: 'summary_large_image' },
  }
}

/** A shared Sprint Receipt. Public, unindexed, frozen when shared, gone when the PM stops sharing. */
export default async function ReceiptPage({ params }: Props) {
  const r = await receiptByToken(createAdminClient(), (await params).token)
  if (!r) notFound()
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#e9e6de] px-4 py-12 dark:bg-[#1d1c1a]">
      <ReceiptCard r={r} />
      <p className="text-center text-[13px] text-[#3d3b37] dark:text-[#c9c5bc]">
        The agent did the sprint admin so nobody had to perform it.{' '}
        <Link href="/" className="font-medium underline underline-offset-2">What is Sprint Agent?</Link>
      </p>
    </main>
  )
}
