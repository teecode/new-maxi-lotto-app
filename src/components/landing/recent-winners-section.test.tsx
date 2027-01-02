import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import RecentWinnersSection from './recent-winners-section'
import type { WinnerTicket } from '@/types/game'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}))

afterEach(cleanup)

it.each([
  { percentage: null, expected: false },
  { percentage: 150, expected: true },
])('displays the return only when it is available and positive', ({ percentage, expected }) => {
  const winner: WinnerTicket = {
    date: '2026-12-29',
    name: 'Ada',
    game: { id: 1, name: 'Example' },
    stakeAmount: 100,
    wonAmount: 250,
    winPercentage: percentage,
    ticketId: 1,
  }
  render(<RecentWinnersSection winners={[winner]} isLoading={false} />)

  expect(screen.queryByText(/% Return/) !== null).toBe(expected)
})
