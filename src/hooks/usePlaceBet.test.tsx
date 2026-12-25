import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { usePlaceBet } from './usePlaceBet'
import { bookBet, placeBet } from '@/services/GameService'
import type { Game } from '@/types/game'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('@/services/GameService', () => ({ bookBet: vi.fn(), placeBet: vi.fn() }))

describe('usePlaceBet draw status', () => {
  it('does not place or book a ticket on an inactive future draw', async () => {
    const game = {
      gameID: 1,
      gameName: 'BONANZA',
      isActive: false,
      endDateTime: '2099-01-01T14:00:00',
    } as Game
    const client = new QueryClient()
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => usePlaceBet({
      selectedGame: game,
      betsList: [],
      resetAllGames: vi.fn(),
      syncUser: vi.fn(),
    }), { wrapper })

    await act(async () => {
      await result.current.handlePlaceBet()
      await result.current.handleBookBet()
    })

    expect(placeBet).not.toHaveBeenCalled()
    expect(bookBet).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith('This draw is unavailable. Please choose another draw.')
  })
})
