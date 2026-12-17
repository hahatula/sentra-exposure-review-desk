// @vitest-environment jsdom
import { it, expect, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AddressInfo } from 'node:net'
import { seed } from '../apps/api/database'
import { createApi } from '../apps/api/app'
import { createScorer } from '../apps/scoring/app'
it('renders live investigation, policy change, tenant switch and diagnostics', async () => {
  const db = seed()
  const scorer = createScorer().listen(0)
  const origin = (server: typeof scorer) =>
    'http://127.0.0.1:' + (server.address() as AddressInfo).port
  const api = createApi(db, origin(scorer)).listen(0)
  const original = fetch
  let cookie = ''
  let failNext = false
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (!url.startsWith('/api/')) return original(url, init)
    if (failNext && url.startsWith('/api/assets/')) {
      failNext = false
      return Response.json({ error: 'Scorer unavailable' }, { status: 503 })
    }
    const result = await original(origin(api) + url, {
      ...init,
      headers: { ...init.headers, cookie },
    })
    cookie = result.headers.get('set-cookie')?.split(';')[0] || cookie
    return result
  })
  try {
    window.scrollTo = vi.fn()
    document.body.innerHTML = '<div id="root"></div>'
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
    const user = userEvent.setup()
    await import('../apps/web/main')
    await screen.findByText('25,000')
    await user.selectOptions(screen.getByLabelText('Sensitivity'), 'Payment')
    await user.selectOptions(screen.getByLabelText('Exposure'), 'Public')
    expect(location.search).toContain('exposure=Public')
    await waitFor(() =>
      expect(document.querySelectorAll('tbody button')).toHaveLength(20),
    )
    await user.click(screen.getByText('Copy link'))
    expect(await navigator.clipboard.readText()).toBe(location.href)
    await user.click(screen.getByText('Next'))
    await screen.findByText(/21–40 of 1,211/)
    await user.click(screen.getByText('Previous'))
    await screen.findByText(/1–20 of 1,211/)
    const first = document.querySelector('tbody button')!
    const name = first.textContent
    await user.click(first)
    const dialog = within(await screen.findByRole('dialog'))
    await dialog.findByText('95')
    failNext = true
    await user.click(dialog.getByText('Access first'))
    await dialog.findByRole('alert')
    expect(dialog.queryByText('Live risk score')).toBeNull()
    await user.click(dialog.getByText('Retry'))
    await dialog.findByText('100')
    await dialog.findByText('+60')
    await user.click(dialog.getByLabelText('Close'))
    await user.selectOptions(
      screen.getByLabelText('Organization'),
      'Cobalt Systems',
    )
    await waitFor(() =>
      expect(
        screen.getByLabelText<HTMLSelectElement>('Organization').value,
      ).toBe('Cobalt Systems'),
    )
    await waitFor(() =>
      expect(document.querySelector('tbody button')?.textContent).toBeTruthy(),
    )
    expect(document.querySelector('tbody button')?.textContent).not.toBe(name)
    await user.type(screen.getByLabelText('Search assets'), 'no-such-name')
    await screen.findByText('No matching assets')
    await user.click(screen.getByText('Reset filters'))
    await screen.findByText('25,000')
    await user.click(screen.getByText('Diagnostics'))
    await screen.findByText(/COVERING INDEX by_balanced/)
  } finally {
    vi.unstubAllGlobals()
    api.close()
    scorer.close()
    db.close()
  }
}, 15000)
