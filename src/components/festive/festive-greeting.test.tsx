// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import FestiveGreeting from './festive-greeting'
import { FestiveHeroDecor } from './festive-decor'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}))

const showAt = (iso: string, search = '') => {
  vi.setSystemTime(new Date(iso))
  window.history.replaceState(null, '', `/${search}`)
  return render(<FestiveGreeting />)
}

describe('FestiveGreeting', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    window.history.replaceState(null, '', '/')
  })

  it('shows nothing outside 15 December – 10 January', () => {
    const { container } = showAt('2026-11-30T12:00:00Z')
    expect(container.innerHTML).toBe('')
  })

  it("greets on Christmas Eve with the day's words and a link to today's draws", () => {
    showAt('2026-12-24T10:00:00Z')
    expect(screen.getByRole('region', { name: "Season's greetings" }).getAttribute('data-festive')).toBe('christmas-eve')
    expect(screen.getByRole('heading', { name: 'Christmas is almost here!' })).toBeTruthy()
    expect(screen.getByText('Christmas is tomorrow')).toBeTruthy()
    expect(screen.getByRole('link', { name: /See today's draws/ }).getAttribute('href')).toBe('/games')
  })

  it("ticks down to midnight on New Year's Eve and turns into the New Year greeting by itself", () => {
    showAt('2026-12-31T22:59:50Z') // 23:59:50 in Lagos
    expect(screen.getByRole('timer', { name: 'Time left until 2027' }).textContent).toContain('00:10')

    act(() => vi.advanceTimersByTime(4_000))
    expect(screen.getByRole('timer').textContent).toContain('00:06')

    act(() => vi.advanceTimersByTime(6_100))
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.getByRole('region', { name: 'Happy New Year' }).getAttribute('data-festive')).toBe('new-years-day')
    expect(screen.getByRole('heading', { name: 'Happy New Year 2027!' })).toBeTruthy()
  })

  it('goes away by itself when 10 January ends', () => {
    showAt('2027-01-10T22:59:30Z')
    expect(screen.getByRole('region', { name: 'Happy New Year' })).toBeTruthy()
    act(() => vi.advanceTimersByTime(31_000))
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('can be previewed on another date with ?festive=MM-DD, or hidden with ?festive=off', () => {
    showAt('2026-12-24T10:00:00Z', '?festive=01-02')
    expect(screen.getByRole('heading', { name: 'Happy New Year 2027!' })).toBeTruthy()
    cleanup()

    const { container } = showAt('2026-12-24T10:00:00Z', '?festive=off')
    expect(container.innerHTML).toBe('')
  })

  it('previews the New Year countdown against the previewed clock, not the real one', () => {
    showAt('2026-12-24T10:00:00Z', '?festive=12-31') // 11:00 in Lagos → 13 hours to midnight
    expect(screen.getByRole('timer').textContent).toContain('13:00:00')
  })
})

describe('FestiveHeroDecor', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('draws flakes at Christmas, fireworks at New Year, and nothing otherwise, all hidden from screen readers', () => {
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'))
    const xmas = render(<FestiveHeroDecor />)
    expect(xmas.container.querySelectorAll('.festive-fall-piece').length).toBeGreaterThan(0)
    expect(xmas.container.querySelector('.festive-spark')).toBeNull()
    expect(xmas.container.querySelectorAll(':scope > :not([aria-hidden])').length).toBe(0)
    xmas.unmount()

    vi.setSystemTime(new Date('2027-01-03T12:00:00Z'))
    const ny = render(<FestiveHeroDecor />)
    expect(ny.container.querySelectorAll('.festive-spark').length).toBeGreaterThan(0)
    ny.unmount()

    vi.setSystemTime(new Date('2027-03-03T12:00:00Z'))
    expect(render(<FestiveHeroDecor />).container.innerHTML).toBe('')
  })
})
