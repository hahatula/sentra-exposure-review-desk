import { test, expect } from '@playwright/test'
test('preview connects to both services', async ({ request }) => {
  const session = await request.get('/api/session')
  expect(session.ok()).toBeTruthy()
  const detail = await request.get('/api/assets/0-00001')
  expect((await detail.json()).score.total).toBe(80)
})
for (const width of [1280, 390]) {
  test('investigate and compare at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    await page.goto('/')
    await expect(page.getByText('25,000', { exact: true })).toBeVisible()
    await page
      .getByLabel('Sensitivity', { exact: true })
      .selectOption('Payment')
    await page.getByLabel('Exposure', { exact: true }).selectOption('Public')
    await expect(page).toHaveURL(/sensitivity=Payment&exposure=Public/)
    await page.reload()
    const rows = page.locator('tbody button')
    await expect(rows).toHaveCount(20)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    const first = await rows.first().innerText()
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(rows.first()).not.toHaveText(first)
    await expect(page.getByText(/21–40 of/)).toBeVisible()
    await page.getByRole('button', { name: 'Previous' }).click()
    await expect(page.getByText(/1–20 of/)).toBeVisible()
    await rows.first().focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('95', { exact: true })).toBeVisible()
    await dialog.getByText('Access first', { exact: true }).click()
    await expect(dialog.getByText('100', { exact: true })).toBeVisible()
    await expect(dialog.getByText('+60', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await page
      .getByLabel('Organization', { exact: true })
      .selectOption('Cobalt Systems')
    await expect(page.getByLabel('Organization', { exact: true })).toHaveValue(
      'Cobalt Systems',
    )
    await expect(rows).toHaveCount(20)
    expect(await rows.first().innerText()).not.toBe(first)
    await expect(page.getByLabel('Exposure', { exact: true })).toHaveValue(
      'Public',
    )
    await page.getByText('Diagnostics', { exact: true }).click()
    await expect(page.getByText(/COVERING INDEX by_balanced/)).toBeVisible()
    await expect(page.getByText(/SCAN assets/)).toBeVisible()
  })
}
test('never presents a stale score as live on failure', async ({ page }) => {
  await page.goto('/')
  await page.locator('tbody button').first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Live risk score')).toBeVisible()
  await page.route(
    '**/api/assets/*',
    (route) =>
      route.fulfill({
        status: 503,
        json: { error: 'Live scoring unavailable' },
      }),
    { times: 1 },
  )
  await dialog.getByText('Access first', { exact: true }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(dialog.getByText('Live risk score')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Retry' }).click()
  await expect(dialog.getByText('Live risk score')).toBeVisible()
})
