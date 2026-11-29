// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { test, expect } from '@playwright/test'
import { loginAs, skipTour } from './helpers'

test('the standup is written from what happened: yesterday, today, blocked', async ({ page, context }) => {
  await skipTour(context)
  await loginAs(page, 'viewer')
  await page.getByRole('button', { name: 'Briefings' }).first().click()
  await page.getByRole('button', { name: /Standup/ }).first().click()
  await expect(page.getByText('(written from what happened, so nobody has to)')).toBeVisible()
  await expect(page.getByText(/Yesterday: (Started|Finished) /).first()).toBeVisible()
  await expect(page.getByText(/^\s*Today: /).first()).toBeVisible()
  const res = await page.request.get('/api/standup')
  expect(res.status()).toBe(200)
  expect((await res.json()).text).not.toContain('NaN')
})
