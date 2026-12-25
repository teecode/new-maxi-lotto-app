import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DrawPicker from './draw-picker'
import { isDrawAvailable, resolveSelectedDraw } from '@/lib/draw-availability'
import type { Game } from '@/types/game'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}))

const game: Game = {
  gameID: 1,
  templateGameId: 1,
  gameName: 'NOON RUSH',
  gameType: null,
  gameDay: 'FRIDAY',
  gameImageUrl: '',
  gameBackgroundImageUrl: '',
  gameCode: 'NR',
  date: '2099-01-01',
  startDateTime: '2099-01-01T00:00:00',
  endDateTime: '2099-01-01T14:00:00',
  isValidated: false,
  isActive: true,
  isGhanaGame: false,
  result: null,
  allowMachineNumberBet: false,
}

afterEach(cleanup)

describe('draw availability', () => {
  it('uses the latest status rather than the saved selection', () => {
    const inactive = { ...game, isActive: false }
    expect(isDrawAvailable(game)).toBe(true)
    expect(isDrawAvailable(inactive)).toBe(false)
    expect(isDrawAvailable({ ...game, endDateTime: '2000-01-01T00:00:00' })).toBe(false)
    expect(resolveSelectedDraw(game, [inactive])).toEqual(inactive)
    expect(resolveSelectedDraw(game, [])?.isActive).toBe(false)
    expect(resolveSelectedDraw(game, undefined)?.isActive).toBe(false)
    expect(resolveSelectedDraw(game, [game])).toEqual(game)
  })

  it('marks an inactive future draw unavailable and prevents selection', () => {
    const onSelect = vi.fn()
    render(<DrawPicker games={[{ ...game, isActive: false }]} selectedGameId={1} onSelect={onSelect} />)

    const draw = screen.getByRole('radio', { name: /NOON RUSH/ })
    expect(draw.getAttribute('aria-disabled')).toBe('true')
    expect(draw.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText('Unavailable')).toBeTruthy()
    fireEvent.click(draw)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('allows an active upcoming draw to be selected', () => {
    const onSelect = vi.fn()
    render(<DrawPicker games={[game]} onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('radio', { name: /NOON RUSH/ }))
    expect(onSelect).toHaveBeenCalledWith(game)
  })
})
