// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { BookedCode } from '@/types/booking'
import { LoadBookingCode } from './load-booking-code'

const mockNavigate = vi.fn().mockResolvedValue(undefined)
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mockNavigate }))

const mockFetch = vi.fn()
vi.mock('@/services/BookingService', () => ({ fetchBookedCode: (code: string) => mockFetch(code) }))

const toastError = vi.fn()
const toastInfo = vi.fn()
vi.mock('sonner', () => ({ toast: { error: (...a: unknown[]) => toastError(...a), info: (...a: unknown[]) => toastInfo(...a) } }))

const code = (extra: Partial<BookedCode> = {}): BookedCode => ({
  bookingCode: '10004116',
  dailyGameId: 42,
  gameName: 'MAXI MONDAY',
  isSureBalls: false,
  isOpen: true,
  closesAt: '2026-12-23T18:00:00Z',
  ticketType: 1,
  type: 'single',
  stake: 200,
  bets: [{ betTypeId: 2, bet1: [5, 15], bet2: [], stakePerLine: 200, lines: 1, winningType: 1, possibleWin: 48000 }],
  ...extra,
})

const typeAndLoad = (value: string) => {
  fireEvent.change(screen.getByLabelText('Booking code'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: /Play code/i }))
}

describe('LoadBookingCode', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
    mockFetch.mockReset()
    toastError.mockClear()
    toastInfo.mockClear()
  })
  afterEach(() => cleanup())

  it('puts an open 5/90 code on the slip of the Play page', async () => {
    const onLoad = vi.fn().mockReturnValue(true)
    mockFetch.mockResolvedValue(code())
    render(<LoadBookingCode page="play" ready onLoad={onLoad} />)

    typeAndLoad('1000 4116')
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1))
    expect(mockFetch).toHaveBeenCalledWith('10004116')
    expect(onLoad.mock.calls[0][0].bookingCode).toBe('10004116')
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('sends an accumulator code to the Accumulator page, and a 5/90 code back to Play', async () => {
    mockFetch.mockResolvedValue(code({ type: 'accumulator', ticketType: 2 }))
    const onLoad = vi.fn()
    render(<LoadBookingCode page="play" ready onLoad={onLoad} />)
    typeAndLoad('10004120')
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith({ to: '/accumulator', search: { code: 10004120 } }))
    expect(onLoad).not.toHaveBeenCalled()
    cleanup()

    mockFetch.mockResolvedValue(code())
    render(<LoadBookingCode page="accumulator" ready onLoad={onLoad} />)
    typeAndLoad('10004116')
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith({ to: '/play', search: { code: 10004116 } }))
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('says when a code has closed, is Sure Balls, or cannot be found', async () => {
    const onLoad = vi.fn()
    render(<LoadBookingCode page="play" ready onLoad={onLoad} />)

    mockFetch.mockResolvedValueOnce(code({ isOpen: false }))
    typeAndLoad('10004116')
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Code 10004116 was for MAXI MONDAY, which has closed', expect.anything()))

    mockFetch.mockResolvedValueOnce(code({ isSureBalls: true }))
    typeAndLoad('10004119')
    await waitFor(() => expect(toastInfo).toHaveBeenCalledWith('Code 10004119 is a Sure Balls booking', expect.anything()))

    mockFetch.mockRejectedValueOnce(new Error('Booking code 123 was not found. Check the number and try again.'))
    typeAndLoad('123')
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Booking code 123 was not found. Check the number and try again.'))
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('loads a code from the address once the page is ready, then hands it back', async () => {
    const onLoad = vi.fn().mockReturnValue(true)
    const onInitialHandled = vi.fn()
    mockFetch.mockResolvedValue(code())
    const { rerender } = render(<LoadBookingCode page="play" ready={false} initialCode="10004116" onLoad={onLoad} onInitialHandled={onInitialHandled} />)
    expect(mockFetch).not.toHaveBeenCalled()

    rerender(<LoadBookingCode page="play" ready initialCode="10004116" onLoad={onLoad} onInitialHandled={onInitialHandled} />)
    await waitFor(() => expect(onInitialHandled).toHaveBeenCalledTimes(1))
    expect(onLoad).toHaveBeenCalledTimes(1)

    rerender(<LoadBookingCode page="play" ready initialCode="10004116" onLoad={onLoad} onInitialHandled={onInitialHandled} />)
    expect(mockFetch).toHaveBeenCalledTimes(1)


    // An address code for the other page: that page takes over the address, so this one leaves it alone
    cleanup()
    const handled = vi.fn()
    mockFetch.mockResolvedValue(code({ type: 'accumulator', ticketType: 2 }))
    render(<LoadBookingCode page="play" ready initialCode="10004120" onLoad={onLoad} onInitialHandled={handled} />)
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith({ to: '/accumulator', search: { code: 10004120 } }))
    await new Promise((r) => setTimeout(r, 20))
    expect(handled).not.toHaveBeenCalled()
  })
})
