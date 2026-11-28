/** @jsxImportSource @octane-xplat/jsx/dom */
import { expect, it, vi } from 'vitest'
import { createRoot } from 'octane'
import { App } from './App.tsrx'

it('selects a tour sample and shows the Android playback requirement', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  try {
    root.render(App)
    const tour = () => container.querySelector<HTMLElement>('[data-testid="tour.open"]')
    await vi.waitFor(() => expect(tour()).toBeTruthy())
    tour()!.click()
    const current = () => container.querySelector('[data-testid="tour.current-sample"]')?.textContent
    await vi.waitFor(() => expect(current()).toBe('Airbnb heart'))
    container.querySelector<HTMLElement>('[data-testid="tour.sample.sticker-2"]')!.click()
    await vi.waitFor(() => expect(current()).toBe('Telegram sticker 2'))
    expect(container.textContent).toContain('Animation playback is available on Android.')
  } finally {
    root.unmount()
    container.remove()
  }
})
