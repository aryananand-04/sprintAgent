// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { loginAs, skipTour } from './helpers'

test('the Team Report shows how the agent’s calls held up, from what happened', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await skipTour(context)
  const page = await context.newPage()
  await loginAs(page, 'viewer')
  await page.getByRole('button', { name: 'Team Report' }).first().click()
  const section = page.locator('section[aria-labelledby="calibration-heading"]')
  await expect(section.getByRole('heading', { name: 'How the agent’s calls held up' })).toBeVisible()
  // The seeded sprint has finished ACT work and two escalations.
  await expect(section).toContainText(/\d+% held \(\d+ of \d+\)/)
  await expect(section).toContainText(/\d+ of 2 resolved|None raised/)
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const { violations } = await new AxeBuilder({ page }).include('section[aria-labelledby="calibration-heading"]').withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
  await context.close()
})
