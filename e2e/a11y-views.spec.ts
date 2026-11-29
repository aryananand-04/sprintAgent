// SPDX-License-Identifier: FSL-1.1-ALv2
// SPDX-FileCopyrightText: 2026 Akchhya Singh & Aryan Anand
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { loginAs, skipTour } from './helpers'

// The README promises every dashboard view passes WCAG AA in both themes. This keeps it true.
const VIEWS = ['Sprint Board', 'Intake', 'Triage Queue', 'Escalations', 'Briefings', 'Sprint Review', 'Autonomy', 'Timeline', 'Rationale', 'Sprint Planner', 'Team Report']

for (const scheme of ['light', 'dark'] as const) {
  test(`every dashboard view passes WCAG AA (${scheme})`, async ({ browser }) => {
    test.setTimeout(120_000)
    const context = await browser.newContext({ colorScheme: scheme, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    await skipTour(context)
    const page = await context.newPage()
    await loginAs(page, 'admin')
    const found: string[] = []
    for (const view of VIEWS) {
      await page.locator('aside nav').getByRole('button', { name: new RegExp(`^${view}`) }).click()
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
      const scan = async () => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('nextjs-portal').analyze()).violations
      let violations = await scan()
      // Rows that arrive while other tests run fade in; a half-faded row isn't a real contrast failure.
      for (let retry = 0; violations.length && retry < 3; retry++) { await page.waitForTimeout(1500); violations = await scan() }
      found.push(...violations.map((v) => `${view}: ${v.id} (${v.nodes.length})`))
    }
    expect(found).toEqual([])
    await context.close()
  })
}
