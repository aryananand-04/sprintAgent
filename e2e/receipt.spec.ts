// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { adminDb, loginAs, skipTour } from './helpers'

// The cleanup clears every shared receipt, so these must not overlap.
test.describe.configure({ mode: 'serial' })
test.afterEach(async () => { await adminDb().from('sprint_receipts').delete().neq('token', '') })

test('a PM shares the sprint receipt; the public link shows totals only and stops when unshared', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await skipTour(context)
  const page = await context.newPage()
  await loginAs(page, 'pm')
  await page.getByRole('button', { name: 'Sprint Review' }).first().click()
  await page.getByRole('button', { name: 'Receipt' }).click()
  const dialog = page.getByRole('dialog', { name: 'Sprint receipt' })
  await expect(dialog.getByRole('article')).toContainText('Tickets shipped')
  await expect(dialog.getByRole('article')).toContainText('Acme Checkout')

  await dialog.getByRole('button', { name: 'Share a link' }).click()
  await expect(dialog.getByRole('status')).toHaveText(/Link created/)
  const token = (await adminDb().from('sprint_receipts').select('token').is('revoked_at', null).single()).data!.token

  const outside = await browser.newContext() // signed out
  const pub = await outside.newPage()
  await pub.goto(`/r/${token}`)
  await expect(pub.getByRole('article')).toContainText('Admin done by the agent')
  await expect(pub.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const body = await pub.content()
  expect(body).not.toMatch(/Ananya|Arjun|Ship redesigned checkout/) // no names, no sprint goal
  const { violations } = await new AxeBuilder({ page: pub }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
  expect((await pub.request.get(`/r/${token}/opengraph-image`)).headers()['content-type']).toBe('image/png')

  await dialog.getByRole('button', { name: 'Stop sharing' }).click()
  await expect(dialog.getByRole('status')).toHaveText(/Stopped sharing/)
  expect((await pub.goto(`/r/${token}`))?.status()).toBe(404)
  await outside.close()
  await context.close()
})

test('viewers can read and copy the receipt but not share it', async ({ page, context }) => {
  await skipTour(context)
  await loginAs(page, 'viewer')
  await page.getByRole('button', { name: 'Sprint Review' }).first().click()
  await page.getByRole('button', { name: 'Receipt' }).click()
  const dialog = page.getByRole('dialog', { name: 'Sprint receipt' })
  await expect(dialog.getByRole('button', { name: 'Copy as text' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Share a link' })).toHaveCount(0)
  expect((await page.request.post('/api/receipt/share', { data: { sprintId: '00000000-0000-4000-8000-000000000000' } })).status()).toBe(403)
})
